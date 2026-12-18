import { assertWithinStepLimit } from './stepLimit.js'
import { validateTreeValues, maxOrderedItems } from './heapLessons.js'

const BLACK = 'B'
const RED = 'R'
const opposite = side => side === 'left' ? 'right' : 'left'
const frozenTree = (rootId, nextId, nodes) => Object.freeze({
  rootId, nextId,
  nodes: Object.freeze(Object.fromEntries(Object.entries(nodes).map(([id, item]) => [id, Object.freeze({ ...item })]))),
})

function inspectRedBlack(tree) {
  const { nodes, rootId } = tree
  const seen = new Set()
  let ordered = true, linked = true, redParents = true, equalHeight = true
  function walk(id, parent, low, high) {
    if (id === null) return 1
    if (!Object.hasOwn(nodes, id) || seen.has(id)) { linked = false; return 1 }
    seen.add(id)
    const item = nodes[id]
    if (item.value <= low || item.value >= high) ordered = false
    if (item.parent !== parent || item.id !== id) linked = false
    if (item.color === RED && nodes[parent]?.color === RED) redParents = false
    const left = walk(item.left, id, low, item.value)
    const right = walk(item.right, id, item.value, high)
    if (left !== right) equalHeight = false
    return Math.max(left, right) + Number(item.color === BLACK)
  }
  const height = walk(rootId, null, -Infinity, Infinity)
  if (seen.size !== Object.keys(nodes).length) linked = false
  return Object.freeze({
    ordered, linked, redParents, blackRoot: rootId === null || nodes[rootId]?.color === BLACK,
    blackHeight: equalHeight && linked ? height : null,
  })
}

export const redBlackCode = Object.freeze([
  'node = root; color(NIL) = BLACK',
  'if key < node.key: node = node.left; else if key > node.key: node = node.right',
  'if op == insert: attachRed(key); else: transplant(node)',
  'relative = uncle(node) if op == insert else sibling(node)',
  'color[node] = caseColor(node, relative)',
  'rotate(node, caseDirection(node, relative))',
  'inorder(node.left); visit(node); inorder(node.right)',
  'color[root] = BLACK; return result',
])

// At most n comparisons, n successor descents, and O(n) fix-up passes.
// Each pass emits its case and at most four recolors and two rotations.
const LINE = Object.freeze({ start: 1, compare: 2, link: 3, inspect: 4, paint: 5, rotate: 6, inorder: 7, finish: 8 })

export const redBlackStepLimit = nodeCount => 12 * (nodeCount + 1) + 24

export function generateRedBlackSteps(initial, operation = 'build', value) {
  if (!['build', 'insert', 'delete', 'search', 'traverse'].includes(operation)) {
    throw new RangeError('Thao tác cây đỏ-đen không hợp lệ.')
  }
  if (['insert', 'delete', 'search'].includes(operation)) validateTreeValues([value])
  let { rootId, nextId } = initial
  const nodes = Object.fromEntries(Object.entries(initial.nodes).map(([id, item]) => [id, { ...item }]))
  const steps = [], visited = []
  let comparisons = 0, rotations = 0, recolors = 0, active = null, result = null
  let rotation = null, extraBlack = null, fixup = null
  const color = id => nodes[id]?.color ?? BLACK
  const child = (id, side) => nodes[id]?.[side] ?? null
  const parent = id => nodes[id]?.parent ?? null
  const sideOf = id => child(parent(id), 'left') === id ? 'left' : 'right'
  const limit = redBlackStepLimit(Object.keys(nodes).length)
  const emit = (pseudocodeLine, message, finished = false) => {
    assertWithinStepLimit(steps, limit - 1, 'Red-black tree')
    const redBlack = frozenTree(rootId, nextId, nodes)
    steps.push(Object.freeze({
      redBlack, committed: finished ? redBlack : initial, active, rotation, fixup, extraBlack,
      invariants: inspectRedBlack(redBlack), comparisons, rotations, recolors,
      visited: Object.freeze([...visited]), result, pseudocodeLine, message, finished,
    }))
    rotation = null
  }
  const finish = message => {
    extraBlack = null
    fixup = null
    emit(LINE.finish, message, true)
    return Object.freeze(steps)
  }
  function paint(id, next) {
    if (id === null || color(id) === next) return
    nodes[id].color = next
    active = id
    recolors++
    emit(LINE.paint, `Đổi màu nút ${nodes[id].value} sang ${next}.`)
  }
  function transplant(old, replacement) {
    const p = parent(old)
    if (p === null) rootId = replacement
    else nodes[p][sideOf(old)] = replacement
    if (replacement !== null) nodes[replacement].parent = p
  }
  function rotate(id, direction) {
    const other = opposite(direction)
    const pivot = child(id, other)
    const shifted = child(pivot, direction)
    transplant(id, pivot)
    nodes[id][other] = shifted
    if (shifted !== null) nodes[shifted].parent = id
    nodes[pivot][direction] = id
    nodes[id].parent = pivot
    active = pivot
    rotation = direction
    rotations++
    emit(LINE.rotate, `Xoay ${direction === 'left' ? 'trái' : 'phải'} tại nút ${nodes[id].value}.`)
  }
  function fixInsert(start) {
    fixup = 'insert'
    let id = start
    while (color(parent(id)) === RED) {
      let p = parent(id)
      const g = parent(p)
      const side = sideOf(p)
      const other = opposite(side)
      const uncle = child(g, other)
      active = id
      if (color(uncle) === RED) {
        emit(LINE.inspect, 'Cha và chú đều đỏ. Đổi màu và xét tiếp ở ông.')
        paint(p, BLACK)
        paint(uncle, BLACK)
        paint(g, RED)
        id = g
      } else {
        emit(LINE.inspect, 'Chú đen. Xoay để xử lý cặp đỏ liên tiếp.')
        if (sideOf(id) === other) {
          rotate(p, side)
          id = p
          p = parent(id)
        }
        paint(p, BLACK)
        paint(g, RED)
        rotate(g, other)
      }
    }
    paint(rootId, BLACK)
  }
  function fixDelete(start, startParent, nilSide) {
    fixup = 'delete'
    let id = start, p = startParent
    while (id !== rootId && color(id) === BLACK) {
      const side = id === null ? nilSide : sideOf(id)
      const other = opposite(side)
      let sibling = child(p, other)
      extraBlack = Object.freeze({ id, parent: p, side })
      active = id ?? p
      if (color(sibling) === RED) {
        emit(LINE.inspect, 'Anh em đỏ. Đổi màu và xoay quanh cha để có anh em đen.')
        paint(sibling, BLACK)
        paint(p, RED)
        rotate(p, side)
        sibling = child(p, other)
      }
      if (color(child(sibling, side)) === BLACK && color(child(sibling, other)) === BLACK) {
        emit(LINE.inspect, 'Anh em đen có hai con đen. Đẩy phần thiếu một nút đen lên cha.')
        paint(sibling, RED)
        id = p
        p = parent(id)
      } else {
        if (color(child(sibling, other)) === BLACK) {
          emit(LINE.inspect, 'Con xa đen và con gần đỏ. Xoay anh em để đưa nút đỏ ra phía xa.')
          paint(child(sibling, side), BLACK)
          paint(sibling, RED)
          rotate(sibling, other)
          sibling = child(p, other)
        }
        emit(LINE.inspect, 'Con xa đỏ. Đổi màu rồi xoay qua cha để cân lại chiều cao đen.')
        paint(sibling, color(p))
        paint(p, BLACK)
        paint(child(sibling, other), BLACK)
        extraBlack = null
        rotate(p, side)
        id = rootId
      }
    }
    extraBlack = null
    paint(id, BLACK)
  }

  if (operation === 'build') return finish(`Cây đã nạp ${Object.keys(nodes).length} nút.`)
  emit(LINE.start, 'Bắt đầu ở gốc. Mỗi lá NIL có màu đen.')
  if (operation === 'traverse') {
    function inorder(id) {
      if (id === null) return
      inorder(child(id, 'left'))
      active = id
      visited.push(nodes[id].value)
      emit(LINE.inorder, `Thăm nút ${nodes[id].value} theo thứ tự giữa.`)
      inorder(child(id, 'right'))
    }
    inorder(rootId)
    return finish(visited.length ? 'Đã duyệt hết cây.' : 'Cây rỗng.')
  }

  let id = rootId, p = null
  while (id !== null) {
    active = id
    comparisons++
    emit(LINE.compare, `So sánh ${value} với ${nodes[id].value}.`)
    if (value === nodes[id].value) break
    p = id
    id = child(id, value < nodes[id].value ? 'left' : 'right')
  }

  if (operation === 'search') {
    result = id
    return finish(id === null ? `Không tìm thấy ${value}.` : `Tìm thấy ${value} tại nút ${id}.`)
  }
  if (operation === 'insert') {
    if (id !== null) return finish(`Giá trị ${value} đã tồn tại.`)
    if (Object.keys(nodes).length >= maxOrderedItems) throw new RangeError('Cây đã đủ 12 nút.')
    id = 'n' + nextId++
    nodes[id] = { id, value, color: RED, parent: p, left: null, right: null }
    if (p === null) rootId = id
    else nodes[p][value < nodes[p].value ? 'left' : 'right'] = id
    active = result = id
    emit(LINE.link, `Nối nút đỏ ${value} theo thứ tự BST.`)
    fixInsert(id)
    return finish(`Đã chèn ${value} và khôi phục bất biến.`)
  }

  if (id === null) return finish(`Không có ${value} để xóa.`)
  let moved = id, removedColor = color(id)
  let x, xParent, nilSide
  if (child(id, 'left') === null || child(id, 'right') === null) {
    x = child(id, 'left') ?? child(id, 'right')
    xParent = parent(id)
    nilSide = sideOf(id)
    transplant(id, x)
  } else {
    moved = child(id, 'right')
    while (child(moved, 'left') !== null) {
      active = moved
      emit(LINE.link, 'Đi tiếp sang trái để tìm nút kế nhiệm.')
      moved = child(moved, 'left')
    }
    removedColor = color(moved)
    x = child(moved, 'right')
    if (parent(moved) === id) {
      xParent = moved
      nilSide = 'right'
    } else {
      xParent = parent(moved)
      nilSide = 'left'
      transplant(moved, x)
      nodes[moved].right = child(id, 'right')
      nodes[nodes[moved].right].parent = moved
    }
    transplant(id, moved)
    nodes[moved].left = child(id, 'left')
    nodes[nodes[moved].left].parent = moved
  }
  const originalColor = color(id)
  delete nodes[id]
  active = moved === id ? (x ?? xParent) : moved
  result = id
  if (removedColor === BLACK) extraBlack = Object.freeze({ id: x, parent: xParent, side: nilSide })
  emit(LINE.link, moved === id ? `Gỡ nút ${value} khỏi cây.` : `Chuyển nút kế nhiệm ${nodes[moved].value} sang vị trí cũ, giữ nguyên ID của nó.`)
  if (moved !== id) paint(moved, originalColor)
  if (removedColor === BLACK) fixDelete(x, xParent, nilSide)
  return finish(`Đã xóa ${value} và khôi phục bất biến.`)
}

export function buildRedBlack(values) {
  validateTreeValues(values)
  let tree = frozenTree(null, 1, {})
  for (const value of values) tree = generateRedBlackSteps(tree, 'insert', value).at(-1).redBlack
  return tree
}
