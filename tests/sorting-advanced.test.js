import test from 'node:test'
import assert from 'node:assert/strict'
import { divideSortLessons, generateMergeSortSteps, generateQuickSortSteps, mergeSortStepLimit, quickSortStepLimit } from '../src/algorithms/divideSort.js'
import { deepFreeze } from './helpers/deep-freeze.js'
import { advancedSortLessons, advancedSortStepLimit, generateAdvancedSortSteps, maxCountingRange } from '../src/algorithms/advancedSort.js'

// divide-sort
function assertFrozen(value) {
  if (value && typeof value === 'object') {
    assert(Object.isFrozen(value))
    for (const child of Object.values(value)) assertFrozen(child)
  }
}

const cases = [
  ['merge-sort', mergeSortStepLimit],
  ['quick-sort', quickSortStepLimit],
]
for (const [id, limit] of cases) {
  test(`${id}: bounded immutable snapshots, ordered output and valid code lines`, () => {
    const { generate, code, sample } = divideSortLessons[id]
    const inputs = [[], [-999], sample, [-999, 0, 999, 0], Array(12).fill(0), Array.from({ length: 12 }, (_, i) => 12 - i)]
    for (let size = 0; size <= 5; size++) {
      for (let mask = 0; mask < 3 ** size; mask++) {
        inputs.push(Array.from({ length: size }, (_, index) => Math.floor(mask / 3 ** index) % 3 - 1))
      }
    }
    for (const input of inputs) {
      const trace = generate(deepFreeze(input))
      assert(trace.length <= limit(input.length))
      assertFrozen(trace)
      assert.deepEqual(trace[0].array, input)
      assert.deepEqual(trace.at(-1).array, input.toSorted((a, b) => a - b))
      assert.deepEqual(trace.at(-1).stack, [])
      assert.deepEqual(trace.filter(step => step.finished), [trace.at(-1)])
      for (const step of trace) assert(step.pseudocodeLine === null || (step.pseudocodeLine > 0 && step.pseudocodeLine <= code.length))
    }
  })
}

test('Merge and Quick Sort reject invalid data before tracing', () => {
  for (const [id] of cases) {
    for (const input of [null, '1,2', [NaN], [Infinity], [1000], ['2'], [2.2], new Array(1), Array(13).fill(1)]) {
      assert.throws(() => divideSortLessons[id].generate(input), RangeError, `${id}: invalid input`)
    }
  }
})

test('Merge Sort: merge transitions, stable ties and separate copy/write counts', () => {
  const input = [2, 4, 1, 2]
  const steps = generateMergeSortSteps(input)
  const root = steps.filter(step => step.buffer && step.stack.length === 1)
  assert.deepEqual(root[0].buffer, input)
  assert.deepEqual(root[0].stack, [[0, 3]])
  assert.deepEqual(root.filter(step => step.pseudocodeLine === 5).map(({ left, right }) => [left, right]), [[0, 2], [0, 3], [1, 3]])
  const writes = root.filter(step => step.pseudocodeLine === 6)
  assert.deepEqual(writes.map(step => [step.source, step.written]), [[2, 0], [0, 1], [3, 2], [1, 3]])
  assert.deepEqual(writes.map(step => step.array), [[1, 4, 1, 2], [1, 2, 1, 2], [1, 2, 2, 2], [1, 2, 2, 4]])
  const { comparisons, swaps, writes: arrayWrites, bufferWrites } = steps.at(-1)
  assert.deepEqual([comparisons, swaps, arrayWrites, bufferWrites], [5, 0, 8, 8])
  assert.equal(steps.length, mergeSortStepLimit(4))
})

test('Quick Sort: Lomuto partition preserves multiset, fixes pivots and counts only real swaps', () => {
  const input = [5, 2, 3, 1, 3]
  const trace = generateQuickSortSteps(input)
  const roots = trace.filter(step => step.stack.length === 1)
  assert.deepEqual(roots.filter(step => step.pseudocodeLine === 3).map(({ scan, boundary }) => [scan, boundary]), [[0, 0], [1, 0], [2, 1], [3, 1]])
  const partition = roots.find(step => step.pseudocodeLine === 5)
  assert.deepEqual(partition.array, [2, 1, 3, 5, 3])
  assert.equal(partition.pivotIndex, 2)
  assert.equal(partition.swaps, 3)
  assert.equal(partition.writes, 6)
  for (const step of trace) {
    assert.deepEqual(step.array.toSorted((a, b) => a - b), [1, 2, 3, 3, 5])
    assert.equal(step.writes, step.swaps * 2)
    if (step.pseudocodeLine !== 5) continue
    const [lo, hi] = step.stack.at(-1)
    assert(step.array.slice(lo, step.pivotIndex).every(value => value < step.pivot))
    assert(step.array.slice(step.pivotIndex + 1, hi + 1).every(value => value >= step.pivot))
  }
  const worst = generateQuickSortSteps(Array.from({ length: 12 }, (_, i) => i))
  assert.equal(worst.at(-1).comparisons, 66)
  assert.equal(worst.at(-1).swaps, 0)
  assert.equal(worst.length, quickSortStepLimit(12))
})

// advanced-sort
const sorts = Object.keys(advancedSortLessons)
const valuesOf = items => items.map(item => item.value)
const idsOf = items => items.map(item => item.id)

function check(input, kind) {
  const trace = generateAdvancedSortSteps(kind, Object.freeze(input))
  const result = trace.at(-1)
  const reference = input.map((value, id) => ({ value, id })).sort((a, b) => a.value - b.value || a.id - b.id)
  assert.deepEqual(valuesOf(result.items), valuesOf(reference))
  assert.deepEqual(idsOf(result.items).sort((a, b) => a - b), input.map((_, id) => id))
  if (kind !== 'shell-sort') assert.deepEqual(idsOf(result.items), idsOf(reference))
  assert(trace.length <= advancedSortStepLimit(kind, input))
  for (const [index, step] of trace.entries()) {
    assert.equal(step.finished, index === trace.length - 1)
    assert(step.pseudocodeLine > 0 && step.pseudocodeLine <= advancedSortLessons[kind].code.length)
    assert(Object.isFrozen(step) && Object.isFrozen(step.items) && Object.isFrozen(step.counters))
    assert(step.items.filter(Boolean).every(Object.isFrozen))
    if (kind === 'shell-sort') {
      const live = [...step.items.filter(Boolean), ...(step.held ? [step.held] : [])]
      assert.deepEqual(idsOf(live).sort((a, b) => a - b), input.map((_, id) => id))
    }
    for (const [name, count] of Object.entries(step.counters)) {
      assert(Number.isInteger(count) && count >= (trace[index - 1]?.counters[name] ?? 0))
    }
  }
}

test('Advanced sorts match an independent numeric and stable-ID oracle over 1,000 arrays', () => {
  const cases = [[], [0], [2, 2, 1, 3], [1, 2, 3], [3, 2, 1], [0, 0, 0], [-999, -936, -999], [936, 999, 936]]
  let seed = 49141
  const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 12
  for (let i = cases.length; i < 1000; i++) {
    const base = next() % 1935 - 999
    cases.push(Array.from({ length: next() % 13 }, () => base + next() % 64))
  }
  for (const input of cases) for (const kind of sorts) check(input, kind)
  for (const input of [[999, -999, 0, -999], [-999, -1, 1, 999, 12, -12]]) {
    check(input, 'radix-sort')
    check(input, 'shell-sort')
  }
})

test('Counting trace has exact frequencies, cumulative counts, slots and write order at the maximum range', () => {
  const input = [-32, 0, 31, -32, 31]
  const trace = generateAdvancedSortSteps('counting-sort', input)
  const prefixes = trace.filter(step => step.phase === 'prefix')
  assert.equal(prefixes.length, maxCountingRange)
  for (const step of prefixes) assert.equal(step.cumulative[step.bucket], input.filter(value => value <= step.bucket - 32).length)
  const placements = trace.filter(step => step.phase === 'place')
  assert.deepEqual(placements.map(step => step.destination), [4, 1, 3, 2, 0])
  assert.deepEqual(placements.map(step => step.output[step.destination].id), [4, 3, 2, 1, 0])
  assert.equal(trace.length, advancedSortStepLimit('counting-sort', input))
  assert.deepEqual(trace.at(-1).counters, { reads: 10, counts: 5, prefixes: 64, writes: 5 })
  assert(trace[0].frequency.every(value => value === 0) && trace[0].output.every(value => value === null))
  assert.throws(() => { prefixes[0].cumulative[0] = 99 }, TypeError)
})

test('Radix digit passes distribute and collect in FIFO order without using Array.sort', () => {
  const input = [999, -999, 0, 23, -999, -12]
  const nativeSort = Array.prototype.sort
  let trace
  try {
    Array.prototype.sort = () => { throw new Error('Array.sort is not part of radix') }
    trace = generateAdvancedSortSteps('radix-sort', input)
  } finally {
    Array.prototype.sort = nativeSort
  }
  const passes = trace.filter(step => step.phase === 'pass')
  assert.deepEqual(passes.map(step => step.place), [1, 10, 100, 1000])
  assert.equal(trace[0].offset, 999)
  for (const pass of passes) {
    const distribution = trace.filter(step => step.place === pass.place && step.phase === 'distribute')
    const collection = trace.filter(step => step.place === pass.place && step.phase === 'collect')
    const digits = distribution.at(-1).buckets
    for (const [digit, bucket] of digits.entries()) {
      assert.deepEqual(idsOf(bucket), idsOf(pass.items.filter(item => Math.floor((item.value + 999) / pass.place) % 10 === digit)))
    }
    assert.deepEqual(idsOf(collection.at(-1).output), idsOf(digits.flat()))
  }
  assert.equal(trace.length, advancedSortStepLimit('radix-sort', input))
  assert.deepEqual(trace.at(-1).counters, { passes: 4, reads: 24, digitReads: 24, bucketWrites: 24, bucketReads: 24, writes: 24 })
  assert(passes.every(step => step.buckets.every(bucket => Object.isFrozen(bucket) && bucket.length === 0)))
  assert.equal(generateAdvancedSortSteps('radix-sort', [0, 0]).at(-1).counters.passes, 1)
})

test('Shell follows halving gaps, shifts within groups and exposes a concrete stability counterexample', () => {
  const input = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]
  const trace = generateAdvancedSortSteps('shell-sort', input)
  assert.deepEqual(trace.filter(step => step.phase === 'gap').map(step => step.gap), [6, 3, 1])
  for (const [index, step] of trace.entries()) {
    if (step.phase === 'shift') {
      const compare = trace[index - 1]
      assert.equal(step.destination - compare.activeIndex, step.gap)
      assert.equal(step.items[step.destination], compare.items[compare.activeIndex])
      assert.equal(step.items[compare.activeIndex], null)
    }
  }
  const counted = phase => trace.filter(step => step.phase === phase).length
  const final = trace.at(-1)
  assert.equal(final.counters.comparisons, counted('compare'))
  assert.equal(final.counters.reads, counted('compare') + counted('take'))
  assert.equal(final.counters.writes, counted('shift') + counted('place'))
  const equal = generateAdvancedSortSteps('shell-sort', [2, 2, 1, 3]).at(-1)
  assert.deepEqual(idsOf(equal.items), [2, 1, 0, 3])
})

test('Sorting validates width, safe signed integers, count-table size and singleton limits', () => {
  for (const kind of sorts) {
    for (const bad of [null, [Number.MAX_SAFE_INTEGER + 1], [1.2], [1000], [Infinity], [NaN], ['0'], Array(13).fill(0), Array(1)]) {
      assert.throws(() => generateAdvancedSortSteps(kind, bad), RangeError)
    }
    assert.equal(generateAdvancedSortSteps(kind, []).at(-1).items.length, 0)
    assert.deepEqual(valuesOf(generateAdvancedSortSteps(kind, [-999]).at(-1).items), [-999])
  }
  assert.throws(() => advancedSortStepLimit('counting-sort', [0, maxCountingRange]), RangeError)
  assert.throws(() => generateAdvancedSortSteps('counting-sort', [-999, 999]), RangeError)
  assert.throws(() => generateAdvancedSortSteps('bogus', []), RangeError)
})
