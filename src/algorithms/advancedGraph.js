import { hasVertex, listVertices } from '../structures/graph.js'
import { weightedEdgeId } from '../structures/weightedGraph.js'
import { assertWithinStepLimit } from './stepLimit.js'

const TOPO = { init: 1, take: 2, release: 3, finish: 4 }
const BELLMAN = { init: 1, pass: 2, relax: 3, stop: 4, cycle: 5, finish: 6 }
const FLOYD = { init: 1, intermediate: 2, compare: 3, cycle: 4, finish: 5 }
export const advancedGraphCode = Object.freeze({
  'topological-sort': Object.freeze([
    'Count incoming edges; enqueue vertices with in-degree zero',
    'Dequeue a vertex and append it to the output order',
    'Decrement its neighbors’ in-degree; enqueue newly released vertices',
    'If vertices remain after the queue empties, report a cycle',
  ]),
  'bellman-ford': Object.freeze([
    'Set source distance to 0 and all other distances to infinity',
    'Start a pass over the edges; repeat at most |V| − 1 times',
    'Relax reachable edges and record predecessors on improvement',
    'Stop early if the pass made no improvements',
    'Find relaxable edges and mark every vertex reachable from their targets',
    'Report distances and reconstruct a finite target path',
  ]),
  'floyd-warshall': Object.freeze([
    'Initialize distances and next hops using direct edges and the zero diagonal',
    'Choose the next allowed intermediate vertex k',
    'For each (i, j), test d[i,k] + d[k,j]; update d[i,j] and next[i,j] if smaller',
    'Find negative diagonal entries; mark pairs that can pass through those vertices',
    'Return distances and reconstruct a finite path by following next hops',
  ]),
})
const snapshot = entries => Object.freeze({ ...entries })
const matrix = (size, create) => Object.freeze(Array.from({ length: size }, (_, i) =>
  Object.freeze(Array.from({ length: size }, (_, j) => create(i, j)))))
const replaceCell = (table, row, col, value) =>
  Object.freeze(table.with(row, Object.freeze(table[row].with(col, value))))

// Bounds include start/finish, one step per visited vertex or edge, one per
// pass or intermediate, and the additional cycle/early-stop steps.
export function advancedGraphStepLimit(kind, graph) {
  const v = Object.keys(graph.vertices).length, e = Object.keys(graph.edges).length
  if (kind === 'topological-sort') return 2 + v + e
  if (kind === 'bellman-ford') return 4 + Math.max(0, v - 1) * (1 + e * (graph.directed ? 1 : 2))
  if (kind === 'floyd-warshall') return 3 + v + v ** 3
  throw new RangeError('Thuật toán đồ thị không hợp lệ.')
}

function topological(graph, ids, emit, counters) {
  const degree = Object.fromEntries(ids.map(id => [id, 0]))
  for (const { to } of Object.values(graph.edges)) degree[to]++
  const queue = ids.filter(id => degree[id] === 0), order = []
  let head = 0
  const record = (line, message, data = {}) => emit(line, message, {
    degree: snapshot(degree), queue: Object.freeze(queue.slice(head)), order: Object.freeze([...order]), ...data,
  })
  record(TOPO.init, 'Đếm số cạnh vào của từng đỉnh. Đưa các đỉnh bậc vào 0 vào hàng đợi theo thứ tự đỉnh.')
  for (; head < queue.length;) {
    const vertex = queue[head++]
    order.push(vertex)
    counters.processed++
    record(TOPO.take, `Lấy ${graph.vertices[vertex].label} từ hàng đợi và thêm vào kết quả.`, { vertex })
    for (const to of graph.adjacency[vertex]) {
      counters.edgeScans++
      const remaining = --degree[to]
      if (remaining === 0) queue.push(to)
      record(TOPO.release, `Giảm bậc vào của ${graph.vertices[to].label} xuống ${remaining}.${remaining ? '' : ' Đưa đỉnh vào hàng đợi.'}`,
        { vertex: to, edge: weightedEdgeId(graph, vertex, to) })
    }
  }
  const blocked = Object.freeze(ids.filter(id => degree[id] > 0))
  record(TOPO.finish, blocked.length
    ? 'Hàng đợi rỗng khi vẫn còn đỉnh chưa xử lý. Các đỉnh còn lại có cạnh vào từ phần đồ thị còn lại, nên phần đó chứa chu trình và không có thứ tự topo cho toàn đồ thị.'
    : ids.length ? 'Đã xử lý mọi đỉnh. Mỗi cạnh đi từ đỉnh đứng trước đến đỉnh đứng sau.' : 'Đồ thị rỗng có thứ tự topo rỗng.',
  { blocked, cycle: blocked.length > 0, finished: true })
}

const finitePath = (parts, source, target, hop, reverse = false) => {
  const path = []
  let vertex = reverse ? target : source
  const end = reverse ? source : target
  for (let count = 0; vertex !== null && count < parts; count++) {
    path.push(vertex)
    if (vertex === end) return reverse ? path.reverse() : path
    vertex = hop(vertex)
  }
  return []
}
const describe = distance => distance === -Infinity ? 'không xác định vì chu trình âm'
  : distance === Infinity ? 'không thể tới' : String(distance)

function bellman(graph, ids, source, target, emit, counters) {
  const distance = Object.fromEntries(ids.map(id => [id, id === source ? 0 : Infinity]))
  const predecessor = Object.fromEntries(ids.map(id => [id, null]))
  const arcs = ids.flatMap(from => graph.adjacency[from].map(to =>
    ({ edge: graph.edges[weightedEdgeId(graph, from, to)], from, to })))
  const name = id => graph.vertices[id].label
  let pass = 0
  const record = (line, message, data = {}) => emit(line, message, {
    pass, distance: snapshot(distance), predecessor: snapshot(predecessor), ...data,
  })
  record(BELLMAN.init, 'Đặt khoảng cách nguồn bằng 0 và các đỉnh khác bằng ∞.')
  for (pass = 1; pass < ids.length; pass++) {
    counters.passes++
    let changed = false
    record(BELLMAN.pass, `Bắt đầu vòng ${pass}.`)
    for (const { edge, from, to } of arcs) {
      counters.edgeScans++
      const previous = distance[to]
      const candidate = distance[from] + edge.weight
      if (Number.isFinite(candidate)) counters.relaxations++
      const improved = candidate < previous
      if (improved) {
        distance[to] = candidate
        predecessor[to] = from
        counters.updates++
        changed = true
      }
      const message = Number.isFinite(candidate)
        ? `Xét ${name(from)} → ${name(to)}: ${distance[from]} + (${edge.weight}) = ${candidate}.${improved ? ' Cập nhật khoảng cách và đỉnh trước.' : ' Giữ khoảng cách hiện tại.'}`
        : `Xét ${name(from)} → ${name(to)}: đầu cạnh chưa thể tới, bỏ qua nới lỏng.`
      record(BELLMAN.relax, message, { vertex: to, edge: edge.id })
    }
    if (!changed) {
      record(BELLMAN.stop, 'Không có cập nhật trong vòng này. Dừng các vòng nới lỏng.')
      break
    }
  }
  pass = counters.passes
  const affected = new Set()
  for (const { edge, from, to } of arcs) {
    counters.cycleScans++
    if (distance[from] + edge.weight < distance[to]) affected.add(to)
  }
  // Iterating a Set also visits vertices added during the traversal.
  for (const id of affected) {
    for (const to of graph.adjacency[id]) {
      counters.propagationScans++
      affected.add(to)
    }
  }
  for (const id of affected) {
    distance[id] = -Infinity
    predecessor[id] = null
  }
  const negative = Object.freeze(ids.filter(id => affected.has(id)))
  record(BELLMAN.cycle, affected.size
    ? 'Vẫn còn cạnh nới lỏng được từ nguồn. Đường đi qua chu trình âm có thể giảm trọng số không giới hạn; đánh dấu cả các đỉnh có thể tới từ chu trình.'
    : 'Không còn cạnh nới lỏng được từ nguồn. Nguồn không tới được chu trình âm nào.', { negative })
  const path = target && Number.isFinite(distance[target])
    ? finitePath(ids.length, source, target, id => predecessor[id], true) : []
  record(BELLMAN.finish, path.length
    ? `Đường đi ngắn nhất: ${path.map(name).join(' → ')} (trọng số ${distance[target]}).`
    : target ? `Khoảng cách đến ${name(target)}: ${describe(distance[target])}.` : 'Đã phân loại khoảng cách từ nguồn.',
  { negative, unreachable: Object.freeze(ids.filter(id => distance[id] === Infinity)), ...pathState(graph, path), finished: true })
}

export function pathState(graph, path) {
  return { path: Object.freeze(path),
    selectedEdges: Object.freeze(path.slice(1).map((id, i) => weightedEdgeId(graph, path[i], id))) }
}

export function floydPath(step, row, col) {
  const { matrixIds, distances, nextHops } = step
  if (!step.finished || !Number.isFinite(distances[row]?.[col])) return []
  return finitePath(matrixIds.length, row, col, index => nextHops[index][col]).map(i => matrixIds[i])
}

function floyd(graph, ids, source, target, emit, counters) {
  const size = ids.length
  const matrixIds = Object.freeze(ids)
  const direct = matrix(size, (i, j) =>
    i === j ? 0 : graph.edges[weightedEdgeId(graph, ids[i], ids[j])]?.weight ?? Infinity)
  let distances = direct
  let nextHops = matrix(size, (i, j) => Number.isFinite(direct[i][j]) ? j : null)
  const name = index => graph.vertices[ids[index]].label
  const record = (line, message, data = {}) => emit(line, message, { matrixIds, distances, nextHops, ...data })
  record(FLOYD.init, 'Đặt đường chéo bằng 0, nạp cạnh trực tiếp và dùng ∞ cho cặp chưa có đường đi.')
  for (let k = 0; k < size; k++) {
    counters.passes++
    record(FLOYD.intermediate, `Cho phép đi qua đỉnh trung gian ${name(k)}.`, { k })
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        const candidate = distances[i][k] + distances[k][j]
        counters.pairChecks++
        const improved = candidate < distances[i][j]
        if (improved) {
          distances = replaceCell(distances, i, j, candidate)
          nextHops = replaceCell(nextHops, i, j, nextHops[i][k])
          counters.updates++
        }
        record(FLOYD.compare, `Xét ${name(i)} → ${name(j)} qua ${name(k)}: ${describe(candidate)}. ${improved ? 'Cập nhật ô.' : 'Giữ nguyên ô.'}`,
          { k, i, j, improved })
      }
    }
  }
  const cycle = Object.freeze(ids.filter((id, i) => distances[i][i] < 0))
  const cycleIndices = cycle.map(id => ids.indexOf(id))
  if (cycle.length) {
    const finite = distances
    distances = matrix(size, (i, j) => {
      if (!cycleIndices.some(k => Number.isFinite(finite[i][k]) && Number.isFinite(finite[k][j]))) return finite[i][j]
      counters.affectedPairs++
      return -Infinity
    })
    nextHops = matrix(size, (i, j) => distances[i][j] === -Infinity ? null : nextHops[i][j])
  }
  record(FLOYD.cycle, cycle.length
    ? `Đường chéo âm tại ${cycle.map(id => graph.vertices[id].label).join(', ')}. Cặp đi được qua các đỉnh này có khoảng cách không xác định.`
    : 'Không có giá trị âm trên đường chéo.', { negative: cycle })
  const row = ids.indexOf(source), col = ids.indexOf(target)
  const path = floydPath({ finished: true, matrixIds, distances, nextHops }, row, col)
  record(FLOYD.finish, 'Đã tính mọi cặp. Chọn một ô để kiểm tra khoảng cách và đường đi của cặp đó.',
    { negative: cycle, ...pathState(graph, path), finished: true })
}

export function generateAdvancedGraphSteps(kind, graph, source = null, target = null) {
  const limit = advancedGraphStepLimit(kind, graph)
  const ids = listVertices(graph).map(vertex => vertex.id)
  if (kind === 'topological-sort' && !graph.directed) throw new RangeError('Topological Sort cần đồ thị có hướng.')
  if ((source !== null && !hasVertex(graph, source)) || (target !== null && !hasVertex(graph, target))) {
    throw new RangeError('Chọn đỉnh nguồn và đích hợp lệ.')
  }
  const start = kind === 'topological-sort' ? null : source ?? ids[0] ?? null
  const counters = kind === 'topological-sort' ? { processed: 0, edgeScans: 0 }
    : kind === 'bellman-ford' ? { passes: 0, edgeScans: 0, relaxations: 0, updates: 0, cycleScans: 0, propagationScans: 0 }
      : { passes: 0, pairChecks: 0, updates: 0, affectedPairs: 0 }
  const steps = []
  function emit(pseudocodeLine, message, data) {
    assertWithinStepLimit(steps, limit - 1, kind)
    steps.push(Object.freeze({ kind, weightedGraph: graph, source: start, target, pseudocodeLine,
      message, finished: false, counters: snapshot(counters), ...data }))
  }
  if (kind === 'topological-sort') topological(graph, ids, emit, counters)
  else if (kind === 'bellman-ford') bellman(graph, ids, start, target, emit, counters)
  else floyd(graph, ids, start, target, emit, counters)
  return Object.freeze(steps)
}
