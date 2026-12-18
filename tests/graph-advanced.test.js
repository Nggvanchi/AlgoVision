import test from 'node:test'
import assert from 'node:assert/strict'
import { deepFreeze } from './helpers/deep-freeze.js'
import { buildWeightedGraph, editWeightedGraph, weightedEdgeId } from '../src/structures/weightedGraph.js'
import { generateWeightedSteps, weightedStepLimit, weightedCode } from '../src/algorithms/weightedGraph.js'
import { advancedGraphStepLimit, floydPath, generateAdvancedGraphSteps } from '../src/algorithms/advancedGraph.js'

// Weighted graph.
{
  const graph = (size, edges, directed = false) => buildWeightedGraph(directed, size, edges)
  const last = (kind, g, source = 'v1', target = null) => generateWeightedSteps(kind, g, source, target).at(-1)

  // Floyd–Warshall oracle over input slots, independent of heap, graph adjacency and trace state.
  function shortest(size, edges, directed) {
    const d = Array.from({ length: size }, (_, i) => Array.from({ length: size }, (_, j) => i === j ? 0 : Infinity))
    for (const [u, v, w] of edges) {
      d[u][v] = w
      if (!directed) d[v][u] = w
    }
    for (let k = 0; k < size; k++) for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) {
      d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j])
    }
    return d
  }

  // Exhaustive acyclic spanning subsets. Rank first, then minimize total weight.
  function minimumForest(size, edges, allowed = edges) {
    let bestCount = -1, weight = Infinity
    for (let mask = 0; mask < 1 << allowed.length; mask++) {
      const groups = Array.from({ length: size }, (_, i) => i)
      let count = 0, sum = 0, cycle = false
      for (let i = 0; i < allowed.length; i++) {
        if (!(mask & (1 << i))) continue
        const [u, v, w] = allowed[i], from = groups[u], to = groups[v]
        if (from === to) { cycle = true; break }
        for (let j = 0; j < size; j++) if (groups[j] === to) groups[j] = from
        count++; sum += w
      }
      if (!cycle && (count > bestCount || count === bestCount && sum < weight)) {
        bestCount = count; weight = sum
      }
    }
    return { count: bestCount, weight, components: size - bestCount }
  }

  test('Weighted graph edits preserve stable vertex IDs, weight symmetry, and immutable topology', () => {
    const initial = deepFreeze(graph(3, [[0, 1, 0], [1, 2, -3]]))
    const updated = editWeightedGraph(initial, 'weight', 'v2', 'v1', 6)
    assert.equal(initial.edges[weightedEdgeId(initial, 'v1', 'v2')].weight, 0)
    assert.equal(updated.edges[weightedEdgeId(updated, 'v1', 'v2')].weight, 6)
    const deleted = editWeightedGraph(updated, 'remove-vertex', 'v2')
    assert.deepEqual(Object.keys(deleted.edges), [], 'Xóa đỉnh phải xóa cả hai cạnh liên quan')
    const added = editWeightedGraph(deleted, 'add-vertex')
    assert.deepEqual(added.vertices.v4, { id: 'v4', slot: 1, label: 'B' })
    assert(Object.isFrozen(added.adjacency.v1))
    assert.throws(() => editWeightedGraph(initial, 'add-edge', 'v2', 'v1', 0), /đã tồn tại/)
    assert.throws(() => editWeightedGraph(initial, 'add-edge', 'v1', 'v1', 0), /chính nó/)
    assert.throws(() => editWeightedGraph(initial, 'weight', 'v1', 'v2', NaN), /trọng số/i)
    const directed = graph(2, [[0, 1, 0], [1, 0, 5]], true)
    const oneWay = editWeightedGraph(directed, 'remove-edge', 'v2', 'v1')
    assert.deepEqual(Object.values(oneWay.edges).map(edge => edge.weight), [0])
  })

  test('Dijkstra agrees with independent Floyd–Warshall and its paths on all sources and targets', () => {
    let state = 26
    const random = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0)
    for (const directed of [false, true]) for (let trial = 0; trial < 15; trial++) {
      const size = 1 + random() % 6, edges = []
      for (let u = 0; u < size; u++) for (let v = directed ? 0 : u + 1; v < size; v++) {
        if (u !== v && random() % 5 < 2) edges.push([u, v, random() % 7])
      }
      const g = deepFreeze(graph(size, edges, directed)), distance = shortest(size, edges, directed)
      for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) {
        const u = 'v' + (i + 1), v = 'v' + (j + 1), final = last('dijkstra', g, u, v)
        assert.deepEqual(Object.values(final.distance), distance[i])
        assert.deepEqual(final.unreachable.map(id => Number(id.slice(1)) - 1), distance[i].flatMap((d, n) => d === Infinity ? [n] : []))
        if (distance[i][j] === Infinity) { assert.deepEqual(final.path, []); continue }
        assert.equal(final.path[0], u)
        assert.equal(final.path.at(-1), v)
        assert.equal(new Set(final.path).size, final.path.length)
        let sum = 0
        for (let k = 1; k < final.path.length; k++) {
          assert.equal(final.predecessor[final.path[k]], final.path[k - 1])
          sum += g.edges[weightedEdgeId(g, final.path[k - 1], final.path[k])].weight
        }
        assert.equal(sum, distance[i][j])
      }
    }
  })

  test('Dijkstra shows deterministic zero-weight ties, stale heap entries and audited counters', () => {
    const g = graph(5, [[0, 1, 7], [0, 2, 1], [0, 3, 1], [2, 1, 0], [3, 1, 0]], true)
    const steps = generateWeightedSteps('dijkstra', g, 'v1', 'v2')
    const final = steps.at(-1)
    assert.deepEqual(final.settled, ['v1', 'v3', 'v2', 'v4'])
    assert.deepEqual(final.path, ['v1', 'v3', 'v2'])
    assert.deepEqual(final.counters, { edgeScans: 5, relaxations: 5, updates: 4, pushes: 5, pops: 5, heapComparisons: 5, stale: 1 })
    assert.equal(steps.filter(step => step.phase === 'stale').length, 1)
    assert.deepEqual(final.unreachable, ['v5'])
    assert.throws(() => last('dijkstra', graph(3, [[1, 2, -1]], true)), /không âm/)
  })

  test('Prim and Kruskal forests agree with exhaustive enumeration, including negative and tied edges', () => {
    const choices = [[0, 1, 0], [0, 2, -2], [0, 3, 2], [1, 2, -2], [1, 3, 0], [2, 3, 1]]
    for (let mask = 0; mask < 1 << choices.length; mask++) {
      const edges = choices.filter((_, index) => mask & (1 << index))
      const g = deepFreeze(graph(4, edges)), expected = minimumForest(4, edges)
      for (const kind of ['prim', 'kruskal']) {
        const final = last(kind, g, 'v3')
        const chosen = final.selectedEdges.map(id => g.edges[id]).map(({ from, to, weight }) => [Number(from.slice(1)) - 1, Number(to.slice(1)) - 1, weight])
        assert.equal(final.total, expected.weight)
        assert.equal(final.components, expected.components)
        assert.equal(final.result, expected.components === 1 ? 'mst' : 'forest')
        assert.equal(chosen.length, expected.count)
        assert.deepEqual(minimumForest(4, edges, chosen), expected, 'Cạnh đã chọn không được chứa chu trình')
        assert.equal(final.counters.accepted, expected.count)
      }
    }
  })

  test('Kruskal shows DSU path compression, union by size and each cycle rejection', () => {
    const g = graph(5, [[0, 1, -2], [2, 3, -2], [0, 2, 0], [1, 3, 1], [2, 4, 2], [3, 4, 3]])
    const steps = generateWeightedSteps('kruskal', g)
    const final = steps.at(-1)
    assert.equal(final.counters.finds, 12)
    assert.equal(final.counters.rejected, 2)
    assert.equal(final.counters.unions, 4)
    assert.equal(final.counters.compressions, 1)
    assert(steps.some(step => step.phase === 'compress' && step.parents.v4 === 'v1'))
    for (const step of steps) {
      for (const id of Object.keys(g.vertices)) {
        let root = id, traversed = 0
        while (step.parents[root] !== root && traversed++ < 5) root = step.parents[root]
        assert(traversed < 5, 'Parent DSU không tạo chu trình')
      }
      assert.equal(Object.keys(step.parents).filter(id => step.parents[id] === id).reduce((n, id) => n + step.sizes[id], 0), 5)
    }
  })

  test('Weighted traces cover empty, single, dense and invalid input with bounded immutable snapshots', () => {
    for (const kind of Object.keys(weightedCode)) {
      const empty = graph(0, [])
      assert.equal(last(kind, empty, null).result, 'empty')
      const single = graph(1, [])
      assert.equal(last(kind, single, 'v1', 'v1').result, kind === 'dijkstra' ? 'reachable' : 'mst')
      const edges = Array.from({ length: 8 }, (_, i) => Array.from({ length: i }, (_, j) => [j, i, i - j])).flat()
      const dense = graph(8, edges, kind === 'dijkstra')
      const steps = generateWeightedSteps(kind, dense)
      assert(steps.length <= weightedStepLimit(kind, dense))
      assert.equal(steps.filter(s => s.finished).length, 1)
      for (const step of steps) {
        assert(Object.isFrozen(step) && Object.isFrozen(step.counters) && Object.isFrozen(step.weightedGraph.vertices.v1))
        assert(step.pseudocodeLine >= 1 && step.pseudocodeLine <= weightedCode[kind].length)
      }
      assert.equal(steps[0].counters.edgeScans, 0, 'Snapshot đầu không thay đổi khi trace tiến')
    }
    for (const kind of ['prim', 'kruskal']) assert.throws(() => last(kind, graph(2, [[0, 1, 1]], true)), /vô hướng/)
    assert.throws(() => last('dijkstra', graph(2, []), 'v0'), /nguồn/)
    assert.throws(() => last('dijkstra', graph(2, []), 'v1', 'v0'), /đích/)
  })
}

// Advanced graph.
{
  const vertex = index => 'v' + (index + 1)
  const last = (...args) => generateAdvancedGraphSteps(...args).at(-1)

  function samples(seed, visit) {
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 12)
    for (let run = 0; run < 84; run++) {
      const size = run % 6, directed = run % 4 !== 1, signed = run % 3 !== 0
      const edges = []
      for (let from = 0; from < size; from++) {
        for (let to = directed ? 0 : from + 1; to < size; to++) {
          if (from !== to && random() % 3 === 0) edges.push([from, to, random() % 7 - (signed ? 3 : 0)])
        }
      }
      visit(size, edges, directed)
    }
  }

  // Enumerate simple walks starting at each vertex, including walks that
  // return to the start of a simple cycle. Derive affected pairs from
  // reachability to/from any vertex on a negative simple cycle.
  function oracle(n, edges, directed) {
    const arcs = directed ? edges : [...edges, ...edges.map(([u, v, w]) => [v, u, w])]
    const negative = new Set()
    const distance = Array.from({ length: n }, (_, source) => {
      const row = Array(n).fill(Infinity)
      function walk(at, seen, weight) {
        row[at] = Math.min(weight, row[at])
        for (const [from, to, cost] of arcs) {
          if (at !== from) continue
          if (to === source && weight + cost < 0) negative.add(source)
          else if (!seen.includes(to)) walk(to, [...seen, to], weight + cost)
        }
      }
      walk(source, [source], 0)
      return row
    })
    return {
      arcs,
      costs: distance.map((row, i) => row.map((value, j) =>
        [...negative].some(k => distance[i][k] !== Infinity && distance[k][j] !== Infinity) ? -Infinity : value)),
    }
  }

  function checkPath(path, arcs, start, end, cost, size) {
    if (!Number.isFinite(cost)) { assert.deepEqual(path, []); return }
    assert.equal(path[0], vertex(start))
    assert.equal(path.at(-1), vertex(end))
    assert.equal(new Set(path).size, path.length)
    assert(path.length <= size)
    let total = 0
    for (let i = 1; i < path.length; i++) {
      const arc = arcs.find(([from, to]) => path[i - 1] === vertex(from) && path[i] === vertex(to))
      assert(arc)
      total += arc[2]
    }
    assert.equal(total, cost)
  }

  test('Kahn agrees with permutation existence and preserves edge and FIFO ordering', () => {
    function hasOrder(remaining, edges) {
      // Enumerate permutations with an independent predecessor constraint.
      if (!remaining.length) return true
      return remaining.some(id => !edges.some(([from, to]) => to === id && remaining.includes(from))
        && hasOrder(remaining.filter(item => item !== id), edges))
    }
    samples(91, (n, edges) => {
      const g = buildWeightedGraph(true, n, edges)
      const trace = generateAdvancedGraphSteps('topological-sort', g)
      const end = trace.at(-1)
      assert.equal(end.cycle, !hasOrder(Array.from({ length: n }, (_, i) => i), edges))
      if (!end.cycle) {
        assert.equal(new Set(end.order).size, n)
        for (const [from, to] of edges) assert(end.order.indexOf(vertex(from)) < end.order.indexOf(vertex(to)))
      }
      for (let i = 1; i < trace.length; i++) {
        if (trace[i].edge) {
          const target = g.edges[trace[i].edge].to
          assert.equal(trace[i].degree[target], trace[i - 1].degree[target] - 1)
        }
      }
      assert(trace.length <= advancedGraphStepLimit('topological-sort', g))
      assert.equal(end.counters.edgeScans, trace.filter(step => step.edge).length)
    })
    const g = buildWeightedGraph(true, 5, [[0, 1, 9], [0, 3, 0], [2, 3, -1]])
    assert.deepEqual(last('topological-sort', g).order, ['v1', 'v3', 'v5', 'v2', 'v4'])
    assert.throws(() => last('topological-sort', buildWeightedGraph(false, 1, [])), RangeError)
  })

  test('Bellman-Ford and Floyd-Warshall match independent simple-path and cycle enumeration', () => {
    let comparedToDijkstra = 0, comparedToFloyd = 0
    samples(714, (size, edges, directed) => {
      const g = buildWeightedGraph(directed, size, edges)
      const { arcs, costs } = oracle(size, edges, directed)
      const floyd = last('floyd-warshall', g)
      assert.deepEqual(floyd.distances, costs)
      for (let from = 0; from < size; from++) {
        for (let to = 0; to < size; to++) {
          const source = vertex(from), target = vertex(to), cost = costs[from][to]
          const bf = last('bellman-ford', g, source, target)
          assert.deepEqual(Object.values(bf.distance), costs[from])
          checkPath(bf.path, arcs, from, to, cost, size)
          checkPath(floydPath(floyd, from, to), arcs, from, to, cost, size)
          if (edges.every(([, , weight]) => weight >= 0)) {
            assert.deepEqual(bf.distance, generateWeightedSteps('dijkstra', g, source, target).at(-1).distance)
            comparedToDijkstra++
          }
          if (costs.every(row => row.every(d => d !== -Infinity))) {
            assert.deepEqual(Object.values(bf.distance), floyd.distances[from])
            comparedToFloyd++
          }
        }
      }
    })
    assert(comparedToDijkstra > 50 && comparedToFloyd > comparedToDijkstra)
  })

  test('Negative cycles only taint reachable downstream vertices and source/destination pairs', () => {
    const g = buildWeightedGraph(true, 8, [[0, 1, 0], [1, 2, 1], [2, 1, -4], [2, 3, 0], [4, 5, -3], [5, 4, 1], [0, 6, 7]])
    const bf = last('bellman-ford', g, 'v1', 'v7')
    assert.deepEqual(Object.values(bf.distance), [0, -Infinity, -Infinity, -Infinity, Infinity, Infinity, 7, Infinity])
    assert.deepEqual(bf.path, ['v1', 'v7'])
    assert.deepEqual(bf.negative, ['v2', 'v3', 'v4'])
    const fw = last('floyd-warshall', g)
    assert.equal(fw.distances[0][3], -Infinity)
    assert.equal(fw.distances[4][5], -Infinity)
    assert.equal(fw.distances[0][4], Infinity)
    assert.equal(fw.distances[3][3], 0)
    assert.equal(fw.nextHops[0][3], null)
    assert.deepEqual(floydPath(fw, 3, 3), ['v4'])
    assert.deepEqual(last('bellman-ford', buildWeightedGraph(true, 0, [])).distance, {})
  })

  test('Traces are bounded and freeze tables, counters, queues and prior snapshots', () => {
    const edges = Array.from({ length: 8 }, (_, i) =>
      Array.from({ length: 8 }, (_, j) => [i, j, i === 0 ? -1 : 1]).filter(([, j]) => i !== j)).flat()
    const g = buildWeightedGraph(true, 8, edges)
    const fw = generateAdvancedGraphSteps('floyd-warshall', g)
    assert.equal(fw.length, 523)
    assert.equal(fw.length, advancedGraphStepLimit('floyd-warshall', g))
    assert.equal(fw.at(-1).counters.pairChecks, 512)
    assert.equal(fw[0].distances[1][3], 1)
    assert.equal(fw.at(-1).distances[1][3], 0)
    assert.throws(() => { fw[0].distances[0][0] = 10 }, TypeError)
    assert.throws(() => { fw.at(-1).nextHops[0][0] = 10 }, TypeError)
    assert(fw.slice(0, -1).every(step => !step.finished && Object.isFrozen(step.counters)))
    const bf = generateAdvancedGraphSteps('bellman-ford', g, 'v1', 'v2')
    assert(bf.length <= advancedGraphStepLimit('bellman-ford', g))
    assert.equal(bf.at(-1).counters.edgeScans, bf.at(-1).counters.passes * edges.length)
    assert.equal(bf.at(-1).counters.passes, 2)
    assert.equal(bf[0].distance.v2, Infinity)
    assert.throws(() => { bf[0].distance.v2 = 0 }, TypeError)
    const topo = last('topological-sort', buildWeightedGraph(true, 1, []))
    assert.deepEqual(topo.order, ['v1'])
    assert.throws(() => topo.order.pop(), TypeError)
  })
}
