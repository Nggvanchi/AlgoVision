// Geometry is relative to the R2 simulation panel (646×313 below its header).
// Generate primitives from snapshots, never from pre-rendered frames.
export const colors = Object.freeze({
  default: ['#F1ECFD', '#AE9AD4', '#402E6A'], active: ['#FFF0C8', '#C47C10', '#895006'],
  found: ['#D9F3E6', '#37A584', '#11654F'], swap: ['#FCE1F1', '#C04585', '#942066'],
  empty: ['#EDEEF2', '#D4D8E2', '#888B9A'], read: ['#E6F0FC', '#7BA5D2', '#2C5FA1'],
})
const muted = '#59647B', purple = '#6237BE'
export const text = (x, y, value, size = 14, fill = muted, anchor = 'middle', weight = 400, mono = true, extra = {}) => ({
  tag: 'text', attrs: { x, y, 'font-size': size, fill, 'text-anchor': anchor, 'font-weight': weight, 'font-family': mono ? 'Noto Sans Mono, JetBrains Mono, monospace' : 'Inter, Plus Jakarta Sans, sans-serif', ...extra }, text: String(value),
})
export const rect = (x, y, width, height, fill, stroke = 'none', rx = 7, extra = {}) => ({ tag: 'rect', attrs: { x, y, width, height, fill, stroke, rx, ...extra } })
export const line = (x1, y1, x2, y2, stroke = purple, width = 1.5) => ({ tag: 'line', attrs: { x1, y1, x2, y2, stroke, 'stroke-width': width } })
export function cell(x, y, width, height, value, state = 'default', extra = {}) {
  const [fill, stroke, fg] = colors[state]
  return [rect(x, y, width, height, fill, stroke, 7, { 'stroke-width': ['active', 'found', 'swap'].includes(state) ? 2 : 1, ...extra }), text(x + width / 2, y + height / 2 + 7, value ?? '·', 23, fg, 'middle', 700)]
}
export function arrow(x1, y1, x2, y2, color = purple) {
  const a = Math.atan2(y2 - y1, x2 - x1), size = 9, opening = 0.52
  return [line(x1, y1, x2, y2, color, 2), line(x2, y2, x2 - size * Math.cos(a - opening), y2 - size * Math.sin(a - opening), color, 2), line(x2, y2, x2 - size * Math.cos(a + opening), y2 - size * Math.sin(a + opening), color, 2)]
}
export function chip(label, y = 227) {
  if (!label) return []
  const width = Math.min(568, Math.max(60, Array.from(label).length * 8 + 28))
  return [rect(39, y, width, 29, '#EEE8FC'), text(53, y + 20, label, 14, purple, 'start', 700, false, { 'data-status-chip': '' })]
}
function linearCue(step) {
  const { kind, pseudocodeLine: l, activeIndex: i, values: a } = step
  if (kind === 'array') return l === 3 ? 'Dịch phải' : l === 4 ? 'Đã chèn' : l === 5 ? 'Hoàn tất' : ''
  if (kind === 'static-array') return l === 1 ? `i = ${i}` : l === 2 ? `${step.size} ô` : l === 3 ? `A[${i}] = ${a[i]}` : l === 4 ? `${step.size} / ${step.capacity}` : ''
  if (kind === 'dynamic-array') return l === 1 ? `size = ${step.size}` : l === 2 ? 'Vùng mới' : l === 3 ? `Đã chép ${step.copiedCount} ô` : l === 4 ? `capacity = ${step.capacity}` : l === 5 ? 'Ghi phần tử' : l === 6 ? `size = ${step.size}` : ''
  if (kind === 'matrix') return l === 1 || l === 4 ? `[${step.row}, ${step.column}]` : l === 2 ? `k = ${i}` : l === 5 ? 'Hoàn tất' : ''
  if (kind === 'queue') return l === 2 ? `x = ${step.removedValue}` : l === 3 ? (a.length ? `Front = ${a[0]}` : 'Hàng rỗng') : l === 4 ? `Đã lấy ${step.removedValue}` : ''
  return ''
}

export function linearScene(step) {
  if (!step || !Array.isArray(step.values)) throw new TypeError('Snapshot tuyến tính không hợp lệ.')
  const { kind, values, activeIndex } = step
  const marks = []
  let width = 646, height = 313
  if (kind === 'matrix') {
    for (let c = 0; c < step.columns; c++) marks.push(text(212 + 92 * c, 63, `cột ${c}`, 14, muted, 'middle', 400, false))
    for (let r = 0; r < step.rows; r++) {
      marks.push(text(100, 109 + r * 65, `hàng ${r}`, 14, muted, 'start', 400, false))
      for (let c = 0; c < step.columns; c++) {
        const i = r * step.columns + c
        marks.push(...cell(176 + 92 * c, 76 + 65 * r, 75, 51, values[i], i === activeIndex ? 'active' : 'default', { 'data-index': i }))
      }
    }
    marks.push(...chip(linearCue(step), 234))
  } else if (kind === 'stack') {
    height = Math.max(height, 110 + values.length * 40)
    const base = height - 87
    values.forEach((value, i) => marks.push(...cell(194, base - 34 - 40 * i, 150, 34, value, i === activeIndex ? 'active' : 'default', { 'data-index': i })))
    if (values.length) marks.push(text(366, base - 10 - 40 * (values.length - 1), '← TOP', 16, purple, 'start', 700))
    marks.push(line(183, base + 5, 355, base + 5, '#201F36', 2))
  } else if (kind === 'linked-list') {
    width = Math.max(width, 128 * values.length + 126)
    const start = 62, nodeW = 79, pitch = 128, y = 102
    const pending = step.pendingValue !== undefined
    values.forEach((value, i) => {
      const id = step.nodeIds[i], x = start + pitch * i
      const active = id === step.pendingNext || (step.pseudocodeLine === 1 && id === step.prevId) || (!pending && id === step.insertedId)
      marks.push(...cell(x, y, nodeW, 48, value, active ? 'active' : 'default', { 'data-node-id': id }))
      marks.push(...arrow(x + 80, y + 24, x + 112, y + 24))
    })
    marks.push(text(values.length ? start + pitch * (values.length - 1) + 114 : start, y + 30, '∅', 19, muted, 'start'))
    if (pending) {
      const nextIndex = step.nodeIds.indexOf(step.pendingNext)
      const prevIndex = step.nodeIds.indexOf(step.prevId)
      const pos = nextIndex >= 0 ? nextIndex : Math.min(values.length, prevIndex + 1)
      const x = start + pitch * pos
      marks.push(...cell(x, y + 91, 78, 44, step.pendingValue, 'read', { 'data-node-id': step.insertedId }))
      marks.push(text(x - 30, y + 121, 'p', 17, '#2C5FA1', 'start', 700))
      if (step.pseudocodeLine === 3 && nextIndex >= 0) marks.push(...arrow(x + 39, y + 89, x + 39, y + 50, '#2C5FA1'))
      else if (step.pseudocodeLine === 3) marks.push(text(x + 90, y + 121, '→ ∅', 17, '#2C5FA1', 'start'))
    }
    marks.push(text(start, y - 19, 'HEAD', 14, muted, 'start', 700, false))
  } else if (['array', 'static-array', 'dynamic-array', 'queue'].includes(kind)) {
    width = Math.max(width, values.length * 79 + 80)
    const start = (width - 9 - (values.length * 79 - 7)) / 2
    values.forEach((value, i) => {
      const x = start + i * 79
      const state = value === null ? 'empty' : i === activeIndex || i === step.sourceIndex || (step.cue === 'copy' && i < step.copiedCount) || (kind === 'dynamic-array' && step.pseudocodeLine === 1 && step.size === step.capacity) ? 'active' : 'default'
      marks.push(text(x + 36, 111, i, 13))
      marks.push(...cell(x, 124, 72, 59, value, state, { 'data-index': i }))
    })
    if (!values.length) marks.push(text(width / 2, 160, '∅', 23))
    marks.push(...chip(linearCue(step)))
    if (kind === 'queue') marks.push(text(width / 2 - 4, 61, 'FRONT   →   REAR', 16, muted, 'middle', 700))
  } else throw new RangeError(`Chưa hỗ trợ renderer ${kind}.`)
  return { width, height, marks }
}

export function linkedListScene(step) {
  const { list, active, visits, comparisons, writes } = step
  const { doubly, head, tail, nodes } = list
  const marks = [], start = 24, pitch = 105, y = 90
  const positions = new Map(nodes.map((node, i) => [node.id, start + pitch * i]))
  for (const [i, node] of nodes.entries()) {
    const x = positions.get(node.id)
    marks.push(text(x + 32, y - 12, `#${i}`))
    marks.push(...cell(x, y, 64, 44, node.value, node.id === active ? 'active' : 'default', { 'data-index': i, 'data-node-id': node.id }))
    if (node.id !== tail) marks.push(...arrow(x + 66, y + 15, positions.get(node.next) - 3, y + 15))
    if (doubly && node.prev !== null) marks.push(...arrow(x - 3, y + 31, positions.get(node.prev) + 66, y + 31))
  }
  if (nodes.length) {
    const end = positions.get(tail) + 48
    marks.push(text(start, 49, 'HEAD', 14, muted, 'start'), text(end + 16, 68, 'TAIL', 14, muted, 'end'))
    if (!doubly) {
      const headX = positions.get(head) + 16
      marks.push(line(end, y + 44, end, 179), line(end, 179, headX, 179), ...arrow(headX, 179, headX, y + 47))
      marks.push(text(headX, 203, 'TAIL.next → HEAD', 14, purple, 'start'))
    }
  } else marks.push(text(start, 117, 'HEAD = TAIL = ∅', 17, muted, 'start'))
  marks.push(text(start, 237, `Đã xét ${visits} · So sánh ${comparisons} · Ghi liên kết ${writes}`, 14, muted, 'start'))
  return { width: Math.max(425, nodes.length * pitch), height: 264, marks }
}
