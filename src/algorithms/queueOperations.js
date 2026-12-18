import { siftDown, siftUp } from '../structures/binaryHeap.js'
import { assertWithinStepLimit } from './stepLimit.js'

const maxQueueCapacity = 12
const boundedNumber = value => Number.isInteger(value) && Math.abs(value) <= 999
const compare = (a, b) => a.priority - b.priority || a.order - b.order
const entry = (value, priority, order) => {
  if (!boundedNumber(value) || !boundedNumber(priority)) throw new RangeError('Giá trị và ưu tiên phải là số nguyên từ −999 đến 999.')
  return Object.freeze({ value, priority, order })
}

export const queueOperations = Object.freeze({
  enqueue: ['push', 'back', 'Thêm vào cuối'],
  dequeue: ['pop', 'front', 'Lấy ở đầu'],
  peek: ['peek', 'front', 'Xem đầu'],
  'push-front': ['push', 'front', 'Thêm đầu'],
  'push-back': ['push', 'back', 'Thêm cuối'],
  'pop-front': ['pop', 'front', 'Lấy đầu'],
  'pop-back': ['pop', 'back', 'Lấy cuối'],
  'peek-front': ['peek', 'front', 'Xem đầu'],
  'peek-back': ['peek', 'back', 'Xem cuối'],
})

export function commandsForQueue(kind) {
  return kind === 'deque'
    ? ['push-front', 'push-back', 'pop-front', 'pop-back', 'peek-front', 'peek-back']
    : ['enqueue', 'dequeue', 'peek']
}

function freezeQueue(kind, capacity, slots, front, size, nextOrder = 0) {
  return Object.freeze({ kind, capacity, slots: Object.freeze([...slots]), front, size, nextOrder })
}

export function createQueue(kind, values, capacity) {
  if (!['circular-queue', 'deque', 'priority-queue'].includes(kind)) throw new RangeError('Loại hàng đợi không được hỗ trợ.')
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > maxQueueCapacity) {
    throw new RangeError('Sức chứa phải là số nguyên từ 1 đến 12.')
  }
  if (!Array.isArray(values) || values.length > capacity) throw new RangeError('Số phần tử vượt sức chứa.')
  if (kind === 'priority-queue') {
    const heap = []
    for (const [order, item] of values.entries()) {
      heap.push(entry(item?.value, item?.priority, order))
      siftUp(heap, order, compare)
    }
    return freezeQueue(kind, capacity, heap, 0, heap.length, heap.length)
  }
  if (![...values].every(boundedNumber)) throw new RangeError('Dùng số nguyên từ −999 đến 999.')
  const slots = Array.from({ length: capacity }, (_, i) => values[i] ?? null)
  return freezeQueue(kind, capacity, slots, 0, values.length)
}

export const queueBackIndex = ({ front, size, capacity }) => size ? (front + size - 1) % capacity : null

export function queuePseudocode(kind, operation) {
  const heap = kind === 'priority-queue'
  const [action, end] = queueOperations[operation ?? commandsForQueue(kind)[0]]
  const push = action === 'push'
  const peek = action === 'peek'
  const front = end === 'front'
  const lines = [
    'front, size, capacity = queue.state',
    push ? 'if size == capacity: return FULL' : 'if size == 0: return EMPTY',
  ]
  if (heap) {
    lines.push(push ? 'heap.append((value, priority, sequence))' : peek ? 'value = heap[0]' : 'value = heap[0]; replaceRootWithLast(heap)')
    if (!peek) {
      lines.push('precedes(a, b) = (a.priority, a.sequence) < (b.priority, b.sequence)',
        push ? 'while precedes(child, parent): swap(child, parent)' : 'while precedes(minChild, parent): swap(parent, minChild)')
    }
  } else {
    lines.push(
      push ? front ? 'index = (front - 1 + capacity) % capacity' : 'index = (front + size) % capacity' :
        front ? 'index = front' : 'index = (front + size - 1) % capacity',
      push
        ? `slots[index] = value; size += 1${front ? '; front = index' : ''}`
        : peek ? 'value = slots[index]'
          : `value = slots[index]; slots[index] = EMPTY; size -= 1${front ? '; front = (front + 1) % capacity' : ''}`,
    )
  }
  return Object.freeze([...lines, push ? 'return queue' : 'return value'])
}

// Ring operations emit at most five steps. A heap operation uses at most
// two comparisons and one swap at each level, plus four fixed steps.
export function queueStepLimit(capacity) {
  return 4 + 3 * Math.floor(Math.log2(capacity))
}

export function generateQueueSteps(initial, operation, value, priority) {
  const { kind, capacity } = initial
  const isHeap = kind === 'priority-queue'
  const steps = []
  let queue = initial, working = initial.slots
  let reads = 0, writes = 0, comparisons = 0, swaps = 0, result = null, blocked = false
  const emit = (pseudocodeLine, message, indices = [], finished = false) => {
    assertWithinStepLimit(steps, Math.max(5, queueStepLimit(capacity)) - 1, 'Queue')
    steps.push(Object.freeze({
      queue, working: Object.freeze([...working]), indices: Object.freeze(indices),
      reads, writes, comparisons, swaps, result, blocked, pseudocodeLine, message, finished,
    }))
  }
  if (operation === undefined) {
    emit(null, initial.size ? 'Hàng đợi đã sẵn sàng.' : 'Hàng đợi đang rỗng.', [], true)
    return Object.freeze(steps)
  }
  if (!commandsForQueue(kind).includes(operation)) throw new RangeError('Thao tác không hợp lệ với hàng đợi này.')
  const [action, end, label] = queueOperations[operation]
  const push = action === 'push'
  if (push && !boundedNumber(value)) throw new RangeError('Giá trị phải là số nguyên từ −999 đến 999.')
  const added = push && isHeap ? entry(value, priority, initial.nextOrder) : value
  emit(1, label + '.')
  blocked = push ? initial.size === capacity : initial.size === 0
  if (blocked) {
    emit(2, push ? 'Hàng đợi đầy, không thể thêm.' : 'Hàng đợi rỗng, không còn phần tử.', [], true)
    return Object.freeze(steps)
  }
  emit(2, push ? 'Hàng đợi còn chỗ trống.' : 'Hàng đợi có phần tử.')
  working = [...initial.slots]
  const { size, front } = initial
  if (isHeap) {
    if (push) {
      working.push(added)
      writes++
    } else {
      result = working[0]
      reads++
      if (action === 'pop') {
        const last = working.pop()
        writes++
        if (working.length) {
          working[0] = last
          reads++
          writes++
        }
      }
    }
    const changed = push ? working.length - 1 : 0
    emit(3, push ? 'Thêm ở cuối mảng heap.' : action === 'peek' ? 'Đọc phần tử ưu tiên cao nhất.' :
      (working.length ? 'Lấy phần tử gốc, đưa phần tử cuối lên gốc.' : 'Lấy phần tử duy nhất ở gốc.'), [changed])
    const onCompare = (a, b) => {
      comparisons++
      reads += 2
      emit(4, 'So sánh ưu tiên, rồi dùng thứ tự vào nếu bằng nhau.', [a, b])
    }
    const onSwap = (a, b) => {
      swaps++
      reads += 2
      writes += 2
      emit(5, 'Đổi vị trí hai phần tử để khôi phục heap.', [a, b])
    }
    if (push) siftUp(working, changed, compare, onCompare, onSwap)
    if (action === 'pop' && working.length) siftDown(working, 0, compare, onCompare, onSwap)
    if (action !== 'peek') queue = freezeQueue(kind, capacity, working, 0, working.length, initial.nextOrder + Number(push))
  } else {
    const prepend = push && end === 'front'
    const index = push ? (front + (prepend ? capacity - 1 : size)) % capacity
      : end === 'front' ? front : queueBackIndex(initial)
    emit(3, `Chọn ô ${index} theo chỉ số vòng.`, [index])
    if (push) working[index] = value
    else {
      result = working[index]
      reads++
      if (action === 'pop') working[index] = null
    }
    if (action !== 'peek') {
      writes++
      const nextFront = prepend ? index : action === 'pop' && end === 'front' ? (front + 1) % capacity : front
      queue = freezeQueue(kind, capacity, working, nextFront, size + (push ? 1 : -1))
    }
    emit(4, push ? `Ghi ${value} vào ô ${index}.` : `Đọc ${result} từ ô ${index}.`, [index])
  }
  const returned = isHeap ? result?.value : result
  const lastLine = isHeap ? action === 'peek' ? 4 : 6 : 5
  emit(lastLine, push ? `Đã thêm ${value}.` : `${action === 'peek' ? 'Đã xem' : 'Đã lấy'} ${returned}.`, [], true)
  return Object.freeze(steps)
}
