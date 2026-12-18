import { assertWithinStepLimit } from './stepLimit.js'

export const maxListItems = 8
const validValue = value => Number.isInteger(value) && Math.abs(value) <= 999

// IDs are allocated once per lineage. Missing links are null, including both
// endpoints of an empty list. A circular singleton points to itself.
function link(nodes, doubly, nextId, count = () => {}) {
  const head = nodes[0]?.id ?? null, tail = nodes.at(-1)?.id ?? null
  const linked = nodes.map((node, index) => {
    const next = nodes[index + 1]?.id ?? (doubly ? null : head)
    const prev = nodes[index - 1]?.id ?? null
    const writes = Number(node.next !== next) + Number(doubly && node.prev !== prev)
    if (!writes) return node
    count(writes)
    return Object.freeze(doubly ? { id: node.id, value: node.value, next, prev } : { id: node.id, value: node.value, next })
  })
  return Object.freeze({ doubly, head, tail, nextId, nodes: Object.freeze(linked) })
}

export function createList(values, doubly) {
  if (!Array.isArray(values) || values.length > maxListItems || ![...values].every(validValue)) {
    throw new RangeError('Danh sách cần tối đa 8 số nguyên từ −999 đến 999.')
  }
  return link(values.map((value, id) => ({ value, id })), doubly, values.length)
}

export const listCode = Object.freeze([
  'node = startNode(head, tail, op)',
  'visit(node); if op == search: found = node.value == target',
  'node = node.prev if backward else node.next',
  'if op == insert: splice(node, value); else: unlink(node)',
  'return result',
])
const LINE = { start: 1, visit: 2, follow: 3, edit: 4, end: 5 }

// Start and result plus one visit/follow pair per reachable node. An edit
// uses at most n visits, n-1 follows and one splice, also bounded by 2n+1 for nonempty lists.
export const listStepLimit = size => Math.max(3, 2 * size + 1)

export function generateListSteps(initial, operation = 'forward', value, index) {
  let list = initial, active = null, visits = 0, comparisons = 0, writes = 0, found = false
  const steps = [], { nodes, doubly } = list, n = nodes.length
  const action = operation.split('-')[0]
  const insert = action === 'insert', edit = insert || action === 'delete'
  const search = action === 'search', backward = action === 'backward'
  const byId = new Map(nodes.map(node => [node.id, node]))
  const supported = /^(insert|delete)-(front|back|at)$/.test(operation) || operation === 'search' || operation === 'forward' || (operation === 'backward' && doubly)
  if (!supported) throw new RangeError('Thao tác không khả dụng.')
  if ((insert || search) && !validValue(value)) throw new RangeError('Nhập số nguyên từ −999 đến 999.')
  if (operation.endsWith('-front')) index = 0
  if (operation.endsWith('-back')) index = insert ? n : n - 1
  if (edit && (!Number.isInteger(index) || index < 0 || index > n - Number(!insert))) throw new RangeError('Chỉ số ngoài danh sách.')
  if (insert && n >= maxListItems) throw new RangeError('Danh sách đã đủ 8 nút.')

  const emit = (pseudocodeLine, message, finished = false) => {
    assertWithinStepLimit(steps, listStepLimit(n) - 1, 'Linked list')
    steps.push(Object.freeze({ list, active, visits, comparisons, writes, found, pseudocodeLine, finished, message }))
  }

  // For an edit, locate its predecessor unless a stored endpoint or the
  // backward link of a doubly linked node already gives the splice position.
  const back = backward || (edit && doubly && index > n / 2)
  const target = edit ? back ? Math.min(index, n - 1) : index - 1 : back ? 0 : n - 1
  const direct = edit && (index === 0 || (insert && index === n) || (back && index === n - 1))
  let current = direct && index === n ? list.tail : back ? list.tail : list.head
  active = current
  emit(LINE.start, current === null ? 'Danh sách đang rỗng.' : current === list.tail && (back || index === n) ? 'Bắt đầu ở TAIL.' : 'Bắt đầu ở HEAD.')
  if (!direct) {
    for (let i = back ? n - 1 : 0; current !== null; i += back ? -1 : 1) {
      active = current
      const node = byId.get(current)
      visits++
      comparisons += Number(search)
      found = search && node.value === value
      emit(LINE.visit, found ? `Tìm thấy ${value} tại chỉ số ${i}.` : `Xét nút ${node.value} tại chỉ số ${i}.`)
      if (found || i === target) break
      current = back ? node.prev : node.next
      emit(LINE.follow, back ? 'Đi theo prev.' : 'Đi theo next.')
    }
  }
  if (edit) {
    const modified = [...nodes]
    const id = list.nextId
    const [removed] = modified.splice(index, Number(!insert), ...(insert ? [{ id, value }] : []))
    const updated = link(modified, doubly, id + Number(insert), count => { writes += count })
    writes += Number(updated.head !== list.head) + Number(updated.tail !== list.tail)
    list = updated
    active = insert ? id : list.nodes[index]?.id ?? null
    emit(LINE.edit, insert ? `Chèn ${value} tại chỉ số ${index}.` : `Xóa ${removed.value} tại chỉ số ${index}.`)
  }
  emit(LINE.end, search && !found ? `Không tìm thấy ${value}.` : 'Thao tác hoàn tất.', true)
  return Object.freeze(steps)
}
