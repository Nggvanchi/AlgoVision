import { hasVertex, listVertices } from '../structures/graph.js'
import { weightedEdgeId } from '../structures/weightedGraph.js'
import { siftUp, siftDown } from '../structures/binaryHeap.js'
import { assertWithinStepLimit } from './stepLimit.js'

export const weightedCode = Object.freeze({
  dijkstra: Object.freeze([
    'dist = fill(∞); dist[source] = 0; heap.push((0, source))',
    'while heap: (d, u) = popMin(heap); if d != dist[u]: continue',
    '    settled.add(u)',
    '    for (u, v, w) in neighbors(u): candidate = d + w',
    '        if candidate < dist[v]: dist[v] = candidate; prev[v] = u; heap.push((candidate, v))',
    'return dist, pathTo(target, prev)',
  ]),
  prim: Object.freeze([
    'forest = []; heap = minHeap()',
    'for root in V: if root not in visited: visited.add(root)',
    '    for edge in incident(u): if edge.to not in visited: heap.push(edge)',
    '    while heap: edge = popMin(heap); if edge.to in visited: continue',
    '        forest.append(edge); visited.add(edge.to)',
    'return forest',
  ]),
  kruskal: Object.freeze([
    'sets = singletons(V); edges = sortByWeight(E)',
    'for (u, v, w) in edges',
    '    a = find(u); b = find(v)',
    '    compress(u, a); compress(v, b)',
    '    if a != b: unionBySize(a, b); forest.append((u, v, w))',
    'return forest',
  ]),
})

const DIJKSTRA = { init: 1, pop: 2, settle: 3, inspect: 4, relax: 5, finish: 6 }
const PRIM = { init: 1, root: 2, inspect: 3, pop: 4, accept: 5, finish: 6 }
const KRUSKAL = { init: 1, inspect: 2, find: 3, compress: 4, union: 5, finish: 6 }

// Phases map to the numbered code above. Dijkstra emits at most up to two
// snapshots per heap entry and two per scanned arc. Prim emits one per root,
// one per incidence and at most two per popped edge. Kruskal emits four per
// edge plus up to two log2(V)-deep compression walks from union by size.
export function weightedStepLimit(kind, graph) {
  const v = Object.keys(graph.vertices).length
  const e = Object.keys(graph.edges).length
  if (kind === 'dijkstra') return 4 + 4 * e * (graph.directed ? 1 : 2)
  if (kind === 'prim') return 2 + v + 4 * e
  if (kind === 'kruskal') return 2 + (4 + 2 * Math.floor(Math.log2(Math.max(1, v)))) * e
  throw new RangeError('Thuật toán đồ thị có trọng số không hợp lệ.')
}

function createTrace(kind, graph, source, target, counters) {
  const steps = []
  const limit = weightedStepLimit(kind, graph)
  const check = () => assertWithinStepLimit(steps, limit - 1, kind)
  function emit(pseudocodeLine, phase, message, state, finished = false) {
    check()
    steps.push(Object.freeze({ kind, weightedGraph: graph, source, target, pseudocodeLine,
      phase, message, finished, counters: Object.freeze({ ...counters }), ...state }))
  }
  return { check, emit, steps }
}

function minQueue(compare, counters) {
  const items = []
  const compared = () => { counters.heapComparisons++ }
  return {
    items,
    push(entry) {
      counters.pushes++
      items.push(Object.freeze(entry))
      siftUp(items, items.length - 1, compare, compared)
    },
    pop() {
      counters.pops++
      const root = items[0], tail = items.pop()
      if (items.length) {
        items[0] = tail
        siftDown(items, 0, compare, compared)
      }
      return root
    },
  }
}

const copy = entries => Object.freeze({ ...entries })
const array = entries => Object.freeze([...entries])
const labels = (graph, id) => graph.vertices[id].label

function dijkstra(graph, ids, source, target) {
  const counters = { edgeScans: 0, relaxations: 0, updates: 0, pushes: 0, pops: 0, heapComparisons: 0, stale: 0 }
  const { steps, emit, check } = createTrace('dijkstra', graph, source, target, counters)
  const order = (a, b) => graph.vertices[a].slot - graph.vertices[b].slot
  const queue = minQueue((a, b) => a.distance - b.distance || order(a.vertex, b.vertex), counters)
  const distance = Object.fromEntries(ids.map(id => [id, Infinity]))
  const predecessor = Object.fromEntries(ids.map(id => [id, null]))
  const settled = new Set()
  function record(line, phase, message, state = {}) {
    emit(line, phase, message, { distance: copy(distance), predecessor: copy(predecessor),
      settled: array(settled), frontier: array(queue.items), ...state }, line === DIJKSTRA.finish)
  }
  if (source) {
    distance[source] = 0
    queue.push({ vertex: source, distance: 0 })
  }
  record(DIJKSTRA.init, 'init', 'Khởi tạo khoảng cách; đưa đỉnh nguồn có khoảng cách 0 vào hàng đợi nếu có.')
  while (queue.items.length) {
    check()
    const { vertex, distance: queued } = queue.pop()
    if (queued !== distance[vertex]) {
      counters.stale++
      record(DIJKSTRA.pop, 'stale', 'Bỏ mục hàng đợi lỗi thời vì đã có khoảng cách tốt hơn.', { vertex })
      continue
    }
    record(DIJKSTRA.pop, 'pop', `Lấy mục nhỏ nhất: ${labels(graph, vertex)} (${queued}).`, { vertex })
    settled.add(vertex)
    record(DIJKSTRA.settle, 'settle', `Chốt đỉnh ${labels(graph, vertex)} với khoảng cách ${queued}.`, { vertex })
    for (const other of graph.adjacency[vertex]) {
      const edge = graph.edges[weightedEdgeId(graph, vertex, other)]
      const next = queued + edge.weight
      counters.edgeScans++
      counters.relaxations++
      record(DIJKSTRA.inspect, 'inspect', `Xét ${labels(graph, vertex)} → ${labels(graph, other)}: ${queued} + ${edge.weight} = ${next}.`, { vertex, edge: edge.id })
      if (next < distance[other]) {
        distance[other] = next
        predecessor[other] = vertex
        queue.push({ vertex: other, distance: next })
        counters.updates++
        record(DIJKSTRA.relax, 'relax', `Cập nhật ${labels(graph, other)} thành ${next}, lưu đỉnh trước và đưa vào hàng đợi.`, { vertex: other, edge: edge.id })
      }
    }
  }
  const unreachable = ids.filter(id => !Number.isFinite(distance[id]))
  const path = [], selectedEdges = []
  if (target && Number.isFinite(distance[target])) {
    for (let id = target; id !== null; id = predecessor[id]) {
      path.push(id)
      if (predecessor[id]) selectedEdges.push(weightedEdgeId(graph, predecessor[id], id))
    }
    path.reverse()
    selectedEdges.reverse()
  }
  const result = !ids.length ? 'empty' : !target ? 'distances' : path.length ? 'reachable' : 'unreachable'
  const message = {
    empty: 'Đồ thị rỗng, không có đỉnh nguồn.',
    distances: `Đã tính khoảng cách. Có ${unreachable.length} đỉnh không thể tới.`,
    reachable: `Đường đi ngắn nhất: ${path.map(id => labels(graph, id)).join(' → ')} (tổng trọng số ${distance[target]}).`,
    unreachable: 'Không có đường đi từ nguồn tới đích đã chọn.',
  }
  record(DIJKSTRA.finish, 'finish', message[result], { unreachable: array(unreachable), path: array(path), selectedEdges: array(selectedEdges), result })
  return array(steps)
}

function forestTrace(kind, graph, source, ids, counters) {
  const { emit, check, steps } = createTrace(kind, graph, source, null, counters)
  const selectedEdges = [], rejectedEdges = []
  let total = 0
  function add(edge) {
    selectedEdges.push(edge.id)
    total += edge.weight
    counters.accepted++
  }
  function reject(edge) {
    rejectedEdges.push(edge.id)
    counters.rejected++
  }
  function record(line, phase, message, state = {}) {
    const components = ids.length - selectedEdges.length
    const finished = line === weightedCode[kind].length
    emit(line, phase, message, { selectedEdges: array(selectedEdges), rejectedEdges: array(rejectedEdges),
      total, components, ...state }, finished)
  }
  function finish(state) {
    const result = !ids.length ? 'empty' : selectedEdges.length + 1 === ids.length ? 'mst' : 'forest'
    const description = result === 'mst' ? 'Cây khung nhỏ nhất' : 'Rừng khung nhỏ nhất'
    record(weightedCode[kind].length, 'finish', result === 'empty' ? 'Đồ thị rỗng, không có cây khung.'
      : `${description}: ${ids.length - selectedEdges.length} thành phần, tổng trọng số ${total}.`, { ...state, result })
    return array(steps)
  }
  return { add, reject, record, finish, check }
}

function byEdge(graph) {
  const slot = id => graph.vertices[id].slot
  return (a, b) => a.weight - b.weight || slot(a.from) - slot(b.from) || slot(a.to) - slot(b.to)
}

function prim(graph, ids, source) {
  const counters = { edgeScans: 0, pushes: 0, pops: 0, heapComparisons: 0, accepted: 0, rejected: 0 }
  const trace = forestTrace('prim', graph, source, ids, counters)
  const queue = minQueue(byEdge(graph), counters), settled = new Set()
  const state = () => ({ settled: array(settled), frontier: array(queue.items) })
  function explore(vertex) {
    for (const other of graph.adjacency[vertex]) {
      const edge = graph.edges[weightedEdgeId(graph, vertex, other)]
      counters.edgeScans++
      const candidate = !settled.has(other)
      if (candidate) queue.push(edge)
      trace.record(PRIM.inspect, 'inspect', candidate ? 'Đưa cạnh ứng viên vào hàng đợi ưu tiên.' : 'Đỉnh kề đã ở trong cây, không đưa cạnh vào hàng đợi.',
        { ...state(), vertex, edge: edge.id })
    }
  }
  trace.record(PRIM.init, 'init', 'Khởi tạo rừng và hàng đợi cạnh rỗng.', state())
  for (const root of [source, ...ids.filter(id => id !== source)]) {
    if (!root || settled.has(root)) continue
    settled.add(root)
    trace.record(PRIM.root, 'root', `Bắt đầu thành phần tại đỉnh ${labels(graph, root)}.`, { ...state(), vertex: root })
    explore(root)
    while (queue.items.length) {
      trace.check()
      const edge = queue.pop()
      const next = settled.has(edge.from) ? edge.to : edge.from
      if (settled.has(next)) {
        trace.reject(edge)
        trace.record(PRIM.pop, 'reject', 'Bỏ cạnh vì cả hai đầu đã được thăm.', { ...state(), edge: edge.id })
        continue
      }
      trace.record(PRIM.pop, 'candidate', `Lấy cạnh ứng viên nhẹ nhất (${edge.weight}).`, { ...state(), edge: edge.id })
      trace.add(edge)
      settled.add(next)
      trace.record(PRIM.accept, 'accept', `Nhận cạnh và thêm đỉnh ${labels(graph, next)} vào cây.`, { ...state(), vertex: next, edge: edge.id })
      explore(next)
    }
  }
  return trace.finish(state())
}

function kruskal(graph, ids) {
  const counters = { edgeScans: 0, sortComparisons: 0, finds: 0, parentLinks: 0, compressions: 0, unions: 0, accepted: 0, rejected: 0 }
  const trace = forestTrace('kruskal', graph, null, ids, counters)
  const parents = Object.fromEntries(ids.map(id => [id, id]))
  const sizes = Object.fromEntries(ids.map(id => [id, 1]))
  const comparator = byEdge(graph)
  const sorted = Object.values(graph.edges).sort((a, b) => { counters.sortComparisons++; return comparator(a, b) })
  const state = () => ({ parents: copy(parents), sizes: copy(sizes), order: sortedIds })
  const sortedIds = array(sorted.map(edge => edge.id))
  function find(vertex, edge) {
    counters.finds++
    let root = vertex
    const traversed = []
    for (; parents[root] !== root; root = parents[root]) {
      traversed.push(root)
      counters.parentLinks++
    }
    trace.record(KRUSKAL.find, 'find', `Find(${labels(graph, vertex)}) = ${labels(graph, root)}.`,
      { ...state(), edge, vertex, traversed: array(traversed), root })
    for (const id of traversed) {
      if (parents[id] === root) continue
      parents[id] = root
      counters.compressions++
      trace.record(KRUSKAL.compress, 'compress', `Nén đường đi: cha của ${labels(graph, id)} trỏ trực tiếp về ${labels(graph, root)}.`,
        { ...state(), edge, vertex: id, root })
    }
    return root
  }
  trace.record(KRUSKAL.init, 'init', 'Tạo một tập cho mỗi đỉnh và xếp cạnh theo trọng số tăng dần.', state())
  for (const edge of sorted) {
    counters.edgeScans++
    trace.record(KRUSKAL.inspect, 'inspect', `Xét cạnh tiếp theo có trọng số ${edge.weight}.`, { ...state(), edge: edge.id })
    let a = find(edge.from, edge.id), b = find(edge.to, edge.id)
    if (a === b) {
      trace.reject(edge)
      trace.record(KRUSKAL.union, 'reject', 'Bỏ cạnh vì hai đầu cùng tập, thêm vào sẽ tạo chu trình.', { ...state(), edge: edge.id })
      continue
    }
    if (sizes[a] < sizes[b] || (sizes[a] === sizes[b] && graph.vertices[a].slot > graph.vertices[b].slot)) [a, b] = [b, a]
    parents[b] = a
    sizes[a] += sizes[b]
    delete sizes[b]
    counters.unions++
    trace.add(edge)
    trace.record(KRUSKAL.union, 'union', `Gộp tập ${labels(graph, b)} vào tập ${labels(graph, a)} theo kích thước.`,
      { ...state(), edge: edge.id, vertex: b, root: a })
  }
  return trace.finish(state())
}

export function generateWeightedSteps(kind, graph, source, target = null) {
  if (!Object.hasOwn(weightedCode, kind)) throw new RangeError('Thuật toán đồ thị có trọng số không hợp lệ.')
  if (kind !== 'dijkstra' && graph.directed) throw new RangeError('Cây khung yêu cầu đồ thị vô hướng.')
  const ids = listVertices(graph).map(vertex => vertex.id)
  if (kind === 'kruskal') return kruskal(graph, ids)
  if (source != null && !hasVertex(graph, source)) throw new RangeError('Đỉnh nguồn không có trong đồ thị.')
  const start = source ?? ids[0] ?? null
  if (kind === 'prim') return prim(graph, ids, start)
  if (target != null && !hasVertex(graph, target)) throw new RangeError('Đỉnh đích không có trong đồ thị.')
  if (Object.values(graph.edges).some(edge => edge.weight < 0)) throw new RangeError('Dijkstra chỉ chấp nhận trọng số không âm.')
  return dijkstra(graph, ids, start, target)
}
