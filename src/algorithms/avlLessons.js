import { maxOrderedItems, validateTreeValues } from './heapLessons.js'
import { assertWithinStepLimit } from './stepLimit.js'

export const avlCode = Object.freeze([
  'if key < node.key: node = node.left; else if key > node.key: node = node.right',
  'if op == insert: attachLeaf(key); else: unlink(node)',
  'if node.left and node.right: transplant(node, minimum(node.right))',
  'height = 1 + max(height(left), height(right)); balance = height(left) - height(right)',
  'if abs(balance) > 1: rotate(node, shorterSide(node))',
  'if case in [LR, RL]: rotate(heavyChild(node), heavierSide(node))',
  'inorder(node.left); visit(node); inorder(node.right)',
  'return result',
])

const height = node => node?.height ?? 0
const balance = node => height(node.left) - height(node.right)
const update = node => { node.height = 1 + Math.max(height(node.left), height(node.right)) }

function freezeTree(node) {
  if (!node) return null
  const left = freezeTree(node.left), right = freezeTree(node.right)
  return Object.freeze({ id: node.id, value: node.value, left, right,
    height: 1 + Math.max(height(left), height(right)),
    balance: height(left) - height(right),
  })
}

// The working tree mutates privately. A slot identifies the root or a parent link.
export function generateAvlSteps(values, { operation = 'build', value, tree } = {}) {
  validateTreeValues(values)
  if (['insert', 'delete', 'search'].includes(operation)) validateTreeValues([value])
  else if (!['build', 'traverse'].includes(operation)) throw new RangeError('Thao tác AVL không hợp lệ.')

  const state = { root: tree ? structuredClone(tree.root) : null, nextId: tree?.nextId ?? 0 }
  const steps = [], visited = []
  let result = null, rotation = null, size = 0
  const count = node => node ? 1 + count(node.left) + count(node.right) : 0
  size = count(state.root)
  const emit = (pseudocodeLine, message, active = null, settled = false) => {
    const root = freezeTree(state.root)
    const balanced = node => !node || Math.abs(node.balance) <= 1 && balanced(node.left) && balanced(node.right)
    // Twelve nodes, at most four levels plus one temporary AVL level.
    assertWithinStepLimit(steps, 511, 'AVL trace')
    steps.push(Object.freeze({ kind: 'avl-tree', avl: Object.freeze({ root, nextId: state.nextId }),
      pseudocodeLine, message, active, settled, balanced: balanced(root), rotation, result,
      visited: Object.freeze([...visited]) }))
  }
  const rotate = (parent, side, toward, pseudocodeLine, label) => {
    const node = parent[side]
    const opposite = toward === 'left' ? 'right' : 'left'
    const pivot = node[opposite]
    node[opposite] = pivot[toward]
    pivot[toward] = node
    parent[side] = pivot
    update(node)
    update(pivot)
    emit(pseudocodeLine, label, pivot.id)
  }
  const rebalance = (parent, side) => {
    const node = parent[side]
    if (!node) return
    update(node)
    const factor = balance(node)
    emit(4, `Nút ${node.value}: chiều cao ${node.height}, hệ số cân bằng ${factor}.`, node.id)
    if (Math.abs(factor) <= 1) return
    const heavy = factor > 0 ? 'left' : 'right'
    const other = heavy === 'left' ? 'right' : 'left'
    const double = factor > 0 ? balance(node[heavy]) < 0 : balance(node[heavy]) > 0
    rotation = (heavy[0] + (double ? other[0] : heavy[0])).toUpperCase()
    emit(double ? 6 : 5, `${rotation}: nút ${node.value} lệch về ${heavy === 'left' ? 'trái' : 'phải'} (${factor}).`, node.id)
    if (double) rotate(node, heavy, heavy, 6, `${rotation}: xoay cây con trước.`)
    rotate(parent, side, other, 5, `${rotation}: xoay nút ${node.value} để cân bằng lại.`)
    rotation = null
  }
  const insert = (parent, side, key) => {
    const node = parent[side]
    if (!node) {
      if (size >= maxOrderedItems) throw new RangeError('Cây đã đủ 12 nút.')
      const leaf = { id: state.nextId++, value: key, left: null, right: null, height: 1 }
      parent[side] = leaf
      size++
      emit(2, `Gắn lá ${key}.`, leaf.id)
      return
    }
    emit(1, `So sánh ${key} với ${node.value}.`, node.id)
    if (key === node.value) return
    insert(node, key < node.value ? 'left' : 'right', key)
    rebalance(parent, side)
  }
  const remove = (parent, side, key) => {
    const node = parent[side]
    if (!node) return false
    emit(1, `Tìm khóa xóa ${key}: xét ${node.value}.`, node.id)
    if (key !== node.value) {
      const removed = remove(node, key < node.value ? 'left' : 'right', key)
      if (removed) rebalance(parent, side)
      return removed
    }
    if (!node.left || !node.right) {
      parent[side] = node.left ?? node.right
      emit(2, `Bỏ nút ${key}; nối con còn lại nếu có.`, parent[side]?.id)
    } else {
      const first = node.right
      let successor = first
      const path = []
      while (successor.left) {
        path.push(successor)
        successor = successor.left
        emit(3, `Tìm nút kế nhiệm: xét ${successor.value}.`, successor.id)
      }
      if (path.length) {
        path.at(-1).left = successor.right
        successor.right = first
      }
      successor.left = node.left
      parent[side] = successor
      emit(3, `Chuyển nút kế nhiệm ${successor.value} vào chỗ ${key}; giữ ID của nút.`, successor.id)
      for (let i = path.length - 1; i >= 0; i--) {
        if (i === 0) rebalance(successor, 'right')
        else rebalance(path[i - 1], 'left')
      }
      rebalance(parent, side)
    }
    return true
  }
  const traverse = node => {
    if (!node) return
    traverse(node.left)
    visited.push(node.value)
    emit(7, `Duyệt trung thứ tự: đọc ${node.value}.`, node.id)
    traverse(node.right)
  }

  emit(null, 'Trạng thái ban đầu; hệ số cân bằng là chiều cao trái trừ chiều cao phải.', null, true)
  if (operation === 'build') for (const key of values) insert(state, 'root', key)
  if (operation === 'insert') insert(state, 'root', value)
  if (operation === 'delete') result = remove(state, 'root', value)
  if (operation === 'traverse') traverse(state.root)
  if (operation === 'search') {
    let node = state.root
    while (node) {
      emit(1, `Tìm ${value}: xét ${node.value}.`, node.id)
      if (node.value === value) break
      node = value < node.value ? node.left : node.right
    }
    result = !!node
  }
  const message = operation === 'search' ? result ? `Tìm thấy ${value}.` : `Không tìm thấy ${value}.`
    : operation === 'delete' ? result ? `Đã xóa ${value} và cân bằng lại.` : `Không có khóa ${value} để xóa.`
    : operation === 'traverse' ? `Trung thứ tự: ${visited.join(', ') || 'rỗng'}.` : 'Cây thỏa bất biến AVL.'
  emit(8, message, null, true)
  return Object.freeze(steps)
}
