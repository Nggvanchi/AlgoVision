import { computeTreeLayout } from '../tree-layout.js'
import { cell, line, text } from './scene-linear.js'

const setSelection = (key, label, state) => ({
  'data-ordered-key': key, 'data-ordered-label': label, 'data-state': state,
})

export function heapScene(step) {
  const { values, end, mode, active, change, kind, settled } = step
  const sort = kind === 'heap-sort'
  const levels = end ? Math.floor(Math.log2(end)) + 1 : 0
  const width = Math.max(580, values.length * 56 + 24, 2 ** Math.max(0, levels - 1) * 64)
  const marks = []
  const position = i => {
    const level = Math.floor(Math.log2(i + 1))
    const count = 2 ** level
    return [(i - count + 1.5) * width / count, 63 + level * 66]
  }
  const state = i => active.includes(i) ? change : sort && i >= end ? 'found' : 'default'
  const info = i => {
    if (i >= end) return `Ô ${i}: ${values[i]} · đã sắp xếp`
    return `Ô ${i}: ${values[i]} · Parent ${i ? Math.floor((i - 1) / 2) : '∅'} · Left ${2 * i + 1 < end ? 2 * i + 1 : '∅'} · Right ${2 * i + 2 < end ? 2 * i + 2 : '∅'}`
  }
  marks.push(text(16, 23, `${mode === 'min' ? 'Min Heap' : 'Max Heap'} · ${settled ? 'Trạng thái ổn định' : 'Đang thực thi'}`, 14, undefined, 'start'))
  for (let i = 1; i < end; i++) {
    const [x, y] = position(i), [px, py] = position(Math.floor((i - 1) / 2))
    marks.push(line(px, py + 22, x, y - 22))
  }
  for (let i = 0; i < end; i++) {
    const [x, y] = position(i)
    marks.push(...cell(x - 26, y - 22, 52, 44, values[i], state(i), setSelection(i, info(i), state(i))))
    marks.push(text(x, y + 39, `${active.includes(i) ? '▶' : ''}#${i}`, 12))
  }
  const y = Math.max(levels * 66 + 68, 123)
  if (!end) marks.push(text(width / 2, 76, 'Heap rỗng (∅)', 16))
  marks.push(text(16, y - 29, sort ? `Mảng · Heap [0, ${end}) · Đã sắp xếp [${end}, ${values.length})` : 'Mảng · chỉ số dùng chung với cây', 13, undefined, 'start'))
  for (const [i, value] of values.entries()) {
    const x = 12 + i * 56
    marks.push(...cell(x, y, 52, 44, value, state(i), setSelection(i, info(i), state(i))))
    marks.push(text(x + 26, y + 59, `${active.includes(i) ? '▶' : sort && i >= end ? '✓' : ''}${i}`, 12))
  }
  marks.push(text(16, y + 85, `So sánh ${step.comparisons} · Đọc ${step.reads} · Ghi ${step.writes} · Đổi ${step.swaps}`, 14, undefined, 'start'))
  return { width, height: y + 101, marks }
}

export function avlScene(step) {
  const { root } = step.avl
  const nodes = {}
  const collect = node => {
    if (!node) return
    nodes[node.id] = { ...node, left: node.left?.id ?? null, right: node.right?.id ?? null }
    collect(node.left)
    collect(node.right)
  }
  collect(root)
  const layout = computeTreeLayout({ rootId: root?.id ?? null, nodes })
  const marks = []
  const point = id => [layout.positions[id].x * 2.5, 68 + layout.positions[id].y * 1.3]
  marks.push(text(16, 25, step.balanced ? 'Cân bằng AVL' : 'Tạm thời mất cân bằng', 15, undefined, 'start'))
  if (step.rotation) marks.push(text(16, 49, `Xoay ${step.rotation}`, 14, undefined, 'start'))
  for (const node of Object.values(nodes)) {
    const [x, y] = point(node.id)
    for (const child of [node.left, node.right]) {
      if (child === null) continue
      const [cx, cy] = point(child)
      marks.push(line(x, y + 22, cx, cy - 22))
    }
  }
  for (const node of Object.values(nodes)) {
    const [x, y] = point(node.id)
    const active = node.id === step.active
    const state = Math.abs(node.balance) > 1 ? 'swap' : active ? 'active' : 'default'
    const label = `Nút ${node.value} · chiều cao ${node.height} · cân bằng ${node.balance}`
    marks.push(...cell(x - 38, y - 22, 76, 44, node.value, state, setSelection(node.id, label, state)))
    marks.push(text(x, y + 40, `${active ? '▶' : ''}h=${node.height} BF=${node.balance}`, 12))
  }
  if (!root) marks.push(text(280, 100, 'Cây rỗng (∅)', 16))
  const height = Math.max(180, Math.ceil(layout.height * 1.3 + 125))
  if (step.visited.length) marks.push(text(16, height - 12, step.visited.join(' → '), 13, undefined, 'start'))
  return { width: Math.max(560, layout.width * 2.5), height, marks }
}
