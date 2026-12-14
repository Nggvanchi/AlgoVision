import { validateSortValues } from './divideSort.js'
import { assertWithinStepLimit } from './stepLimit.js'

export const maxCountingRange = 64
const COUNT = { init: 1, count: 2, prefix: 3, place: 4, finish: 5 }
const RADIX = { init: 1, pass: 2, distribute: 3, collect: 4, finish: 5 }
const SHELL = { init: 1, gap: 2, take: 3, compare: 4, shift: 5, place: 6, finish: 7 }

const code = {
  'counting-sort': Object.freeze([
    'Find minimum and maximum; allocate arrays for the offset range',
    'Read each item and increment frequency[item.value - minimum]',
    'Compute inclusive cumulative counts from left to right',
    'Scan input right to left; decrement the count and write the item at that position',
    'Return the stable output',
  ]),
  'radix-sort': Object.freeze([
    'Shift each key by -min(0, minimum); start at the units digit',
    'Start a pass with ten empty FIFO buckets',
    'Read the digit of each key and append the item to its bucket',
    'Collect buckets from digit 0 to 9, preserving order in each bucket',
    'Return the array after the most significant digit pass',
  ]),
  'shell-sort': Object.freeze([
    'Start gap at floor(length / 2)',
    'Visit each residue class using the current gap',
    'Hold the next item as the insertion key',
    'Compare the key with the item one gap to its left',
    'Move a larger item right by one gap',
    'Write the held key into the open slot',
    'Return the array after the gap 1 pass',
  ]),
}

const copy = items => Object.freeze([...items])
const samples = {
  'counting-sort': copy([3, -2, 0, 3, -2, 1]),
  'radix-sort': copy([170, -45, 75, -90, 0, 170, 2, -45]),
  'shell-sort': copy([8, -3, 8, 2, 0, -5, 7, 1]),
}
export const advancedSortLessons = Object.freeze(Object.fromEntries(Object.keys(code).map(kind => [kind, Object.freeze({
  code: code[kind], sample: samples[kind], generate: values => generateAdvancedSortSteps(kind, values),
})])))

function stats(values) {
  validateSortValues(values)
  const min = values.length ? Math.min(...values) : 0, max = values.length ? Math.max(...values) : 0
  return { n: values.length, min, range: values.length ? max - min + 1 : 0, radixMax: max - Math.min(0, min) }
}

function plan(kind, values) {
  const { n, min, range, radixMax } = stats(values)
  const gaps = [], places = []
  if (kind === 'counting-sort') {
    if (range > maxCountingRange) throw new RangeError('Counting Sort cần miền giá trị tối đa 64 ô (lớn nhất − nhỏ nhất + 1).')
    // Initial/final snapshots, one per count, cumulative slot and output write.
    return { min, range, limit: 2 + 2 * n + range }
  }
  if (kind === 'radix-sort') {
    for (let place = 1; n && place <= Math.max(1, radixMax); place *= 10) places.push(place)
    // Each digit pass starts once and emits one placement per item in each direction.
    return { offset: Math.max(0, -min), places, limit: 2 + places.length * (1 + 2 * n) }
  }
  if (kind !== 'shell-sort') throw new RangeError('Thuật toán sắp xếp không hợp lệ.')
  let limit = 2
  for (let gap = Math.floor(n / 2); gap >= 1; gap = Math.floor(gap / 2)) {
    gaps.push(gap)
    // Each insertion takes and returns the key, with at most two steps per gap hop.
    limit += 1 + (n - gap) * (2 + 2 * Math.floor((n - 1) / gap))
  }
  return { gaps, limit }
}

export function advancedSortStepLimit(kind, values) { return plan(kind, values).limit }

function counting(items, { min, range }, emit, counters) {
  const frequency = Array(range).fill(0), cumulative = Array(range).fill(null)
  const output = Array(items.length).fill(null)
  const record = (phase, line, message, state = {}) => emit(phase, line, message, {
    items, min, frequency: copy(frequency), cumulative: copy(cumulative), output: copy(output), ...state,
  })
  record('init', COUNT.init, range
    ? `Dùng khóa lệch giá trị nhỏ nhất ${min} để đánh số ${range} ô đếm từ 0.` : 'Mảng rỗng có miền giá trị rỗng.')
  for (const [index, item] of items.entries()) {
    const bucket = item.value - min
    counters.reads++
    counters.counts++
    frequency[bucket]++
    record('count', COUNT.count, `Đọc ${item.value} ở vị trí ${index} và tăng tần suất lên ${frequency[bucket]}.`,
      { activeIndex: index, bucket })
  }
  let sum = 0
  for (const [bucket, count] of frequency.entries()) {
    cumulative[bucket] = sum += count
    counters.prefixes++
    record('prefix', COUNT.prefix, `Có ${sum} phần tử không lớn hơn ${min + bucket}.`, { bucket })
  }
  const ends = [...cumulative]
  for (let index = items.length - 1; index >= 0; index--) {
    const item = items[index], bucket = item.value - min
    const destination = --ends[bucket]
    output[destination] = item
    counters.reads++
    counters.writes++
    record('place', COUNT.place, `Đọc từ phải sang trái, đặt ${item.value} vào ô ${destination}.`,
      { activeIndex: index, bucket, destination })
  }
  record('finish', COUNT.finish, 'Hoàn tất. Các phần tử bằng nhau giữ thứ tự ban đầu.', { items: copy(output), finished: true })
}

export const radixDigit = (key, place) => Math.floor(key / place) % 10

function radix(initial, { offset, places }, emit, counters) {
  let items = initial, output = [], buckets = [], pass = 0, place = 1
  const record = (phase, line, message, state = {}) => emit(phase, line, message, {
    items, offset, place, pass, output: copy(output), buckets: copy(buckets.map(copy)), ...state,
  })
  record('init', RADIX.init, `Cộng ${offset} vào mọi khóa để lấy chữ số không âm. Giá trị gốc được giữ nguyên.`)
  for (place of places) {
    counters.passes = ++pass
    buckets = Array.from({ length: 10 }, () => [])
    output = []
    record('pass', RADIX.pass, `Lượt ${pass}: xét chữ số hàng ${place}.`)
    for (const [index, item] of items.entries()) {
      const digit = radixDigit(item.value + offset, place)
      counters.reads++
      counters.digitReads++
      counters.bucketWrites++
      buckets[digit].push(item)
      record('distribute', RADIX.distribute, `Đọc chữ số ${digit} của khóa ${item.value + offset} và thêm vào cuối xô ${digit}.`,
        { activeIndex: index, bucket: digit })
    }
    for (const [digit, bucket] of buckets.entries()) {
      for (const item of bucket) {
        counters.bucketReads++
        counters.writes++
        output.push(item)
        record('collect', RADIX.collect, `Lấy ${item.value} theo thứ tự vào xô ${digit} và ghi vào ô ${output.length - 1}.`,
          { bucket: digit, destination: output.length - 1 })
      }
    }
    items = copy(output)
  }
  record('finish', RADIX.finish, 'Hoàn tất. Thu xô theo FIFO giữ thứ tự của các phần tử bằng nhau.', { finished: true })
}

function shell(initial, { gaps }, emit, counters) {
  const items = [...initial]
  let gap = gaps[0] ?? 0, held = null
  const record = (phase, line, message, state = {}) => emit(phase, line, message, {
    items: copy(items), gap, held, ...state,
  })
  record('init', SHELL.init, gap ? `Bắt đầu với khoảng cách ${gap}.` : 'Mảng có ít hơn hai phần tử nên không cần chèn.')
  for (gap of gaps) {
    counters.passes++
    record('gap', SHELL.gap, `Gap ${gap}: chèn trong từng nhóm chỉ số có cùng số dư khi chia cho ${gap}.`)
    for (let index = gap; index < items.length; index++) {
      held = items[index]
      items[index] = null
      counters.reads++
      let slot = index
      record('take', SHELL.take, `Giữ khóa ${held.value} từ ô ${index} để chèn trong nhóm ${index % gap}.`, { activeIndex: slot })
      while (slot >= gap) {
        const previous = slot - gap, candidate = items[previous]
        counters.reads++
        counters.comparisons++
        record('compare', SHELL.compare, `So sánh ${candidate.value} ở ô ${previous} với khóa ${held.value}.`,
          { activeIndex: previous, destination: slot })
        if (candidate.value <= held.value) break
        items[slot] = candidate
        items[previous] = null
        counters.shifts++
        counters.writes++
        record('shift', SHELL.shift, `Dịch ${candidate.value} từ ô ${previous} sang ô ${slot}.`, { destination: slot })
        slot = previous
      }
      items[slot] = held
      held = null
      counters.writes++
      record('place', SHELL.place, `Ghi khóa vào ô ${slot}.`, { destination: slot })
    }
  }
  record('finish', SHELL.finish, 'Hoàn tất. Các lần dịch qua nhiều ô có thể đổi thứ tự của phần tử bằng nhau.', { finished: true })
}

export function generateAdvancedSortSteps(kind, values) {
  const options = plan(kind, values)
  const initial = copy(values.map((value, id) => Object.freeze({ value, id })))
  const steps = []
  function emit(phase, pseudocodeLine, message, state) {
    assertWithinStepLimit(steps, options.limit - 1, kind)
    steps.push(Object.freeze({ kind, advancedSort: true, phase, pseudocodeLine, message, finished: false,
      counters: Object.freeze({ ...counters }), ...state }))
  }
  const counters = kind === 'counting-sort' ? { reads: 0, counts: 0, prefixes: 0, writes: 0 }
    : kind === 'radix-sort' ? { passes: 0, reads: 0, digitReads: 0, bucketWrites: 0, bucketReads: 0, writes: 0 }
      : { passes: 0, reads: 0, comparisons: 0, shifts: 0, writes: 0 }
  if (kind === 'counting-sort') counting(initial, options, emit, counters)
  else if (kind === 'radix-sort') radix(initial, options, emit, counters)
  else shell(initial, options, emit, counters)
  return copy(steps)
}
