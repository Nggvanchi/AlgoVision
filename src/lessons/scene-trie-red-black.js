import { computeTreeLayout } from '../tree-layout.js'
import { cell, line, text } from './scene-linear.js'

const selectable = (id, label, state) => ({
  'data-ordered-key': id, 'data-ordered-label': label, 'data-state': state,
})

export function trieScene(step) {
  const { trie, active, path, letter } = step
  const marks = [], items = [], edges = []
  let nextColumn = 0, lastRow = 0
  const activePath = new Set(path)
  function position(node, prefix, row) {
    lastRow = Math.max(lastRow, row)
    const children = Object.keys(node.children).sort().map(char => position(node.children[char], prefix + char, row + 1))
    const x = children.length ? (children[0].x + children.at(-1).x) / 2 : 42 + nextColumn++ * 85
    const item = { node, prefix, x, y: 78 + row * 69 }
    for (const child of children) edges.push([item, child])
    items.push(item)
    return item
  }
  position(trie.root, '', 0)
  for (const [from, to] of edges) {
    const selected = activePath.has(from.node.id) && activePath.has(to.node.id)
    marks.push(line(from.x, from.y + 16, to.x, to.y - 16, selected ? '#2C5FA1' : '#9F95B5', selected ? 3 : 1.5))
  }
  for (const { node, prefix, x, y } of items.reverse()) {
    const state = node.id === active ? 'active' : node.terminal ? 'found' : activePath.has(node.id) ? 'read' : 'default'
    const label = prefix ? `Nhánh ${prefix} · ${node.terminal ? 'kết thúc từ' : 'chỉ là tiền tố'}` : 'Gốc Trie'
    marks.push(...cell(x - 22, y - 16, 44, 32, prefix.at(-1) ?? '∅', state, selectable(node.id, label, state)))
    if (node.terminal) marks.push(text(x, y + 34, `✓ ${prefix}`, 12))
  }
  marks.push(text(16, 25, `Ký tự: ${letter ?? '∅'} · Từ hoàn chỉnh: ${trie.size} · Ô có nhãn từ là nút kết thúc`, 14, undefined, 'start'))
  marks.push(text(16, 47, `Tra nhánh ${step.lookups} · Thăm ${step.visits} · Ghi ${step.writes} · Tỉa ${step.pruned}`, 13, undefined, 'start'))
  return { width: Math.max(670, 16 + nextColumn * 85), height: 128 + lastRow * 69, marks }
}

export function redBlackScene(step) {
  const { redBlack, invariants, active, rotation, fixup, extraBlack } = step
  const { rootId, nodes } = redBlack
  const layout = computeTreeLayout(redBlack)
  const marks = []
  const point = id => [layout.positions[id].x * 2.4, 84 + layout.positions[id].y * 1.45]
  const errors = []
  if (!invariants.blackRoot) errors.push('gốc đỏ')
  if (!invariants.redParents) errors.push('hai nút đỏ liên tiếp')
  if (invariants.blackHeight === null) errors.push('chiều cao đen lệch')
  const label = errors.length ? `Tạm thời: ${errors.join(', ')}` : `Chiều cao đen: ${invariants.blackHeight} (tính NIL)`
  marks.push(text(16, 23, label, 14, undefined, 'start'))
  marks.push(text(16, 47, `R = đỏ · B = đen · mọi NIL = B${fixup ? ` · đang sửa sau ${fixup === 'insert' ? 'chèn' : 'xóa'}` : ''}${rotation ? ` · xoay ${rotation === 'left' ? 'trái' : 'phải'}` : ''}`, 13, undefined, 'start'))
  for (const { id, left, right } of Object.values(nodes)) {
    const [x, y] = point(id)
    for (const child of [left, right]) {
      if (child === null) continue
      const [cx, cy] = point(child)
      marks.push(line(x, y + 20, cx, cy - 20))
    }
  }
  for (const item of Object.values(nodes)) {
    const [x, y] = point(item.id)
    const state = item.id === active ? 'active' : item.color === 'R' ? 'swap' : 'read'
    const label = `Nút ${item.value} · ${item.color} ${item.color === 'R' ? 'đỏ' : 'đen'} · con trái ${nodes[item.left]?.value ?? 'NIL (B)'} · con phải ${nodes[item.right]?.value ?? 'NIL (B)'}`
    marks.push(...cell(x - 35, y - 19, 70, 38, item.value, state, selectable(item.id, label, state)))
    marks.push(text(x, y + 37, `${item.id === active ? '▶ ' : ''}${item.color}${item.id === extraBlack?.id ? ' + B' : ''}`, 13))
    if (extraBlack?.id === null && extraBlack.parent === item.id) {
      marks.push(text(x + (extraBlack.side === 'left' ? -34 : 34), y + 53, 'NIL + B', 11))
    }
  }
  if (rootId === null) marks.push(text(16, 91, 'Cây rỗng (NIL = B)', 15, undefined, 'start'))
  const y = Math.max(122, Math.ceil(layout.height * 1.45 + 103))
  marks.push(text(16, y, `So sánh ${step.comparisons} · Đổi màu ${step.recolors} · Xoay ${step.rotations}`, 14, undefined, 'start'))
  if (step.visited.length) marks.push(text(16, y + 23, step.visited.join(' → '), 13, undefined, 'start'))
  return { width: Math.max(650, layout.width * 2.4), height: y + 45, marks }
}
