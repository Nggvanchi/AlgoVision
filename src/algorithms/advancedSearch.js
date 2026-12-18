import { binarySearchStepLimit, generateBinarySearchSteps } from './binarySearch.js'
import { validateSortValues } from './divideSort.js'
import { assertWithinStepLimit } from './stepLimit.js'

const JUMP = { init: 1, boundary: 2, block: 3, scan: 4, finish: 5 }
const INTERPOLATION = { init: 1, range: 2, probe: 3, finish: 4 }
const EXPONENTIAL = { init: 1, first: 2, expand: 3, range: 4, binary: 5, finish: 6 }
const codes = {
  'jump-search': Object.freeze([
    'size = floor(sqrt(n)); index = -1',
    'for low in 0..n - 1 step size: high = min(low + size - 1, n - 1)',
    '    if A[high] >= target: break',
    'for i in low..high: if A[i] >= target: index = i if A[i] == target else -1; break',
    'if index >= 0: return index; return -1',
  ]),
  'interpolation-search': Object.freeze([
    'low = 0; high = n - 1; index = -1',
    'while low <= high and A[low] <= target <= A[high]',
    '    i = low if A[low] == A[high] else low + floor((target - A[low]) * (high - low) / (A[high] - A[low]))\n    if A[i] == target: index = i; break\n    if A[i] < target: low = i + 1; else: high = i - 1',
    'if index >= 0: return index; return -1',
  ]),
  'exponential-search': Object.freeze([
    'if n == 0: return -1',
    'if A[0] == target: return 0; if A[0] > target: return -1',
    'last = 0; bound = 1\nwhile bound < n and A[bound] < target: last = bound; bound *= 2',
    'low = last + 1; high = min(bound, n - 1)',
    'index = binarySearch(A, low, high, target)',
    'if index >= 0: return index; return -1',
  ]),
}

const samples = {
  'jump-search': { values: [-7, -3, 0, 0, 2, 5, 5, 7, 9], target: 5 },
  'interpolation-search': { values: [-12, -9, -6, -3, 0, 3, 6, 9, 12], target: 6 },
  'exponential-search': { values: [-10, -5, -1, 0, 2, 2, 4, 7, 8, 13, 20, 33], target: 13 },
}
export const advancedSearchLessons = Object.freeze(Object.fromEntries(Object.keys(codes).map(kind => {
  const { values, target } = samples[kind]
  return [kind, Object.freeze({ code: codes[kind], sample: Object.freeze({ values: Object.freeze(values), target }) })]
})))

export function advancedSearchStepLimit(kind, n) {
  // Start/end, one jump per block, one block cue and at most one block scan.
  if (kind === 'jump-search') {
    const blockSize = Math.max(1, Math.floor(Math.sqrt(n)))
    return 3 + Math.ceil(n / blockSize) + Math.min(n, blockSize)
  }
  // One guard and one probe per strictly smaller interval, plus start/end.
  if (kind === 'interpolation-search') return 2 + 2 * n
  // One first probe, logarithmically many expansions, a range cue and binary probes.
  if (kind === 'exponential-search') return 4 + (n ? Math.ceil(Math.log2(n)) : 0) + binarySearchStepLimit(n) - 2
  throw new RangeError('Thuật toán tìm kiếm không hợp lệ.')
}

export function validateSearchInput(values, target) {
  validateSortValues(values)
  if (values.some((value, i) => i > 0 && value < values[i - 1])) {
    throw new RangeError('Mảng phải không giảm. Hãy sửa thứ tự để giữ đúng chỉ số gốc.')
  }
  if (!Number.isSafeInteger(target) || Math.abs(target) > 999) {
    throw new RangeError('Nhập đích là số nguyên từ −999 đến 999.')
  }
}

function jump(n, trace) {
  const { emit, compareAt, finish } = trace
  const size = n ? Math.max(1, Math.floor(Math.sqrt(n))) : 0
  emit(JUMP.init, 'init', n ? `Kích thước khối là ⌊√${n}⌋ = ${size}.` : 'Mảng rỗng.', { size })
  for (let low = 0; low < n; low += size) {
    const high = Math.min(n - 1, low + size - 1)
    const { value, order } = compareAt(high)
    const bounds = { low, high, size }
    emit(JUMP.boundary, 'jump', `Xét cuối khối tại i = ${high}: ${value}. ${order < 0 ? 'Bỏ qua khối.' : 'Giữ khối này.'}`,
      { ...bounds, currentIndex: high })
    if (order < 0) continue
    emit(JUMP.block, 'block', `Duyệt lần lượt trong khối [${low}, ${high}].`, bounds)
    for (let index = low; index <= high; index++) {
      const check = compareAt(index)
      const step = { ...bounds, currentIndex: index }
      emit(JUMP.scan, 'scan', `Xét i = ${index}, giá trị ${check.value}.${check.order > 0 ? ' Đã vượt đích, dừng.' : ''}`, step)
      if (check.order === 0) return finish(JUMP.finish, index, step)
      if (check.order > 0) break
    }
    return finish(JUMP.finish, -1, bounds)
  }
  return finish(JUMP.finish, -1, { size, low: n, high: n - 1 })
}

function interpolation(n, target, trace) {
  const { emit, read, compare, finish } = trace
  emit(INTERPOLATION.init, 'init', n ? 'Bắt đầu với hai biên của mảng.' : 'Mảng rỗng.')
  let low = 0, high = n - 1
  while (low <= high) {
    const first = read(low), last = low === high ? first : read(high)
    const bounds = { low, high, first, last }
    const outside = compare(first) > 0 || compare(last) < 0
    emit(INTERPOLATION.range, 'range', outside
      ? 'Đích nằm ngoài miền giá trị của vùng hiện tại.'
      : `Đích nằm trong miền giá trị [${first}, ${last}].`, bounds)
    if (outside) return finish(INTERPOLATION.finish, -1, bounds)
    const position = first === last ? low : low + Math.floor((target - first) * (high - low) / (last - first))
    const value = position === low ? first : position === high ? last : read(position)
    const order = compare(value)
    const step = { ...bounds, position, currentIndex: position }
    emit(INTERPOLATION.probe, 'probe', first === last
      ? 'Hai đầu bằng nhau. Xét low để tránh chia cho 0.'
      : `Xét vị trí ước lượng ${position}, giá trị ${value}.`, step)
    if (order === 0) return finish(INTERPOLATION.finish, position, step)
    if (order < 0) low = position + 1
    else high = position - 1
  }
  return finish(INTERPOLATION.finish, -1, { low, high })
}

function exponential(values, target, trace) {
  const { emit, compareAt, finish, counters } = trace
  const n = values.length
  emit(EXPONENTIAL.init, 'init', n ? 'Bắt đầu tại chỉ số 0.' : 'Mảng rỗng.')
  if (!n) return finish(EXPONENTIAL.finish)
  const first = compareAt(0)
  emit(EXPONENTIAL.first, 'expand', `Xét chỉ số 0, giá trị ${first.value}.`, { currentIndex: 0, bound: 0, low: 0, high: 0 })
  if (first.order >= 0) return finish(EXPONENTIAL.finish, first.order === 0 ? 0 : -1, { low: 0, high: 0 })

  let last = 0, bound = 1
  for (; bound < n; bound *= 2) {
    const { value, order } = compareAt(bound)
    emit(EXPONENTIAL.expand, 'expand', `Xét biên ${bound}, giá trị ${value}.${order < 0 ? ' Tiếp tục nhân đôi biên.' : ' Đã chặn được vùng tìm kiếm.'}`,
      { low: last + 1, high: bound, bound, currentIndex: bound })
    if (order >= 0) break
    last = bound
  }
  let low = last + 1, high = Math.min(bound, n - 1)
  emit(EXPONENTIAL.range, 'binary-range', low <= high
    ? `Chuyển sang tìm nhị phân trong [${low}, ${high}].` : 'Vùng còn lại rỗng sau khi giới hạn theo độ dài mảng.',
  { low, high, bound })
  if (low > high) return finish(EXPONENTIAL.finish, -1, { low, high })
  for (const step of generateBinarySearchSteps(values, target, { start: low, end: high })) {
    if (step.currentIndex === null) continue
    counters.reads++
    counters.comparisons++
    const detail = { low, high, currentIndex: step.mid }
    emit(EXPONENTIAL.binary, 'binary', `Nhị phân: xét mid = ${step.mid}, giá trị ${step.currentValue}.`, detail)
    if (step.foundIndex >= 0) return finish(EXPONENTIAL.finish, step.foundIndex, detail)
    low = step.left
    high = step.right
  }
  return finish(EXPONENTIAL.finish, -1, { low, high })
}

export function generateAdvancedSearchSteps(kind, input, target) {
  validateSearchInput(input, target)
  const values = Object.freeze([...input]), steps = []
  const limit = advancedSearchStepLimit(kind, values.length)
  const counters = { reads: 0, comparisons: 0 }
  function emit(pseudocodeLine, phase, message, data = {}) {
    assertWithinStepLimit(steps, limit - 1, kind)
    steps.push(Object.freeze({ kind, values, target, advancedSearch: true, phase, pseudocodeLine, message,
      ...counters, low: 0, high: values.length - 1, currentIndex: null, foundIndex: -1, finished: false, ...data }))
  }
  function read(index) {
    counters.reads++
    return values[index]
  }
  // One key/target comparison is one three-way classification, as in R2 Binary Search.
  function compare(value) {
    counters.comparisons++
    return Math.sign(value - target)
  }
  function compareAt(index) {
    const value = read(index)
    return { value, order: compare(value) }
  }
  function finish(line, foundIndex = -1, data = {}) {
    emit(line, 'finish', foundIndex >= 0 ? `Đã tìm thấy ${target} ở chỉ số ${foundIndex}.`
      : `Không tìm thấy ${target}.`, { ...data, foundIndex, finished: true })
  }
  const trace = { emit, read, compare, compareAt, counters, finish }
  if (kind === 'jump-search') jump(values.length, trace)
  else if (kind === 'interpolation-search') interpolation(values.length, target, trace)
  else exponential(values, target, trace)
  return Object.freeze(steps)
}
