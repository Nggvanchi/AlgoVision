import { addEdge, addVertex, buildGraph, hasVertex, removeEdge, removeVertex } from './graph.js'

export const maxWeightedVertices = 8
export const maxWeight = 999

export function weightedEdgeId(graph, from, to) {
  if (!graph.directed && graph.vertices[from].slot > graph.vertices[to].slot) return to + ':' + from
  return from + ':' + to
}

function requireWeight(weight) {
  if (!Number.isInteger(weight) || Math.abs(weight) > maxWeight) {
    throw new RangeError('Trọng số phải là số nguyên từ −999 đến 999.')
  }
}

function freezeGraph(graph, edges) {
  for (const vertex of Object.values(graph.vertices)) Object.freeze(vertex)
  for (const list of Object.values(graph.adjacency)) Object.freeze(list)
  Object.freeze(graph.vertices)
  Object.freeze(graph.adjacency)
  return Object.freeze({ ...graph, edges: Object.freeze(edges) })
}

export function buildWeightedGraph(directed, count, triples) {
  if (!Number.isInteger(count) || count < 0 || count > maxWeightedVertices) {
    throw new RangeError('Đồ thị hỗ trợ từ 0 đến 8 đỉnh.')
  }
  const topology = buildGraph(directed, count, triples.map(([from, to]) => [from, to]))
  const edges = {}
  for (const [start, end, weight] of triples) {
    requireWeight(weight)
    if (start === end) throw new RangeError('Không nối đỉnh với chính nó.')
    const id = weightedEdgeId(topology, 'v' + (start + 1), 'v' + (end + 1))
    if (Object.hasOwn(edges, id)) throw new RangeError('Cạnh đã tồn tại.')
    const [from, to] = id.split(':')
    edges[id] = Object.freeze({ id, from, to, weight })
  }
  return freezeGraph(topology, edges)
}

export function editWeightedGraph(graph, operation, from, to, weight) {
  const edges = { ...graph.edges }
  if (operation === 'add-vertex') {
    if (Object.keys(graph.vertices).length >= maxWeightedVertices) throw new RangeError('Đồ thị đã có tối đa 8 đỉnh.')
    return freezeGraph(addVertex(graph).graph, edges)
  }
  if (!hasVertex(graph, from)) throw new RangeError('Hãy chọn đỉnh đầu hợp lệ.')
  if (operation === 'remove-vertex') {
    for (const edge of Object.values(edges)) {
      if (edge.from === from || edge.to === from) delete edges[edge.id]
    }
    return freezeGraph(removeVertex(graph, from).graph, edges)
  }
  if (!['add-edge', 'remove-edge', 'weight'].includes(operation)) throw new RangeError('Thao tác đồ thị không hợp lệ.')
  if (!hasVertex(graph, to)) throw new RangeError('Hãy chọn đỉnh cuối hợp lệ.')
  if (from === to) throw new RangeError('Không nối đỉnh với chính nó.')
  const id = weightedEdgeId(graph, from, to)
  const exists = Object.hasOwn(edges, id)
  if (operation === 'remove-edge') {
    if (!exists) throw new RangeError('Cạnh chưa tồn tại.')
    delete edges[id]
    return freezeGraph(removeEdge(graph, from, to).graph, edges)
  }
  requireWeight(weight)
  if (operation === 'weight') {
    if (!exists) throw new RangeError('Cạnh chưa tồn tại.')
    edges[id] = Object.freeze({ ...edges[id], weight })
    return Object.freeze({ ...graph, edges: Object.freeze(edges) })
  }
  if (exists) throw new RangeError('Cạnh đã tồn tại.')
  const [start, end] = id.split(':')
  edges[id] = Object.freeze({ id, from: start, to: end, weight })
  return freezeGraph(addEdge(graph, from, to).graph, edges)
}

export function orientWeightedGraph(graph, directed) {
  if (graph.directed === directed) return graph
  const edges = {}
  const topology = { directed, vertices: graph.vertices, nextId: graph.nextId,
    adjacency: Object.fromEntries(Object.keys(graph.vertices).map(id => [id, []])) }
  function insert(from, to, weight) {
    const id = weightedEdgeId(topology, from, to)
    if (Object.hasOwn(edges, id)) {
      if (edges[id].weight !== weight) throw new RangeError('Hai cạnh ngược chiều phải có cùng trọng số để gộp.')
      return
    }
    const [start, end] = id.split(':')
    edges[id] = Object.freeze({ id, from: start, to: end, weight })
    topology.adjacency[from].push(to)
    if (!directed) topology.adjacency[to].push(from)
  }
  for (const { from, to, weight } of Object.values(graph.edges)) {
    insert(from, to, weight)
    if (directed) insert(to, from, weight)
  }
  for (const list of Object.values(topology.adjacency)) list.sort((a, b) => graph.vertices[a].slot - graph.vertices[b].slot)
  return freezeGraph(topology, edges)
}
