import { assertWithinStepLimit } from './stepLimit.js'

export const maxSortItems = 12
const sample = Object.freeze([38, 12, -7, 24, 12, 5])

const mergeCode = Object.freeze([
  'if lo >= hi: return',
  'mid = floor((lo + hi) / 2)',
  'sort(lo, mid); sort(mid + 1, hi)',
  'B[lo..hi] = A[lo..hi]',
  'if both halves remain: compare B[i] <= B[j]',
  'A[k] = next value (take left on ties)',
  'return',
])
const quickCode = Object.freeze([
  'if lo >= hi: return',
  'pivot = A[hi]; boundary = lo',
  'for j in lo..hi-1: compare A[j] < pivot',
  '    if smaller: swap if distinct; boundary++',
  'swap A[boundary] and A[hi] if distinct',
  'sort(lo, boundary - 1); sort(boundary + 1, hi)',
  'return',
])

// Merge has n leaves and n-1 merges. The sum of merged lengths is
// n(d+1)-2^d, d=ceil(log2(n)). Each merge copies/writes its length and
// compares at most length-1 times. Split, recurse, copy and return each emit once.
export function mergeSortStepLimit(n) {
  const depth = Math.ceil(Math.log2(n))
  return n ? 2 * (n * (depth + 1) - 2 ** depth) + 4 * n - 1 : 3
}

// Each Quick partition costs at most two steps per scanned item (compare
// and advance), plus pivot selection/placement, recurse and return. Empty
// and singleton calls are leaves. A chain maximizes the sum of scan lengths.
export function quickSortStepLimit(n) {
  return n ? n * (n - 1) + 5 * n - 2 : 3
}

export function validateSortValues(values, message = 'Nhập tối đa 12 số nguyên từ −999 đến 999.') {
  if (!Array.isArray(values) || values.length > maxSortItems ||
      ![...values].every(value => Number.isSafeInteger(value) && Math.abs(value) <= 999)) {
    throw new RangeError(message)
  }
}

function trace(input, limit, sort, observe) {
  validateSortValues(input, 'Cần tối đa 12 số nguyên từ −999 đến 999.')
  const array = [...input], stack = [], steps = [], placed = new Set()
  const counts = { comparisons: 0, swaps: 0, writes: 0, bufferWrites: 0 }
  const cap = limit(array.length)
  function emit(pseudocodeLine, message, detail = {}) {
    assertWithinStepLimit(steps, cap - 1, 'Divide-and-conquer sort')
    steps.push(Object.freeze({
      array: Object.freeze([...array]), stack: Object.freeze([...stack]),
      placed: Object.freeze([...placed]), ...counts, pseudocodeLine, message,
      finished: false, ...detail,
    }))
  }
  emit(null, 'Bắt đầu với mảng ban đầu.')
  function visit(lo, hi) {
    stack.push(Object.freeze([lo, hi]))
    observe?.(steps.length, 'call', stack.at(-1))
    if (lo >= hi) {
      observe?.(steps.length, 'base')
      if (lo === hi && sort === partition) placed.add(lo)
      emit(1, lo === hi ? `Ô ${lo} đứng riêng.` : 'Đoạn rỗng.')
    } else {
      sort({ array, counts, emit, visit, placed }, lo, hi)
      emit(7, `Trả về đoạn [${lo}, ${hi}].`)
    }
    observe?.(steps.length - 1, 'return', array.slice(lo, hi + 1))
    stack.pop()
  }
  visit(0, array.length - 1)
  array.forEach((_, index) => placed.add(index))
  emit(null, 'Mảng đã được sắp xếp.', { finished: true })
  return Object.freeze(steps)
}

function merge({ array, counts, emit, visit }, lo, hi) {
  const mid = Math.floor((lo + hi) / 2)
  emit(2, `Chia tại ô ${mid}.`, { mid })
  emit(3, 'Sắp xếp đệ quy hai nửa.', { mid })
  visit(lo, mid)
  visit(mid + 1, hi)
  const buffer = Object.freeze(array.slice(lo, hi + 1))
  counts.bufferWrites += buffer.length
  const state = { mid, buffer }
  emit(4, 'Sao chép hai nửa vào bộ đệm.', state)
  let left = lo, right = mid + 1
  for (let k = lo; k <= hi; k++) {
    const hasBoth = left <= mid && right <= hi
    const takeLeft = right > hi || (hasBoth && buffer[left - lo] <= buffer[right - lo])
    if (hasBoth) {
      const a = buffer[left - lo], b = buffer[right - lo]
      counts.comparisons++
      emit(5, `So sánh ${a} với ${b}; bằng nhau thì lấy bên trái.`, { ...state, left, right })
    }
    const source = takeLeft ? left++ : right++
    array[k] = buffer[source - lo]
    counts.writes++
    emit(6, `Ghi ${array[k]} từ bộ đệm vào ô ${k}.`, { ...state, written: k, source })
  }
}

function partition({ array, counts, emit, visit, placed }, lo, hi) {
  const pivot = array[hi]
  let boundary = lo
  const state = { pivot, pivotIndex: hi }
  function swap(a, b) {
    if (a === b) return
    ;[array[a], array[b]] = [array[b], array[a]]
    counts.swaps++
    counts.writes += 2
    return Object.freeze([a, b])
  }
  emit(2, `Chọn chốt ${pivot} ở ô ${hi}.`, { ...state, boundary })
  for (let scan = lo; scan < hi; scan++) {
    counts.comparisons++
    emit(3, `So sánh ${array[scan]} với chốt ${pivot}.`, { ...state, scan, boundary })
    if (array[scan] < pivot) {
      const swapped = swap(boundary++, scan)
      emit(4, swapped ? `Đổi chỗ ô ${swapped.join(' và ')}.` : 'Giá trị nhỏ đã ở đúng vùng.', { ...state, scan, boundary, swapped })
    }
  }
  const swapped = swap(boundary, hi)
  placed.add(boundary)
  emit(5, `Chốt ${pivot} đã ở vị trí cuối cùng ${boundary}.`, { pivot, pivotIndex: boundary, boundary, swapped })
  emit(6, 'Sắp xếp đệ quy hai đoạn ngoài chốt.', { boundary })
  visit(lo, boundary - 1)
  visit(boundary + 1, hi)
}

export const generateMergeSortSteps = (input, observe) => trace(input, mergeSortStepLimit, merge, observe)
export const generateQuickSortSteps = (input, observe) => trace(input, quickSortStepLimit, partition, observe)

export const divideSortLessons = Object.freeze({
  'merge-sort': Object.freeze({ code: mergeCode, generate: generateMergeSortSteps, sample }),
  'quick-sort': Object.freeze({ code: quickCode, generate: generateQuickSortSteps, sample }),
})
