// Educational traces for seven linear examples. Existing structure APIs own
// validation and final results. Intermediate snapshots describe pseudocode,
// not mutations of production state. Loops are bounded by input length.
import { insertArrayElement, updateStaticArray, appendDynamicArray, updateMatrixElement } from '../structures/array.js'
import { pushStackElement } from '../structures/stack.js'
import { dequeueQueue } from '../structures/queue.js'
import { LinkedList } from '../structures/linkedList.js'

export const linearPseudocode = Object.freeze(Object.fromEntries(Object.entries({
  array: ['B ← copy(A)', 'for j = n−1 down to i:', '    B[j+1] ← B[j]', 'B[i] ← x', 'return B'],
  'static-array': ['require 0 ≤ i < n', 'B ← copy(A)', 'B[i] ← x', 'return B'],
  'dynamic-array': ['if size == capacity:', '    B ← allocate(2 × capacity)', '    copy A[0..size−1] into B', '    A ← B; capacity ← 2 × capacity', 'A[size] ← x', 'size ← size + 1'],
  matrix: ['validate row r and column c', 'k ← r × columns + c', 'B ← copy(A)', 'B[k] ← x', 'return B'],
  stack: ['validate stack and x', 'B ← copy(stack)', 'append x to B', 'return B'],
  queue: ['require queue is not empty', 'x ← queue[0]', 'B ← queue[1..n−1]', 'return (B, x)'],
  'linked-list': ['prev ← node at index i−1', 'p ← createNode(x)', 'p.next ← prev.next', 'prev.next ← p', 'size ← size + 1'],
}).map(([key, lines]) => [key, Object.freeze(lines)])))

function makeTrace(kind) {
  const steps = []
  const add = (line, values, message, fields = {}) => {
    if (line !== null && (!Number.isInteger(line) || line < 1 || line > linearPseudocode[kind].length)) throw new RangeError('Dòng mã giả không hợp lệ.')
    steps.push(Object.freeze({ kind, pseudocodeLine: line, values: Object.freeze([...values]), message, finished: false, ...fields }))
  }
  const finish = () => Object.freeze(steps.map((step, index) => index === steps.length - 1 ? Object.freeze({ ...step, finished: true }) : step))
  return { add, finish }
}

// n−i+4 steps: start, copy, n−i shifts, write, return.
export function traceArrayInsert(input, index, value) {
  const result = insertArrayElement(input, index, value)
  const { add, finish } = makeTrace('array')
  const LINE = { copy: 1, shift: 3, write: 4, result: 5 }
  const working = [...input]
  add(null, input, `Chèn ${value} vào chỉ số ${index}.`)
  add(LINE.copy, working, 'Sao chép dãy trước khi chèn.')
  for (let j = input.length - 1; j >= index; j--) {
    working[j + 1] = working[j]
    add(LINE.shift, working, `Dịch ${working[j]} từ chỉ số ${j} sang ${j + 1}.`, { activeIndex: j + 1, sourceIndex: j, cue: 'shift' })
  }
  working[index] = value
  add(LINE.write, working, `Ghi ${value} vào vị trí vừa mở.`, { activeIndex: index, cue: 'insert' })
  add(LINE.result, result, `Trả về dãy ${result.length} phần tử.`, { cue: 'complete' })
  return finish()
}

// 5 steps: one snapshot per executed line plus the initial step.
export function traceStaticUpdate(input, index, value) {
  const result = updateStaticArray(input, index, value)
  const { add, finish } = makeTrace('static-array')
  const LINE = { validate: 1, copy: 2, write: 3, result: 4 }
  const meta = { size: input.length, capacity: input.length }
  add(null, input, `Ghi ${value} tại chỉ số ${index}.`, meta)
  add(LINE.validate, input, `Chỉ số ${index} nằm trong miền 0–${input.length - 1}.`, { ...meta, activeIndex: index })
  add(LINE.copy, input, `Tạo bản sao ${input.length} ô.`, meta)
  add(LINE.write, result, `Đổi ô tại chỉ số ${index} từ ${input[index]} thành ${value}.`, { ...meta, activeIndex: index, cue: 'write' })
  add(LINE.result, result, `Kích thước và sức chứa vẫn bằng ${input.length}.`, meta)
  return finish()
}

const pad = (values, capacity) => [...values, ...Array(capacity - values.length).fill(null)]
// 7 steps on resize, 4 otherwise. Line 3 copies the entire old region.
export function traceDynamicAppend(input, value) {
  const result = appendDynamicArray(input, value)
  const { add, finish } = makeTrace('dynamic-array')
  const LINE = { check: 1, allocate: 2, copy: 3, replace: 4, write: 5, increment: 6 }
  const size = input.values.length, capacity = input.capacity, copyCount = input.copyCount
  const resize = result.capacity !== capacity
  const current = { size, capacity, copyCount }
  add(null, pad(input.values, capacity), `Thêm ${value} vào mảng động.`, current)
  add(LINE.check, pad(input.values, capacity), resize ? 'Mảng đã đầy; cần tăng sức chứa.' : 'Mảng còn chỗ.', current)
  if (resize) {
    const allocated = { ...current, displayCapacity: result.capacity, allocationPending: true }
    add(LINE.allocate, Array(result.capacity).fill(null), `Cấp phát vùng mới có ${result.capacity} ô.`, allocated)
    add(LINE.copy, pad(input.values, result.capacity), `Sao chép ${size} giá trị vào vùng mới.`, { ...allocated, copyCount: result.copyCount, copiedCount: size, cue: 'copy' })
    add(LINE.replace, pad(input.values, result.capacity), 'Vùng mới trở thành vùng lưu trữ hiện tại.', { size, capacity: result.capacity, copyCount: result.copyCount })
  }
  const after = { size, capacity: result.capacity, copyCount: result.copyCount }
  add(LINE.write, pad(result.values, result.capacity), `Ghi ${value} vào chỉ số ${size}.`, { ...after, activeIndex: size, cue: 'write' })
  add(LINE.increment, pad(result.values, result.capacity), `Mảng dùng ${result.values.length} trong ${result.capacity} ô.`, { ...after, size: result.values.length })
  return finish()
}

// 6 steps. The current matrix is 2×3; linear address is r×3+c.
export function traceMatrixUpdate(input, row, column, value) {
  const result = updateMatrixElement(input, row, column, value)
  const { add, finish } = makeTrace('matrix')
  const LINE = { validate: 1, index: 2, copy: 3, write: 4, result: 5 }
  const index = row * 3 + column, meta = { rows: 2, columns: 3, row, column }
  add(null, input, `Chuẩn bị cập nhật hàng ${row}, cột ${column}.`, meta)
  add(LINE.validate, input, `Hàng ${row}, cột ${column} thuộc lưới 2 × 3.`, { ...meta, activeIndex: index })
  add(LINE.index, input, `Tính chỉ số tuyến tính: ${row} × 3 + ${column} = ${index}.`, { ...meta, activeIndex: index })
  add(LINE.copy, input, 'Sao chép dữ liệu trước khi ghi.', meta)
  add(LINE.write, result, `Ghi ${value} vào ô [${row}, ${column}].`, { ...meta, activeIndex: index, cue: 'write' })
  add(LINE.result, result, 'Trả về ma trận đã cập nhật.', meta)
  return finish()
}

// 5 push steps using the core result and actual top index.
export function traceStackPush(input, value) {
  const result = pushStackElement(input, value)
  const { add, finish } = makeTrace('stack')
  const LINE = { validate: 1, copy: 2, push: 3, result: 4 }
  const top = input.length - 1
  add(null, input, `Thêm ${value} vào đỉnh ngăn xếp.`, { top })
  add(LINE.validate, input, `Các phần tử và giá trị ${value} hợp lệ.`, { top })
  add(LINE.copy, input, 'Sao chép ngăn xếp hiện tại.', { top })
  add(LINE.push, result, `${value} trở thành đỉnh mới.`, { top: result.length - 1, activeIndex: result.length - 1, cue: 'insert' })
  add(LINE.result, result, `Trả về ngăn xếp có ${result.length} phần tử.`, { top: result.length - 1 })
  return finish()
}

// 5 dequeue steps; the core rejects empty queues.
export function traceQueueDequeue(input) {
  const { queue, dequeuedValue } = dequeueQueue(input)
  const { add, finish } = makeTrace('queue')
  const LINE = { validate: 1, read: 2, dequeue: 3, result: 4 }
  const old = { front: 0, rear: input.length - 1 }
  const next = { front: queue.length ? 0 : null, rear: queue.length ? queue.length - 1 : null, removedValue: dequeuedValue }
  add(null, input, 'Lấy phần tử đầu khỏi hàng đợi.', old)
  add(LINE.validate, input, `Hàng đợi có ${input.length} phần tử.`, old)
  add(LINE.read, input, `Ghi nhớ giá trị đầu hàng là ${dequeuedValue}.`, { ...old, activeIndex: 0, removedValue: dequeuedValue, cue: 'read' })
  add(LINE.dequeue, queue, queue.length ? `Hàng còn ${queue.join(' và ')}; Front chuyển đến ${queue[0]}.` : 'Hàng đợi đã rỗng.', { ...next, activeIndex: next.front, cue: 'remove' })
  add(LINE.result, queue, `Trả về hàng mới và phần tử đã lấy: ${dequeuedValue}.`, next)
  return finish()
}

// 6 steps. IDs are stable within the trace, even with duplicate values.
// For i=0, prev is the HEAD sentinel; lines 3/4 link to and replace HEAD.
export function traceLinkedInsert(input, index, value) {
  const list = new LinkedList(input)
  const result = list.insertAt(index, value)
  const { add, finish } = makeTrace('linked-list')
  const LINE = { locate: 1, allocate: 2, linkNext: 3, linkPrev: 4, increment: 5 }
  const nodeIds = Object.freeze(input.map((_, i) => `n${i + 1}`))
  const insertedId = `n${input.length + 1}`
  const old = { nodeIds, head: nodeIds[0] ?? null, size: input.length }
  const prevId = nodeIds[index - 1] ?? null, successor = nodeIds[index] ?? null
  const pending = { insertedId, pendingValue: value, prevId }
  add(null, input, `Chèn ${value} ở chỉ số ${index}.`, old)
  add(LINE.locate, input, prevId ? `Chọn nút ${input[index - 1]} làm prev.` : 'Chọn sentinel HEAD làm vị trí nối.', { ...old, prevId })
  add(LINE.allocate, input, `Tạo nút ${value} bên ngoài chuỗi.`, { ...old, ...pending, pendingNext: null })
  add(LINE.linkNext, input, `Nối next của ${value} đến ${successor ? input[index] : 'NULL'} trước.`, { ...old, ...pending, pendingNext: successor, cue: 'link' })
  const newIds = Object.freeze([...nodeIds.slice(0, index), insertedId, ...nodeIds.slice(index)])
  const connected = { nodeIds: newIds, insertedId, head: newIds[0], size: input.length, prevId }
  add(LINE.linkPrev, result, `Nối ${prevId ? input[index - 1] : 'HEAD'} đến ${value}. Chuỗi chính đã liền mạch.`, { ...connected, cue: 'link' })
  add(LINE.increment, result, `Cập nhật kích thước thành ${result.length}.`, { ...connected, size: result.length })
  return finish()
}
