import test from 'node:test'
import assert from 'node:assert/strict'
import { buildGraph, listVertices, inDegree, toAdjacencyMatrix } from '../src/structures/graph.js'
import * as bfsModule from '../src/algorithms/graphBfs.js'
import { assertBfsStepInvariants, lineText, assertDfsStepInvariants, assertGraphStepInvariants } from './helpers/graph-step-invariants.js'
import { deepFreeze } from './helpers/deep-freeze.js'
import * as dfsModule from '../src/algorithms/graphDfs.js'
import * as hasEdgeModule from '../src/algorithms/graphHasEdge.js'
import * as neighborsModule from '../src/algorithms/graphNeighbors.js'

// Graph bfs.
{
  // Preset theo slot (giống src/graph.js): Mẫu A–B, A–C, B–C, C–D, E–F, G cô lập (có hướng thêm C→A);
  // Cây A–B, A–C, B–D, B–E, C–F, C–G; K6 mọi cặp u < v. C5: chu trình A–B–C–D–E–A.
  const SAMPLE_PAIRS = [[0, 1], [0, 2], [1, 2], [2, 3], [4, 5]]
  const TREE_PAIRS = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]]
  const COMPLETE_PAIRS = []
  for (let u = 0; u < 6; u++) {
    for (let v = u + 1; v < 6; v++) COMPLETE_PAIRS.push([u, v])
  }
  const CYCLE5_PAIRS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]

  const presets = {
    sample: (directed) => buildGraph(directed, 7, directed ? [...SAMPLE_PAIRS, [2, 0]] : SAMPLE_PAIRS),
    tree: (directed) => buildGraph(directed, 7, TREE_PAIRS),
    complete: (directed) => buildGraph(directed, 6, COMPLETE_PAIRS),
    cycle5: (directed) => buildGraph(directed, 5, CYCLE5_PAIRS),
    single: (directed) => buildGraph(directed, 1, []),
  }

  const idOf = (graph, label) => listVertices(graph).find((vertex) => vertex.label === label).id
  const labelsOf = (graph, ids) => ids.map((id) => graph.vertices[id].label)
  const run = (graph, label, representation) => bfsModule.generateGraphBfsSteps(graph, idOf(graph, label), representation)

  // "A0 B1 … E—": khoảng cách theo nhãn ở bước cuối, null hiển thị "—".
  function distanceText(step) {
    return listVertices(step.graph)
      .map((vertex) => `${vertex.label}${step.distance[vertex.id] ?? '—'}`)
      .join(' ')
  }

  // Khoảng cách ngắn nhất tính độc lập, KHÔNG dùng hàng đợi: lặp nới cạnh tới khi ổn định (kiểu Bellman–Ford, trọng số 1).
  function shortestDistances(graph, sourceId) {
    const distance = Object.fromEntries(Object.keys(graph.vertices).map((id) => [id, null]))
    distance[sourceId] = 0
    let changed = true
    while (changed) {
      changed = false
      for (const [from, list] of Object.entries(graph.adjacency)) {
        if (distance[from] === null) continue
        for (const to of list) {
          if (distance[to] === null || distance[from] + 1 < distance[to]) {
            distance[to] = distance[from] + 1
            changed = true
          }
        }
      }
    }
    return distance
  }

  // Số lần mỗi đỉnh vào hàng đợi và dãy lấy ra, đọc thẳng từ frontierIds giữa hai bước liên tiếp:
  // hàng dài thêm = enqueue phần tử cuối; hàng ngắn đi = dequeue phần tử đầu của bước trước.
  function queueEvents(steps) {
    const enqueues = {}
    const dequeues = []
    steps.forEach((step, index) => {
      const before = index === 0 ? [] : steps[index - 1].frontierIds
      const after = step.frontierIds
      if (after.length > before.length) {
        const id = after.at(-1)
        enqueues[id] = (enqueues[id] ?? 0) + 1
      } else if (after.length < before.length) {
        dequeues.push(before[0])
      }
    })
    return { enqueues, dequeues }
  }

  test('mã giả BFS: danh sách kề và ma trận kề cùng 7 dòng, chỉ khác dòng 4–5', () => {
    assert.deepEqual(bfsModule.listBfsPseudocode, [
      'visited[s] ← true; dist[s] ← 0; Q ← [s]',
      'while Q không rỗng:',
      '  u ← dequeue(Q)',
      '  for each w in Adj[u]:',
      '    if not visited[w]:',
      '      visited[w] ← true; dist[w] ← dist[u] + 1; parent[w] ← u; enqueue(Q, w)',
      'return dist, parent',
    ])
    assert.deepEqual(bfsModule.matrixBfsPseudocode, [
      'visited[s] ← true; dist[s] ← 0; Q ← [s]',
      'while Q không rỗng:',
      '  u ← dequeue(Q)',
      '  for each w in V:',
      '    if M[u][w] = 1 and not visited[w]:',
      '      visited[w] ← true; dist[w] ← dist[u] + 1; parent[w] ← u; enqueue(Q, w)',
      'return dist, parent',
    ])
  })

  // Số dò tay ở bước lập kế hoạch. Số bước: danh sách 2R + D + 2, ma trận 2R + R·V + 2 (R đỉnh tới được, D = reads danh sách).
  const expectations = [
    { name: 'Mẫu vô hướng', make: () => presets.sample(false), order: 'A B C D', distance: 'A0 B1 C1 D2 E— F— G—', list: [8, 18], matrix: [28, 38] },
    { name: 'Cây vô hướng', make: () => presets.tree(false), order: 'A B C D E F G', distance: 'A0 B1 C1 D2 E2 F2 G2', list: [12, 28], matrix: [49, 65] },
    { name: 'K6 vô hướng', make: () => presets.complete(false), order: 'A B C D E F', distance: 'A0 B1 C1 D1 E1 F1', list: [30, 44], matrix: [36, 50] },
    { name: 'Mẫu có hướng', make: () => presets.sample(true), order: 'A B C D', distance: 'A0 B1 C1 D2 E— F— G—', list: [5, 15], matrix: [28, 38] },
    { name: 'Một đỉnh', make: () => presets.single(false), order: 'A', distance: 'A0', list: [0, 4], matrix: [1, 5] },
  ]

  for (const { name, make, order, distance, list, matrix } of expectations) {
    test(`${name}, nguồn A: thứ tự ${order}; ${distance}; danh sách reads ${list[0]} / ${list[1]} bước; ma trận reads ${matrix[0]} / ${matrix[1]} bước`, () => {
      const graph = make()
      for (const [representation, [reads, stepCount]] of [['list', list], ['matrix', matrix]]) {
        const steps = run(graph, 'A', representation)
        const last = steps.at(-1)

        assertBfsStepInvariants(steps)
        assert.equal(labelsOf(graph, last.orderIds).join(' '), order, representation)
        assert.equal(distanceText(last), distance, representation)
        assert.equal(last.reads, reads, representation)
        assert.equal(steps.length, stepCount, representation)
        assert.deepEqual(last.result, { reachable: last.orderIds.length })
      }
    })
  }

  test('Mẫu vô hướng, nguồn G (cô lập): chỉ thăm G; danh sách 4 bước reads 0, ma trận 11 bước reads 7', () => {
    const graph = presets.sample(false)
    const list = run(graph, 'G', 'list')
    const matrix = run(graph, 'G', 'matrix')

    for (const steps of [list, matrix]) {
      assertBfsStepInvariants(steps)
      assert.deepEqual(labelsOf(graph, steps.at(-1).orderIds), ['G'])
      assert.equal(distanceText(steps.at(-1)), 'A— B— C— D— E— F— G0')
    }
    assert.deepEqual([list.length, list.at(-1).reads], [4, 0])
    assert.deepEqual([matrix.length, matrix.at(-1).reads], [11, 7])
  })

  test('Mẫu vô hướng, danh sách, nguồn A: dãy dòng mã giả, reads và chữ của dòng được tô', () => {
    const graph = presets.sample(false)
    const steps = run(graph, 'A', 'list')

    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 1, 3, 5, 6, 5, 6, 3, 5, 5, 3, 5, 5, 5, 6, 3, 5, 7])
    assert.deepEqual(steps.map((step) => step.reads), [0, 0, 0, 1, 1, 2, 2, 2, 3, 4, 4, 5, 6, 7, 7, 7, 8, 8])
    assert.equal(lineText(bfsModule.listBfsPseudocode, steps[2]), '  u ← dequeue(Q)')
    assert.equal(lineText(bfsModule.listBfsPseudocode, steps[3]), '    if not visited[w]:')
    assert.equal(lineText(bfsModule.listBfsPseudocode, steps[4]).trim().startsWith('visited[w] ← true'), true)
    assert.equal(lineText(bfsModule.listBfsPseudocode, steps.at(-1)), 'return dist, parent')

    // Bước 7: lấy B khỏi hàng đợi. Bước 3: đọc B trong Adj[A].
    assert.equal(steps[7].message, 'Q không rỗng: lấy B khỏi đầu hàng đợi (dist = 1). Hàng đợi còn: C.')
    assert.equal(steps[7].currentVertexId, idOf(graph, 'B'))
    assert.equal(steps[7].currentEdge, null)
    assert.deepEqual(steps[3].currentEdge, { from: idOf(graph, 'A'), to: idOf(graph, 'B') })
    assert.deepEqual(labelsOf(graph, steps[4].frontierIds), ['B'])
    assert.equal(steps[15].message, 'Q không rỗng: lấy D khỏi đầu hàng đợi (dist = 2). Hàng đợi còn: (rỗng).')
  })

  test('Ma trận, đồ thị một đỉnh: 5 bước, đọc đúng ô M[A][A] (bằng 0, không có cạnh)', () => {
    const graph = presets.single(false)
    const steps = run(graph, 'A', 'matrix')
    const [a] = listVertices(graph).map((vertex) => vertex.id)

    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 1, 3, 5, 7])
    assert.deepEqual(steps.map((step) => step.reads), [0, 0, 0, 1, 1])
    assert.deepEqual(steps[3].matrixCell, { rowId: a, colId: a })
    assert.equal(steps[3].currentEdge, null)
    assert.equal(lineText(bfsModule.matrixBfsPseudocode, steps[3]), '    if M[u][w] = 1 and not visited[w]:')
  })

  test('Ma trận, Mẫu vô hướng nguồn A: ô bằng 1 có currentEdge, ô bằng 0 thì không; đỉnh mới thêm bước dòng 6', () => {
    const graph = presets.sample(false)
    const steps = run(graph, 'A', 'matrix')
    const [a, b] = listVertices(graph).map((vertex) => vertex.id)

    // Bước 3: M[A][A] = 0. Bước 4: M[A][B] = 1, B chưa đánh dấu. Bước 5: enqueue B.
    assert.deepEqual([steps[3].matrixCell, steps[3].currentEdge], [{ rowId: a, colId: a }, null])
    assert.deepEqual([steps[4].matrixCell, steps[4].currentEdge], [{ rowId: a, colId: b }, { from: a, to: b }])
    assert.deepEqual([steps[4].pseudocodeLine, steps[5].pseudocodeLine], [5, 6])
    assert.deepEqual(steps[5].frontierIds, [b])
  })

  test('Bước kết thúc: currentVertexId, currentEdge, matrixCell đều null; chỉ bước cuối finished', () => {
    for (const representation of ['list', 'matrix']) {
      const last = run(presets.sample(false), 'A', representation).at(-1)
      assert.deepEqual([last.currentVertexId, last.currentEdge, last.matrixCell], [null, null, null])
      assert.equal(last.finished, true)
      assert.deepEqual(last.frontierIds, [])
    }
  })

  test('C5 vô hướng, nguồn A: thứ tự A, B, E, C, D; dist C = 2 và D = 2 (dùng ngăn xếp sẽ ra C = 3)', () => {
    const graph = presets.cycle5(false)
    for (const representation of ['list', 'matrix']) {
      const last = run(graph, 'A', representation).at(-1)
      assert.deepEqual(labelsOf(graph, last.orderIds), ['A', 'B', 'E', 'C', 'D'])
      assert.equal(distanceText(last), 'A0 B1 C2 D2 E1')
    }
  })

  test('Có hướng chỉ đi theo cạnh ra: Mẫu có hướng nguồn B → B, C, A, D; nguồn D chỉ có D; nguồn E → E, F', () => {
    const graph = presets.sample(true)
    const orderFrom = (label) => labelsOf(graph, run(graph, label, 'list').at(-1).orderIds).join(' ')

    assert.equal(orderFrom('B'), 'B C A D')
    assert.equal(distanceText(run(graph, 'B', 'list').at(-1)), 'A2 B0 C1 D2 E— F— G—')
    assert.equal(orderFrom('D'), 'D')
    assert.equal(orderFrom('E'), 'E F')
  })

  // Mọi nguồn × 5 đồ thị × 2 chế độ × 2 biểu diễn.
  for (const [presetName, make] of Object.entries(presets)) {
    for (const directed of [false, true]) {
      for (const representation of ['list', 'matrix']) {
        const mode = directed ? 'có hướng' : 'vô hướng'

        test(`${presetName} ${mode}, ${representation}, mọi nguồn: bất biến, mỗi đỉnh vào hàng đợi đúng một lần, dist ngắn nhất, reads, số bước`, () => {
          const graph = make(directed)
          const vertexCount = listVertices(graph).length

          for (const { id: sourceId } of listVertices(graph)) {
            const steps = bfsModule.generateGraphBfsSteps(graph, sourceId, representation)
            const last = steps.at(-1)
            const expected = shortestDistances(graph, sourceId)
            const reachable = Object.keys(expected).filter((id) => expected[id] !== null)
            const { enqueues, dequeues } = queueEvents(steps)
            const where = `nguồn ${graph.vertices[sourceId].label}`

            assertBfsStepInvariants(steps)
            assert.deepEqual(last.distance, expected, `${where}: dist khác đường đi ngắn nhất`)
            assert.deepEqual(enqueues, Object.fromEntries(reachable.map((id) => [id, 1])), `${where}: số lần enqueue`)
            assert.deepEqual(dequeues, last.orderIds, `${where}: thứ tự dequeue khác orderIds`)
            assert.deepEqual([...last.visitedIds].sort(), [...reachable].sort(), `${where}: tập đỉnh tới được`)

            const outDegreeSum = reachable.reduce((total, id) => total + graph.adjacency[id].length, 0)
            const reads = representation === 'list' ? outDegreeSum : reachable.length * vertexCount
            assert.equal(last.reads, reads, `${where}: reads`)
            assert.equal(steps.length, 2 * reachable.length + reads + 2, `${where}: số bước`)
          }
        })
      }
    }
  }

  test('Không sửa đồ thị đầu vào (deepFreeze); mỗi bước giữ đồ thị và mảng/đối tượng riêng', () => {
    const graph = deepFreeze(presets.sample(false))
    const steps = run(graph, 'A', 'list')

    for (let index = 1; index < steps.length; index++) {
      const [previous, current] = [steps[index - 1], steps[index]]
      assert.notEqual(current.graph, previous.graph)
      assert.notEqual(current.graph, graph)
      for (const field of ['visitedIds', 'frontierIds', 'orderIds', 'distance', 'parentIds']) {
        assert.notEqual(current[field], previous[field], `bước ${index}: ${field} dùng chung với bước trước`)
      }
    }

    steps[4].distance[idOf(graph, 'B')] = 99
    steps[4].frontierIds.push('v1')
    assert.equal(steps[5].distance[idOf(graph, 'B')], 1)
    assert.deepEqual(labelsOf(graph, steps[5].frontierIds), ['B'])
  })

  test('Nguồn không có trong đồ thị hoặc cách biểu diễn lạ thì ném RangeError', () => {
    const graph = presets.sample(false)
    assert.throws(() => bfsModule.generateGraphBfsSteps(graph, 'v99', 'list'), RangeError)
    assert.throws(() => bfsModule.generateGraphBfsSteps(graph, idOf(graph, 'A'), 'grid'), RangeError)
  })
}

// Graph dfs.
{
  // Preset theo slot (giống src/graph.js): Mẫu A–B, A–C, B–C, C–D, E–F, G cô lập (có hướng thêm C→A);
  // Cây A–B, A–C, B–D, B–E, C–F, C–G; K6 mọi cặp u < v. C5: chu trình A–B–C–D–E–A.
  const SAMPLE_PAIRS = [[0, 1], [0, 2], [1, 2], [2, 3], [4, 5]]
  const TREE_PAIRS = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]]
  const COMPLETE_PAIRS = []
  for (let u = 0; u < 6; u++) {
    for (let v = u + 1; v < 6; v++) COMPLETE_PAIRS.push([u, v])
  }
  const CYCLE5_PAIRS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]

  const presets = {
    sample: (directed) => buildGraph(directed, 7, directed ? [...SAMPLE_PAIRS, [2, 0]] : SAMPLE_PAIRS),
    tree: (directed) => buildGraph(directed, 7, TREE_PAIRS),
    complete: (directed) => buildGraph(directed, 6, COMPLETE_PAIRS),
    cycle5: (directed) => buildGraph(directed, 5, CYCLE5_PAIRS),
    single: (directed) => buildGraph(directed, 1, []),
  }

  const idOf = (graph, label) => listVertices(graph).find((vertex) => vertex.label === label).id
  const labelsOf = (graph, ids) => ids.map((id) => graph.vertices[id].label)
  const run = (graph, label, representation) => dfsModule.generateGraphDfsSteps(graph, idOf(graph, label), representation)

  // DFS ĐỆ QUY độc lập (không dùng generator): thứ tự thăm, mốc vào/ra, parent, độ sâu ngăn xếp tối đa (số khung).
  function recursiveDfs(graph, sourceId) {
    const ids = Object.keys(graph.vertices)
    const result = {
      order: [],
      discovery: Object.fromEntries(ids.map((id) => [id, null])),
      finish: Object.fromEntries(ids.map((id) => [id, null])),
      parent: Object.fromEntries(ids.map((id) => [id, null])),
      maxDepth: 0,
    }
    let clock = 0
    const visit = (vertexId, depth) => {
      result.order.push(vertexId)
      result.discovery[vertexId] = ++clock
      result.maxDepth = Math.max(result.maxDepth, depth)
      for (const neighborId of graph.adjacency[vertexId]) {
        if (result.discovery[neighborId] !== null) continue
        result.parent[neighborId] = vertexId
        visit(neighborId, depth + 1)
      }
      result.finish[vertexId] = ++clock
    }
    visit(sourceId, 1)
    return result
  }

  // "A(1,14) B(2,7) …": mốc vào/ra theo nhãn ở bước cuối, chỉ các đỉnh đã thăm.
  function stampsText(step) {
    return listVertices(step.graph)
      .filter((vertex) => step.discovery[vertex.id] !== null)
      .map((vertex) => `${vertex.label}(${step.discovery[vertex.id]},${step.finish[vertex.id]})`)
      .join(' ')
  }

  // Số lần mỗi đỉnh được đẩy vào ngăn xếp, đọc thẳng từ callStackIds giữa hai bước liên tiếp.
  function pushCounts(steps) {
    const counts = {}
    steps.forEach((step, index) => {
      const before = index === 0 ? [] : steps[index - 1].callStackIds
      if (step.callStackIds.length > before.length) {
        const id = step.callStackIds.at(-1)
        counts[id] = (counts[id] ?? 0) + 1
      }
    })
    return counts
  }

  const maxStackLength = (steps) => Math.max(...steps.map((step) => step.callStackIds.length))

  test('mã giả DFS: danh sách kề và ma trận kề cùng 6 dòng, chỉ khác dòng 3–4', () => {
    assert.deepEqual(dfsModule.listDfsPseudocode, [
      'DFS(u):',
      '  visited[u] ← true; t ← t + 1; vào[u] ← t',
      '  for each w in Adj[u]:',
      '    if not visited[w]:',
      '      parent[w] ← u; DFS(w)',
      '  t ← t + 1; ra[u] ← t; return',
    ])
    assert.deepEqual(dfsModule.matrixDfsPseudocode, [
      'DFS(u):',
      '  visited[u] ← true; t ← t + 1; vào[u] ← t',
      '  for each w in V:',
      '    if M[u][w] = 1 and not visited[w]:',
      '      parent[w] ← u; DFS(w)',
      '  t ← t + 1; ra[u] ← t; return',
    ])
  })

  // Số dò tay ở bước lập kế hoạch. Số bước: danh sách 3R + D, ma trận 3R + R·V (R đỉnh tới được, D = reads danh sách).
  const expectations = [
    { name: 'Mẫu vô hướng', make: () => presets.sample(false), order: 'A B C D', depth: 4, list: [8, 20], matrix: [28, 40] },
    { name: 'Cây vô hướng', make: () => presets.tree(false), order: 'A B D E C F G', depth: 3, list: [12, 33], matrix: [49, 70] },
    { name: 'K6 vô hướng', make: () => presets.complete(false), order: 'A B C D E F', depth: 6, list: [30, 48], matrix: [36, 54] },
    { name: 'Mẫu có hướng', make: () => presets.sample(true), order: 'A B C D', depth: 4, list: [5, 17], matrix: [28, 40] },
    { name: 'C5 vô hướng', make: () => presets.cycle5(false), order: 'A B C D E', depth: 5, list: [10, 25], matrix: [25, 40] },
    { name: 'Một đỉnh', make: () => presets.single(false), order: 'A', depth: 1, list: [0, 3], matrix: [1, 4] },
  ]

  for (const { name, make, order, depth, list, matrix } of expectations) {
    test(`${name}, nguồn A: thứ tự ${order}; ngăn xếp sâu nhất ${depth}; danh sách reads ${list[0]} / ${list[1]} bước; ma trận reads ${matrix[0]} / ${matrix[1]} bước`, () => {
      const graph = make()
      for (const [representation, [reads, stepCount]] of [['list', list], ['matrix', matrix]]) {
        const steps = run(graph, 'A', representation)
        const last = steps.at(-1)

        assertDfsStepInvariants(steps)
        assert.equal(labelsOf(graph, last.visitedIds).join(' '), order, representation)
        assert.equal(last.reads, reads, representation)
        assert.equal(steps.length, stepCount, representation)
        assert.equal(maxStackLength(steps), depth, representation)
        assert.deepEqual(last.result, { reachable: last.visitedIds.length, maxStackDepth: depth }, representation)
      }
    })
  }

  test('Mốc vào/ra: Cây từ A là A(1,14) B(2,7) D(3,4) E(5,6) C(8,13) F(9,10) G(11,12); Mẫu từ A là A(1,8) B(2,7) C(3,6) D(4,5)', () => {
    for (const representation of ['list', 'matrix']) {
      assert.equal(stampsText(run(presets.tree(false), 'A', representation).at(-1)),
        'A(1,14) B(2,7) C(8,13) D(3,4) E(5,6) F(9,10) G(11,12)', representation)
      assert.equal(stampsText(run(presets.sample(false), 'A', representation).at(-1)),
        'A(1,8) B(2,7) C(3,6) D(4,5)', representation)
    }
  })

  test('Cây và C5 phân biệt DFS với BFS: Cây A B D E C F G (BFS: A B C D E F G); C5 A B C D E (BFS: A B E C D)', () => {
    for (const representation of ['list', 'matrix']) {
      const tree = presets.tree(false)
      const cycle = presets.cycle5(false)
      assert.deepEqual(labelsOf(tree, run(tree, 'A', representation).at(-1).visitedIds), ['A', 'B', 'D', 'E', 'C', 'F', 'G'])
      assert.deepEqual(labelsOf(cycle, run(cycle, 'A', representation).at(-1).visitedIds), ['A', 'B', 'C', 'D', 'E'])
    }
  })

  test('Mẫu vô hướng, nguồn G (cô lập): chỉ thăm G; danh sách 3 bước reads 0, ma trận 10 bước reads 7', () => {
    const graph = presets.sample(false)
    const list = run(graph, 'G', 'list')
    const matrix = run(graph, 'G', 'matrix')

    for (const steps of [list, matrix]) {
      assertDfsStepInvariants(steps)
      assert.deepEqual(labelsOf(graph, steps.at(-1).visitedIds), ['G'])
      assert.equal(stampsText(steps.at(-1)), 'G(1,2)')
    }
    assert.deepEqual([list.length, list.at(-1).reads], [3, 0])
    assert.deepEqual([matrix.length, matrix.at(-1).reads], [10, 7])
  })

  test('Mẫu vô hướng, danh sách, nguồn A: dãy dòng mã giả, reads, ngăn xếp và chữ của dòng được tô', () => {
    const graph = presets.sample(false)
    const steps = run(graph, 'A', 'list')

    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 2, 4, 5, 2, 4, 4, 5, 2, 4, 4, 4, 5, 2, 4, 6, 6, 6, 4, 6])
    assert.deepEqual(steps.map((step) => step.reads), [0, 0, 1, 1, 1, 2, 3, 3, 3, 4, 5, 6, 6, 6, 7, 7, 7, 7, 8, 8])
    assert.deepEqual(steps.map((step) => labelsOf(graph, step.callStackIds).join('')),
      ['', 'A', 'A', 'A', 'AB', 'AB', 'AB', 'AB', 'ABC', 'ABC', 'ABC', 'ABC', 'ABC', 'ABCD', 'ABCD', 'ABC', 'AB', 'A', 'A', ''])
    assert.equal(lineText(dfsModule.listDfsPseudocode, steps[1]), '  visited[u] ← true; t ← t + 1; vào[u] ← t')
    assert.equal(lineText(dfsModule.listDfsPseudocode, steps[2]), '    if not visited[w]:')
    assert.equal(lineText(dfsModule.listDfsPseudocode, steps[3]), '      parent[w] ← u; DFS(w)')
    assert.equal(lineText(dfsModule.listDfsPseudocode, steps.at(-1)), '  t ← t + 1; ra[u] ← t; return')

    assert.equal(steps[4].message, 'Vào DFS(B): đánh dấu B, vào[B] = 2. Ngăn xếp (đáy → đỉnh): A, B.')
    assert.equal(steps[5].message, 'A đã được thăm: bỏ qua.')
    assert.equal(steps[6].message, 'C chưa được thăm.')
    assert.equal(steps[7].message, 'parent[C] = B; gọi DFS(C).')
    assert.equal(steps[15].message, 'Đọc hết Adj[D]: ra[D] = 5, trả về C.')
    assert.equal(steps.at(-1).message, 'Đọc hết Adj[A]: ra[A] = 8, DFS(A) trả về, ngăn xếp rỗng. Đã thăm 4/7 đỉnh (đã đọc 8).')
  })

  test('Bước "gọi": parent[w] đã gán khi w CHƯA thăm, currentEdge = (u, w); bước "vào w" ngay sau mới thăm w, currentEdge = null', () => {
    const graph = presets.sample(false)
    const [a, b] = listVertices(graph).map((vertex) => vertex.id)
    const steps = run(graph, 'A', 'list')
    const [call, enter] = [steps[3], steps[4]]

    assert.equal(call.parentIds[b], a)
    assert.equal(call.visitedIds.includes(b), false)
    assert.equal(call.discovery[b], null)
    assert.deepEqual(call.currentEdge, { from: a, to: b })
    assert.deepEqual(call.callStackIds, [a])
    assert.equal(call.currentVertexId, a)

    assert.equal(enter.visitedIds.includes(b), true)
    assert.equal(enter.currentEdge, null)
    assert.deepEqual(enter.callStackIds, [a, b])
    assert.equal(enter.currentVertexId, b)
  })

  test('Bước "ra u": u đã đóng và rời ngăn xếp, currentVertexId là đỉnh cha (đỉnh mới của ngăn xếp)', () => {
    const graph = presets.sample(false)
    const steps = run(graph, 'A', 'list')
    const finishD = steps[15]

    assert.deepEqual(labelsOf(graph, finishD.finishedIds), ['D'])
    assert.deepEqual(labelsOf(graph, finishD.callStackIds), ['A', 'B', 'C'])
    assert.equal(finishD.currentVertexId, idOf(graph, 'C'))
    assert.deepEqual([finishD.currentEdge, finishD.matrixCell], [null, null])
  })

  test('Bước cuối là bước ra(s): finished, dòng 6, currentVertexId/currentEdge/matrixCell null, ngăn xếp rỗng, mọi đỉnh đã thăm đã đóng', () => {
    for (const representation of ['list', 'matrix']) {
      const steps = run(presets.sample(false), 'A', representation)
      const last = steps.at(-1)
      assert.equal(last.finished, true)
      assert.equal(last.pseudocodeLine, 6)
      assert.deepEqual([last.currentVertexId, last.currentEdge, last.matrixCell], [null, null, null])
      assert.deepEqual(last.callStackIds, [])
      assert.deepEqual([...last.finishedIds].sort(), [...last.visitedIds].sort())
      assert.equal(steps.filter((step) => step.finished).length, 1)
    }
  })

  test('Ma trận, đồ thị một đỉnh: 4 bước, đọc đúng ô M[A][A] (bằng 0, không có cạnh)', () => {
    const graph = presets.single(false)
    const steps = run(graph, 'A', 'matrix')
    const [a] = listVertices(graph).map((vertex) => vertex.id)

    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 2, 4, 6])
    assert.deepEqual(steps.map((step) => step.reads), [0, 0, 1, 1])
    assert.deepEqual([steps[2].matrixCell, steps[2].currentEdge], [{ rowId: a, colId: a }, null])
    assert.equal(steps[2].message, 'M[A][A] = 0: bỏ qua.')
    assert.equal(lineText(dfsModule.matrixDfsPseudocode, steps[2]), '    if M[u][w] = 1 and not visited[w]:')
  })

  test('Ma trận, Mẫu vô hướng nguồn A: ô 0 không có currentEdge; ô 1 có; bước gọi giữ ô đang đọc; bước vào bỏ ô', () => {
    const graph = presets.sample(false)
    const steps = run(graph, 'A', 'matrix')
    const [a, b] = listVertices(graph).map((vertex) => vertex.id)

    // Bước 2: M[A][A] = 0. Bước 3: M[A][B] = 1, B chưa thăm. Bước 4: gọi DFS(B). Bước 5: vào B.
    assert.deepEqual([steps[2].matrixCell, steps[2].currentEdge], [{ rowId: a, colId: a }, null])
    assert.deepEqual([steps[3].matrixCell, steps[3].currentEdge], [{ rowId: a, colId: b }, { from: a, to: b }])
    assert.equal(steps[3].message, 'M[A][B] = 1, B chưa được thăm.')
    assert.deepEqual([steps[4].pseudocodeLine, steps[4].matrixCell, steps[4].currentEdge], [5, { rowId: a, colId: b }, { from: a, to: b }])
    assert.deepEqual([steps[5].pseudocodeLine, steps[5].matrixCell, steps[5].currentEdge], [2, null, null])
  })

  test('Có hướng chỉ đi theo cạnh ra: Mẫu có hướng nguồn B → B C A D; nguồn D chỉ có D; nguồn E → E F', () => {
    const graph = presets.sample(true)
    const orderFrom = (label) => labelsOf(graph, run(graph, label, 'list').at(-1).visitedIds).join(' ')

    assert.equal(orderFrom('B'), 'B C A D')
    assert.equal(orderFrom('D'), 'D')
    assert.equal(orderFrom('E'), 'E F')
  })

  // Mọi nguồn × 5 đồ thị × 2 chế độ × 2 biểu diễn, đối chiếu với DFS đệ quy độc lập.
  for (const [presetName, make] of Object.entries(presets)) {
    for (const directed of [false, true]) {
      for (const representation of ['list', 'matrix']) {
        const mode = directed ? 'có hướng' : 'vô hướng'

        test(`${presetName} ${mode}, ${representation}, mọi nguồn: bất biến, khớp DFS đệ quy, mỗi đỉnh vào ngăn xếp đúng một lần, mốc lồng nhau, reads, số bước`, () => {
          const graph = make(directed)
          const vertexCount = listVertices(graph).length

          for (const { id: sourceId } of listVertices(graph)) {
            const steps = dfsModule.generateGraphDfsSteps(graph, sourceId, representation)
            const last = steps.at(-1)
            const expected = recursiveDfs(graph, sourceId)
            const reachable = expected.order
            const where = `nguồn ${graph.vertices[sourceId].label}`

            assertDfsStepInvariants(steps)
            assert.deepEqual(last.visitedIds, expected.order, `${where}: thứ tự thăm khác DFS đệ quy`)
            assert.deepEqual(last.discovery, expected.discovery, `${where}: mốc vào`)
            assert.deepEqual(last.finish, expected.finish, `${where}: mốc ra`)
            assert.deepEqual(last.parentIds, expected.parent, `${where}: parent`)
            assert.deepEqual(pushCounts(steps), Object.fromEntries(reachable.map((id) => [id, 1])), `${where}: số lần vào ngăn xếp`)
            assert.equal(maxStackLength(steps), expected.maxDepth, `${where}: độ sâu ngăn xếp tối đa`)
            assert.equal(last.result.maxStackDepth, expected.maxDepth, `${where}: result.maxStackDepth`)

            // Mốc lồng nhau: khoảng [vào, ra] của con nằm trong khoảng của cha.
            for (const id of reachable) {
              const parentId = last.parentIds[id]
              if (parentId === null) continue
              assert.ok(last.discovery[parentId] < last.discovery[id] && last.finish[id] < last.finish[parentId],
                `${where}: khoảng của ${graph.vertices[id].label} không nằm trong khoảng của cha`)
            }

            const outDegreeSum = reachable.reduce((total, id) => total + graph.adjacency[id].length, 0)
            const reads = representation === 'list' ? outDegreeSum : reachable.length * vertexCount
            assert.equal(last.reads, reads, `${where}: reads`)
            assert.equal(steps.length, 3 * reachable.length + reads, `${where}: số bước`)
          }
        })
      }
    }
  }

  test('Độ sâu ngăn xếp mỗi bước = độ sâu theo parent của đỉnh ngăn xếp + 1 (Cây, nguồn A)', () => {
    const graph = presets.tree(false)
    const steps = run(graph, 'A', 'list')
    const depthOf = (step, id) => {
      let depth = 0
      for (let current = id; current !== null; current = step.parentIds[current]) depth++
      return depth
    }

    for (const step of steps) {
      if (step.currentVertexId === null) continue
      assert.equal(step.callStackIds.length, depthOf(step, step.currentVertexId))
    }
  })

  test('Không sửa đồ thị đầu vào (deepFreeze); mỗi bước giữ đồ thị và mảng/đối tượng riêng', () => {
    const graph = deepFreeze(presets.sample(false))
    const steps = run(graph, 'A', 'list')

    for (let index = 1; index < steps.length; index++) {
      const [previous, current] = [steps[index - 1], steps[index]]
      assert.notEqual(current.graph, previous.graph)
      assert.notEqual(current.graph, graph)
      for (const field of ['visitedIds', 'callStackIds', 'finishedIds', 'discovery', 'finish', 'parentIds']) {
        assert.notEqual(current[field], previous[field], `bước ${index}: ${field} dùng chung với bước trước`)
      }
    }

    steps[4].discovery[idOf(graph, 'B')] = 99
    steps[4].callStackIds.push('v7')
    assert.equal(steps[5].discovery[idOf(graph, 'B')], 2)
    assert.deepEqual(labelsOf(graph, steps[5].callStackIds), ['A', 'B'])
  })

  test('Nguồn không có trong đồ thị hoặc cách biểu diễn lạ thì ném RangeError', () => {
    const graph = presets.sample(false)
    assert.throws(() => dfsModule.generateGraphDfsSteps(graph, 'v99', 'list'), RangeError)
    assert.throws(() => dfsModule.generateGraphDfsSteps(graph, idOf(graph, 'A'), 'grid'), RangeError)
  })
}

// Graph has edge.
{
  // Preset Mẫu (theo slot): A–B, A–C, B–C, C–D, E–F; G cô lập. Có hướng thêm C→A.
  const SAMPLE_PAIRS = [[0, 1], [0, 2], [1, 2], [2, 3], [4, 5]]
  const undirectedSample = () => buildGraph(false, 7, SAMPLE_PAIRS)
  const directedSample = () => buildGraph(true, 7, [...SAMPLE_PAIRS, [2, 0]])
  const idOf = (graph, label) => listVertices(graph).find((vertex) => vertex.label === label).id

  function run(graph, from, to, representation) {
    return hasEdgeModule.generateGraphHasEdgeSteps(graph, idOf(graph, from), idOf(graph, to), representation)
  }

  const listLines = () => hasEdgeModule.listHasEdgePseudocode
  const matrixLines = () => hasEdgeModule.matrixHasEdgePseudocode

  test('mã giả Kiểm tra kề: danh sách kề 3 dòng, ma trận kề 1 dòng', () => {
    assert.deepEqual(listLines(), [
      'for each w in Adj[u]:',
      '  if w = v: return true',
      'return false',
    ])
    assert.deepEqual(matrixLines(), ['return M[u][v] = 1'])
  })

  test('vô hướng, danh sách: (A, C) → 3 bước, reads 2, true; bước khớp là bước cuối', () => {
    const graph = undirectedSample()
    const steps = run(graph, 'A', 'C', 'list')

    assertGraphStepInvariants(steps)
    assert.equal(steps.length, 3)
    assert.deepEqual(steps.map((step) => step.reads), [0, 1, 2])
    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 2, 2])
    assert.deepEqual(steps[1].currentEdge, { from: idOf(graph, 'A'), to: idOf(graph, 'B') })
    assert.equal(steps[2].currentVertexId, idOf(graph, 'C'))
    assert.equal(lineText(listLines(), steps[2]), '  if w = v: return true')
    assert.equal(steps.at(-1).result, true)
    assert.equal(steps[0].result, null)
  })

  test('vô hướng, danh sách: (A, D) → 4 bước, reads 2, false; bước kết luận không tăng reads', () => {
    const steps = run(undirectedSample(), 'A', 'D', 'list')

    assertGraphStepInvariants(steps)
    assert.equal(steps.length, 4)
    assert.deepEqual(steps.map((step) => step.reads), [0, 1, 2, 2])
    assert.equal(lineText(listLines(), steps.at(-1)), 'return false')
    assert.equal(steps.at(-1).currentEdge, null)
    assert.equal(steps.at(-1).result, false)
  })

  test('vô hướng, danh sách: (G, A) với Adj[G] rỗng → 2 bước, reads 0, false', () => {
    const steps = run(undirectedSample(), 'G', 'A', 'list')

    assertGraphStepInvariants(steps)
    assert.equal(steps.length, 2)
    assert.equal(steps.at(-1).reads, 0)
    assert.equal(steps.at(-1).result, false)
  })

  test('(u, u): danh sách đọc hết Adj[u] (reads = deg(u)), ma trận đọc M[u][u] = 0; đều false, không lỗi', () => {
    const list = run(undirectedSample(), 'C', 'C', 'list')
    const matrix = run(undirectedSample(), 'C', 'C', 'matrix')

    assertGraphStepInvariants(list)
    assert.equal(list.length, 5)
    assert.equal(list.at(-1).reads, 3)
    assert.equal(list.at(-1).result, false)

    assertGraphStepInvariants(matrix)
    assert.equal(matrix.at(-1).reads, 1)
    assert.equal(matrix.at(-1).result, false)
    assert.equal(matrix.at(-1).currentEdge, null)
  })

  test('vô hướng, ma trận: luôn 2 bước, reads 1; có cạnh thì currentEdge là cạnh đó', () => {
    const graph = undirectedSample()
    const found = run(graph, 'A', 'C', 'matrix')
    const missing = run(graph, 'A', 'D', 'matrix')

    for (const steps of [found, missing]) {
      assertGraphStepInvariants(steps)
      assert.equal(steps.length, 2)
      assert.deepEqual(steps.map((step) => step.reads), [0, 1])
      assert.equal(lineText(matrixLines(), steps[1]), 'return M[u][v] = 1')
    }

    assert.deepEqual(found[1].matrixCell, { rowId: idOf(graph, 'A'), colId: idOf(graph, 'C') })
    assert.deepEqual(found[1].currentEdge, { from: idOf(graph, 'A'), to: idOf(graph, 'C') })
    assert.equal(found[1].result, true)
    assert.equal(missing[1].currentEdge, null)
    assert.equal(missing[1].result, false)
  })

  test('có hướng: (C, A) có cạnh C→A; (D, C) không có dù có C→D (Adj[D] rỗng, reads 0)', () => {
    const graph = directedSample()

    const back = run(graph, 'C', 'A', 'list')
    assertGraphStepInvariants(back)
    assert.equal(back.length, 2)
    assert.equal(back.at(-1).reads, 1)
    assert.equal(back.at(-1).result, true)

    const reverse = run(graph, 'D', 'C', 'list')
    assertGraphStepInvariants(reverse)
    assert.equal(reverse.at(-1).reads, 0)
    assert.equal(reverse.at(-1).result, false)

    assert.equal(run(graph, 'D', 'C', 'matrix').at(-1).result, false)
    assert.equal(run(graph, 'C', 'D', 'matrix').at(-1).result, true)
  })

  test('mọi cặp đỉnh, cả hai chế độ và hai cách biểu diễn: bất biến bước đúng, kết quả khớp nhau', () => {
    for (const graph of [undirectedSample(), directedSample()]) {
      const ids = listVertices(graph).map((vertex) => vertex.id)
      for (const from of ids) {
        for (const to of ids) {
          const list = hasEdgeModule.generateGraphHasEdgeSteps(graph, from, to, 'list')
          const matrix = hasEdgeModule.generateGraphHasEdgeSteps(graph, from, to, 'matrix')
          assertGraphStepInvariants(list)
          assertGraphStepInvariants(matrix)
          assert.equal(list.at(-1).result, matrix.at(-1).result)
          assert.equal(list.at(-1).result, graph.adjacency[from].includes(to))
        }
      }
    }
  })

  test('mọi trường hợp false: bước kết luận không tăng reads (danh sách); ma trận chỉ đọc đúng một ô, không có bước kết luận riêng', () => {
    let falseCases = 0

    for (const graph of [undirectedSample(), directedSample()]) {
      const ids = listVertices(graph).map((vertex) => vertex.id)
      for (const from of ids) {
        for (const to of ids) {
          const list = hasEdgeModule.generateGraphHasEdgeSteps(graph, from, to, 'list')
          const matrix = hasEdgeModule.generateGraphHasEdgeSteps(graph, from, to, 'matrix')
          if (list.at(-1).result !== false) continue
          falseCases++

          const conclusion = list.at(-1)
          assert.equal(conclusion.pseudocodeLine, 3)
          assert.equal(conclusion.reads, list.at(-2).reads, 'bước kết luận "return false" tăng reads')
          assert.equal(conclusion.reads, graph.adjacency[from].length)

          assert.equal(matrix.length, 2)
          assert.equal(matrix.at(-1).pseudocodeLine, 1)
          assert.equal(matrix.at(-1).reads, 1)
        }
      }
    }

    // Vô hướng: 49 cặp − 10 cặp có cạnh = 39; có hướng: 49 − 6 = 43.
    assert.equal(falseCases, 39 + 43)
  })

  test('trường đầu vào chốt trong mọi bước; bước chỉ lưu dữ liệu', () => {
    const graph = undirectedSample()
    const steps = run(graph, 'A', 'C', 'list')

    for (const step of steps) {
      assert.equal(step.operation, 'has-edge')
      assert.equal(step.representation, 'list')
      assert.equal(step.sourceId, idOf(graph, 'A'))
      assert.equal(step.targetId, idOf(graph, 'C'))
      assert.deepEqual(step.outputIds, [])
      assert.equal(typeof step.message, 'string')
    }
  })

  test('không sửa đồ thị đầu vào; mỗi bước giữ snapshot riêng', () => {
    const graph = deepFreeze(undirectedSample())
    const steps = hasEdgeModule.generateGraphHasEdgeSteps(graph, 'v1', 'v4', 'list')

    steps[1].graph.adjacency.v1.push('x')
    assert.deepEqual(steps[2].graph.adjacency.v1, ['v2', 'v3'])
    assert.deepEqual(graph.adjacency.v1, ['v2', 'v3'])
  })

  test('đỉnh không tồn tại hoặc cách biểu diễn lạ bị từ chối', () => {
    const graph = undirectedSample()
    assert.throws(() => hasEdgeModule.generateGraphHasEdgeSteps(graph, 'v99', 'v1', 'list'), RangeError)
    assert.throws(() => hasEdgeModule.generateGraphHasEdgeSteps(graph, 'v1', 'v99', 'matrix'), RangeError)
    assert.throws(() => hasEdgeModule.generateGraphHasEdgeSteps(graph, 'v1', 'v2', 'grid'), RangeError)
  })
}

// Graph neighbors.
{
  // Preset Mẫu (theo slot): A–B, A–C, B–C, C–D, E–F; G cô lập. Có hướng thêm C→A.
  const SAMPLE_PAIRS = [[0, 1], [0, 2], [1, 2], [2, 3], [4, 5]]
  const undirectedSample = () => buildGraph(false, 7, SAMPLE_PAIRS)
  const directedSample = () => buildGraph(true, 7, [...SAMPLE_PAIRS, [2, 0]])
  const completeK6 = (directed) => {
    const pairs = []
    for (let u = 0; u < 6; u++) {
      for (let v = u + 1; v < 6; v++) pairs.push([u, v])
    }
    return buildGraph(directed, 6, pairs)
  }
  const idOf = (graph, label) => listVertices(graph).find((vertex) => vertex.label === label).id
  const labelsOf = (graph, ids) => ids.map((id) => graph.vertices[id].label)

  const run = (graph, label, representation) => (
    neighborsModule.generateGraphNeighborsSteps(graph, idOf(graph, label), representation)
  )
  const listLines = () => neighborsModule.listNeighborsPseudocode
  const matrixLines = () => neighborsModule.matrixNeighborsPseudocode

  test('mã giả Đỉnh kề: danh sách kề 4 dòng, ma trận kề 5 dòng', () => {
    assert.deepEqual(listLines(), [
      'deg ← 0',
      'for each w in Adj[u]:',
      '  ghi nhận w; deg ← deg + 1',
      'return deg',
    ])
    assert.deepEqual(matrixLines(), [
      'deg ← 0',
      'for each w in V:',
      '  if M[u][w] = 1:',
      '    ghi nhận w; deg ← deg + 1',
      'return deg',
    ])
  })

  test('vô hướng, danh sách: C → 6 bước, reads 3, đỉnh kề A, B, D, bậc 3', () => {
    const graph = undirectedSample()
    const steps = run(graph, 'C', 'list')

    assertGraphStepInvariants(steps)
    assert.equal(steps.length, 6)
    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 1, 3, 3, 3, 4])
    assert.deepEqual(steps.map((step) => step.reads), [0, 0, 1, 2, 3, 3])
    assert.deepEqual(labelsOf(graph, steps.at(-1).outputIds), ['A', 'B', 'D'])
    assert.deepEqual(steps[3].currentEdge, { from: idOf(graph, 'C'), to: idOf(graph, 'B') })
    assert.equal(lineText(listLines(), steps[2]), '  ghi nhận w; deg ← deg + 1')
    assert.equal(lineText(listLines(), steps.at(-1)), 'return deg')
    assert.equal(steps.at(-1).result, 3)
    assert.equal(steps.at(-2).result, null)
  })

  test('vô hướng, ma trận: C → 13 bước (bước 0, deg ← 0, 7 ô, 3 ô bằng 1, return), reads 7', () => {
    const graph = undirectedSample()
    const steps = run(graph, 'C', 'matrix')

    assertGraphStepInvariants(steps)
    assert.equal(steps.length, 1 + 1 + 7 + 3 + 1)
    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 1, 3, 4, 3, 4, 3, 3, 4, 3, 3, 3, 5])
    assert.equal(steps.at(-1).reads, 7)
    assert.equal(steps.filter((step) => step.pseudocodeLine === 3).length, 7)
    assert.equal(steps.filter((step) => step.pseudocodeLine === 4).length, 3)
    assert.deepEqual(labelsOf(graph, steps.at(-1).outputIds), ['A', 'B', 'D'])
    assert.equal(steps.at(-1).result, 3)

    // Mỗi bước dòng 3 đọc một ô của hàng C, theo thứ tự cột A..G.
    const readColumns = steps.filter((step) => step.pseudocodeLine === 3).map((step) => step.matrixCell.colId)
    assert.deepEqual(labelsOf(graph, readColumns), ['A', 'B', 'C', 'D', 'E', 'F', 'G'])
    steps.filter((step) => step.matrixCell).forEach((step) => assert.equal(step.matrixCell.rowId, idOf(graph, 'C')))
    assert.equal(lineText(matrixLines(), steps[3]), '    ghi nhận w; deg ← deg + 1')
  })

  test('ma trận: đường chéo luôn 0 ở đồ thị đơn; đọc M[u][u] không ghi nhận u', () => {
    for (const graph of [undirectedSample(), directedSample(), completeK6(false), completeK6(true)]) {
      const { cells } = toAdjacencyMatrix(graph)
      cells.forEach((row, index) => assert.equal(row[index], 0))

      for (const vertex of listVertices(graph)) {
        const steps = neighborsModule.generateGraphNeighborsSteps(graph, vertex.id, 'matrix')
        const diagonal = steps.findIndex((step) => step.matrixCell?.colId === vertex.id)

        assert.equal(steps[diagonal].currentEdge, null)
        assert.notEqual(steps[diagonal + 1].pseudocodeLine, 4)
        assert.ok(!steps.at(-1).outputIds.includes(vertex.id))
      }
    }
  })

  test('có hướng: Đỉnh kề của C chỉ liệt kê đỉnh kề ra Adj[C] = [A, D], bậc ra 2; bậc vào 2 qua inDegree', () => {
    const graph = directedSample()
    const list = run(graph, 'C', 'list')
    const matrix = run(graph, 'C', 'matrix')

    for (const steps of [list, matrix]) {
      assertGraphStepInvariants(steps)
      assert.deepEqual(labelsOf(graph, steps.at(-1).outputIds), ['A', 'D'])
      assert.equal(steps.at(-1).result, 2)
    }
    assert.equal(list.length, 5)
    assert.equal(list.at(-1).reads, 2)
    assert.equal(matrix.length, 1 + 1 + 7 + 2 + 1)
    assert.equal(matrix.at(-1).reads, 7)
    // A → C và B → C: không xuất hiện trong Đỉnh kề của C.
    assert.equal(inDegree(graph, idOf(graph, 'C')), 2)
  })

  test('đỉnh cô lập G: danh sách 3 bước, reads 0; ma trận vẫn đọc cả hàng (reads 7), bậc 0', () => {
    const list = run(undirectedSample(), 'G', 'list')
    const matrix = run(undirectedSample(), 'G', 'matrix')

    assertGraphStepInvariants(list)
    assert.equal(list.length, 3)
    assert.equal(list.at(-1).reads, 0)
    assert.equal(list.at(-1).result, 0)

    assertGraphStepInvariants(matrix)
    assert.equal(matrix.length, 1 + 1 + 7 + 0 + 1)
    assert.equal(matrix.at(-1).reads, 7)
    assert.equal(matrix.at(-1).result, 0)
  })

  test('mọi đỉnh, cả hai chế độ và hai cách biểu diễn: bất biến đúng, hai cách cho cùng kết quả; bước return không tăng reads', () => {
    for (const graph of [undirectedSample(), directedSample(), completeK6(false), completeK6(true)]) {
      const vertexCount = listVertices(graph).length

      for (const vertex of listVertices(graph)) {
        const list = neighborsModule.generateGraphNeighborsSteps(graph, vertex.id, 'list')
        const matrix = neighborsModule.generateGraphNeighborsSteps(graph, vertex.id, 'matrix')
        const degree = graph.adjacency[vertex.id].length

        assertGraphStepInvariants(list)
        assertGraphStepInvariants(matrix)
        assert.deepEqual(list.at(-1).outputIds, graph.adjacency[vertex.id])
        assert.deepEqual(matrix.at(-1).outputIds, graph.adjacency[vertex.id])
        assert.equal(list.at(-1).reads, degree)
        assert.equal(matrix.at(-1).reads, vertexCount)
        for (const steps of [list, matrix]) {
          assert.equal(steps.at(-1).reads, steps.at(-2).reads, 'bước return deg tăng reads')
          assert.equal(steps.at(-1).result, degree)
        }
      }
    }
  })

  test('trường đầu vào chốt: operation neighbors, targetId null', () => {
    const steps = run(undirectedSample(), 'A', 'list')

    for (const step of steps) {
      assert.equal(step.operation, 'neighbors')
      assert.equal(step.representation, 'list')
      assert.equal(step.targetId, null)
    }
  })

  test('không sửa đồ thị đầu vào; mỗi bước giữ snapshot riêng; outputIds của bước cũ không bị đổi', () => {
    const graph = deepFreeze(undirectedSample())
    const steps = neighborsModule.generateGraphNeighborsSteps(graph, 'v3', 'list')

    steps[1].graph.adjacency.v3.push('x')
    assert.deepEqual(steps[2].graph.adjacency.v3, ['v1', 'v2', 'v4'])
    assert.deepEqual(steps[2].outputIds, ['v1'])
    assert.deepEqual(steps.at(-1).outputIds, ['v1', 'v2', 'v4'])
  })

  test('đỉnh không tồn tại hoặc cách biểu diễn lạ bị từ chối', () => {
    const graph = undirectedSample()
    assert.throws(() => neighborsModule.generateGraphNeighborsSteps(graph, 'v99', 'list'), RangeError)
    assert.throws(() => neighborsModule.generateGraphNeighborsSteps(graph, 'v1', 'grid'), RangeError)
  })
}

// Graph step limit.
{
  // Giới hạn số bước = công thức số bước với R = V (mọi đỉnh tới được), D = tổng độ dài danh sách kề
  // (E có hướng, 2E vô hướng): BFS danh sách 2V + D + 2, ma trận 2V + V² + 2; DFS danh sách 3V + D, ma trận 3V + V².
  const SAMPLE_PAIRS = [[0, 1], [0, 2], [1, 2], [2, 3], [4, 5]]
  const COMPLETE_PAIRS = []
  for (let u = 0; u < 6; u++) {
    for (let v = u + 1; v < 6; v++) COMPLETE_PAIRS.push([u, v])
  }
  const graphs = {
    'Mẫu vô hướng (V 7, E 5)': () => buildGraph(false, 7, SAMPLE_PAIRS),
    'Mẫu có hướng (V 7, E 6)': () => buildGraph(true, 7, [...SAMPLE_PAIRS, [2, 0]]),
    'K6 vô hướng (V 6, E 15)': () => buildGraph(false, 6, COMPLETE_PAIRS),
    'Đường có hướng 5 đỉnh (V 5, E 4)': () => buildGraph(true, 5, [[0, 1], [1, 2], [2, 3], [3, 4]]),
    'Một đỉnh (V 1, E 0)': () => buildGraph(false, 1, []),
  }

  test('giới hạn số bước BFS/DFS theo số dò tay: Mẫu vô hướng, Mẫu có hướng, K6, một đỉnh', () => {
    const limits = (graph) => [
      bfsModule.bfsStepLimit(graph, 'list'), bfsModule.bfsStepLimit(graph, 'matrix'),
      dfsModule.dfsStepLimit(graph, 'list'), dfsModule.dfsStepLimit(graph, 'matrix'),
    ]
    // Mẫu vô hướng: V 7, D 10 → BFS 14 + 10 + 2 = 26, 14 + 49 + 2 = 65; DFS 21 + 10 = 31, 21 + 49 = 70.
    assert.deepEqual(limits(graphs['Mẫu vô hướng (V 7, E 5)']()), [26, 65, 31, 70])
    // Mẫu có hướng: V 7, D 6 → BFS 22, 65; DFS 27, 70.
    assert.deepEqual(limits(graphs['Mẫu có hướng (V 7, E 6)']()), [22, 65, 27, 70])
    // K6: V 6, D 30 → BFS 12 + 30 + 2 = 44, 12 + 36 + 2 = 50; DFS 18 + 30 = 48, 18 + 36 = 54.
    assert.deepEqual(limits(graphs['K6 vô hướng (V 6, E 15)']()), [44, 50, 48, 54])
    // Một đỉnh: BFS 2 + 0 + 2 = 4, 2 + 1 + 2 = 5; DFS 3, 4.
    assert.deepEqual(limits(graphs['Một đỉnh (V 1, E 0)']()), [4, 5, 3, 4])
  })

  for (const [name, build] of Object.entries(graphs)) {
    test(`${name}: mọi nguồn × 2 biểu diễn, số bước ≤ giới hạn; tới được mọi đỉnh thì đúng bằng giới hạn`, () => {
      const graph = build()
      const vertexCount = listVertices(graph).length
      for (const { id } of listVertices(graph)) {
        for (const representation of ['list', 'matrix']) {
          const cases = [
            ['BFS', bfsModule.generateGraphBfsSteps(graph, id, representation), bfsModule.bfsStepLimit(graph, representation)],
            ['DFS', dfsModule.generateGraphDfsSteps(graph, id, representation), dfsModule.dfsStepLimit(graph, representation)],
          ]
          for (const [operation, steps, limit] of cases) {
            const where = `${operation} ${representation} từ ${graph.vertices[id].label}`
            assert.ok(steps.length <= limit, `${where}: ${steps.length} bước vượt giới hạn ${limit}`)
            if (steps.at(-1).result.reachable === vertexCount) {
              assert.equal(steps.length, limit, `${where}: tới được cả ${vertexCount} đỉnh nên phải đúng bằng giới hạn`)
            }
          }
        }
      }
    })
  }
}
