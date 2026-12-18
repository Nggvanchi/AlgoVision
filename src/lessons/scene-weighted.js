import { arrow, cell, colors, line, rect, text } from './scene-linear.js'

const slots = [[82, 143], [209, 65], [225, 243], [380, 81], [379, 208], [543, 145], [534, 264], [110, 263]]
const radius = 22
export const weightedPosition = (vertex, positions) => positions.get(vertex.id) ?? slots[vertex.slot]

function matrixMarks(step, marks) {
  const { matrixIds: ids, distances, nextHops, k, i, j, matrixSelection } = step
  const name = index => step.weightedGraph.vertices[ids[index]].label
  const x = col => 62 + col * 69, y = row => 372 + row * 41
  marks.push(text(22, 317, 'Ma trận khoảng cách và đỉnh kế tiếp · Hàng: nguồn · Cột: đích', 15, undefined, 'start', 700, false))
  marks.push(text(22, 339, '∞: chưa có đường đi · −∞: ảnh hưởng chu trình âm', 13, undefined, 'start', 400, false))
  for (let index = 0; index < ids.length; index++) {
    marks.push(text(x(index) + 33, 364, name(index), 15, colors[index === j || index === matrixSelection?.[1] ? 'active' : 'read'][2]))
    marks.push(text(45, y(index) + 22, name(index), 15, colors[index === i || index === matrixSelection?.[0] ? 'active' : 'read'][2]))
  }
  for (let row = 0; row < ids.length; row++) {
    for (let col = 0; col < ids.length; col++) {
      const distance = distances[row][col], next = nextHops[row][col]
      const current = i === row && j === col
      const selected = row === matrixSelection?.[0] && col === matrixSelection?.[1]
      const state = selected || current ? 'active' : distance === -Infinity ? 'swap'
        : row === i || col === j || row === k || col === k ? 'read' : 'default'
      const label = distance === Infinity ? '∞' : distance === -Infinity ? '−∞' : String(distance)
      const attrs = { 'data-weighted-cell': `${row}:${col}`, ...(selected ? { 'data-weighted-cell-selected': '' } : {}) }
      const [box] = cell(x(col), y(row), 66, 38, label, state, attrs)
      marks.push(box, text(x(col) + 33, y(row) + 15, label, 13, colors[state][2], 'middle', 700),
        text(x(col) + 33, y(row) + 31, next === null ? '∅' : `→ ${name(next)}`, 11, colors[state][2]))
    }
  }
  return Math.max(390, y(ids.length) + 8)
}

function degreeMarks(step, marks) {
  marks.push(text(22, 321, 'Bậc vào còn lại', 15, undefined, 'start', 700, false))
  Object.entries(step.degree).forEach(([id, degree], index) => {
    const x = 22 + 73 * index
    const state = step.blocked?.includes(id) ? 'swap' : step.queue.includes(id) ? 'found'
      : id === step.vertex ? 'active' : step.order.includes(id) ? 'read' : 'default'
    marks.push(text(x + 32, 345, step.weightedGraph.vertices[id].label, 14))
    marks.push(...cell(x, 350, 64, 36, degree, state))
  })
  return 399
}

function edgeMarks(graph, edge, step, positions) {
  const [x, y] = weightedPosition(graph.vertices[edge.from], positions)
  const [tx, ty] = weightedPosition(graph.vertices[edge.to], positions)
  const dx = tx - x, dy = ty - y, length = Math.hypot(dx, dy)
  const [ux, uy] = [dx / length, dy / length]
  const opposite = graph.directed && Object.hasOwn(graph.edges, edge.to + ':' + edge.from)
  const [ox, oy] = opposite ? [-uy * 13, ux * 13] : [0, 0]
  const trim = direction => Math.min(...[[ux, ox], [uy, oy]].map(([u, offset]) =>
    u === 0 ? Infinity : (radius - direction * Math.sign(u) * offset) / Math.abs(u)))
  const start = trim(1), end = trim(-1)
  const [x1, y1, x2, y2] = [x + ox + ux * start, y + oy + uy * start, tx + ox - ux * end, ty + oy - uy * end]
  const active = step.edge === edge.id, chosen = step.selectedEdges?.includes(edge.id), rejected = step.rejectedEdges?.includes(edge.id)
  const color = chosen ? '#11654F' : active ? '#895006' : '#59647B'
  const lines = graph.directed ? arrow(x1, y1, x2, y2, color) : [line(x1, y1, x2, y2, color, 2)]
  lines[0].attrs['stroke-width'] = active || chosen ? 4 : 2
  if (rejected) lines[0].attrs['stroke-dasharray'] = '3 4'
  const label = `${edge.weight}${chosen ? ' ✓' : rejected ? ' ×' : active ? ' ▸' : ''}`
  const width = Math.max(24, label.length * 9 + 8), mx = (x1 + x2) / 2, my = (y1 + y2) / 2
  return [...lines, rect(mx - width / 2, my - 12, width, 24, '#FFFFFF', color, 6, {
    'data-weighted-edge': edge.id, 'data-weighted-key': 'e:' + edge.id,
  }), text(mx, my + 5, label, 14, color, 'middle', 700)]
}

export function weightedScene(step, positions = new Map()) {
  const graph = step.weightedGraph, marks = []
  const edges = Object.values(graph.edges).map(edge => edgeMarks(graph, edge, step, positions))
  // Paint all shafts first, then weight buttons so later shafts cannot cover their labels.
  for (const edge of edges) marks.push(...edge.slice(0, -2))
  for (const edge of edges) marks.push(...edge.slice(-2))
  for (const [id, vertex] of Object.entries(graph.vertices)) {
    const [x, y] = weightedPosition(vertex, positions)
    const unreachable = step.unreachable?.includes(id)
    const path = step.path?.includes(id)
    const active = step.vertex === id || step.matrixIds?.[step.k] === id
    const settled = step.settled?.includes(id) || (step.degree && step.order.includes(id))
    const negative = step.negative?.includes(id)
    const state = path ? 'found' : negative ? 'swap' : active ? 'active' : settled ? 'read' : unreachable ? 'empty' : 'default'
    const [fill,, tone] = colors[state]
    const fg = unreachable ? '#59647B' : tone
    const label = vertex.label + (path ? ' ✓' : negative ? ' !' : active ? ' ▸' : settled ? ' ·' : unreachable ? ' ×' : '')
    marks.push(rect(x - radius, y - radius, radius * 2, radius * 2, fill, fg, 7, {
      'stroke-width': active || path ? 3 : 2,
      'data-weighted-vertex': id, 'data-weighted-key': 'v:' + id, 'data-state': state,
    }), text(x, y + 5, label, 17, fg, 'middle', 700))
    const endpoint = id === step.source ? (id === step.target ? 'Nguồn · Đích' : 'Nguồn') : id === step.target ? 'Đích' : ''
    if (endpoint) marks.push(text(x, y + 37, endpoint, 12, '#402E6A', 'middle', 700, false))
  }
  if (!marks.length) marks.push(text(323, 150, 'Đồ thị rỗng', 18, '#59647B', 'middle', 700, false))
  const height = step.matrixIds ? matrixMarks(step, marks) : step.degree ? degreeMarks(step, marks) : 313
  return { width: 646, height, marks }
}
