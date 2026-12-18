import test from 'node:test'
import assert from 'node:assert/strict'
import { deepFreeze } from './helpers/deep-freeze.js'
import * as linearSearchModule from '../src/algorithms/linearSearch.js'
import * as binarySearchModule from '../src/algorithms/binarySearch.js'
import * as binaryModule from '../src/algorithms/binarySearch.js'
import { generateBinarySearchSteps } from '../src/algorithms/binarySearch.js'
import { advancedSearchLessons, advancedSearchStepLimit, generateAdvancedSearchSteps } from '../src/algorithms/advancedSearch.js'

// Searching.
{
  // Namespace import: thiếu một export chỉ ra undefined và làm đỏ đúng test liên quan,
  // thay vì làm cả file không nạp được.



  const { generateLinearSearchSteps, linearSearchPseudocode } = linearSearchModule
  const { generateBinarySearchSteps, binarySearchPseudocode } = binarySearchModule

  // Tập dữ liệu nhỏ nhưng đủ phủ: rỗng, 1 phần tử, chẵn/lẻ, có trùng lặp.
  const arrays = [
    [],
    [42],
    [10, 20],
    [10, 20, 30],
    [10, 20, 20, 20, 50],
    [10, 20, 30, 40, 50, 60, 70, 80, 90],
    [5, 15, 25, 35, 45, 55, 65, 75, 85, 95, 100, 100],
  ]

  function getTargets(numbers) {
    return [...new Set([...numbers, 0, 1, 33, 99, 101])]
  }

  test('Linear Search sinh bước: kết quả là vị trí xuất hiện đầu tiên', () => {
    for (const numbers of arrays) {
      for (const target of getTargets(numbers)) {
        const steps = generateLinearSearchSteps(numbers, target)
        const lastStep = steps.at(-1)
        const expectedIndex = numbers.indexOf(target)

        assert.equal(lastStep.finished, true)
        assert.equal(lastStep.foundIndex, expectedIndex, `${numbers} / ${target}`)
        assert.equal(
          lastStep.comparisons,
          expectedIndex === -1 ? numbers.length : expectedIndex + 1,
        )
        assert.equal(steps.filter((step) => step.finished).length, 1)
      }
    }
  })

  test('Binary Search sinh bước: tìm đúng giá trị và không quá floor(log2 n) + 1 phép so sánh', () => {
    for (const numbers of arrays) {
      for (const target of getTargets(numbers)) {
        const steps = generateBinarySearchSteps(numbers, target)
        const lastStep = steps.at(-1)
        const maxComparisons =
          numbers.length === 0 ? 0 : Math.floor(Math.log2(numbers.length)) + 1

        assert.equal(lastStep.finished, true)

        if (numbers.includes(target)) {
          assert.equal(numbers[lastStep.foundIndex], target, `${numbers} / ${target}`)
        } else {
          assert.equal(lastStep.foundIndex, -1)
        }

        assert.ok(lastStep.comparisons <= maxComparisons)
        assert.equal(steps.filter((step) => step.finished).length, 1)
      }
    }
  })

  // Giai đoạn 6: mỗi bước ứng với một thao tác mã giả, không còn "mỗi bước = một phép so sánh".
  // Bất biến thay thế chặt hơn: biết chính xác bước nào được phép không tăng comparisons.
  // Tổng số phép so sánh vẫn được kiểm tra ở hai test "sinh bước" phía trên.
  test('comparisons tăng đúng 1 ở mỗi bước, trừ bước kết luận "không tìm thấy"', () => {
    for (const generate of [generateLinearSearchSteps, generateBinarySearchSteps]) {
      for (const numbers of arrays) {
        for (const target of getTargets(numbers)) {
          const steps = generate(numbers, target)
          const label = `${generate.name} [${numbers}] / ${target}`

          assert.equal(steps[0].comparisons, 0, label)

          steps.slice(1).forEach((step, offset) => {
            const increase = step.comparisons - steps[offset].comparisons
            const isNotFoundConclusion = step.finished && step.foundIndex === -1

            assert.equal(increase, isNotFoundConclusion ? 0 : 1, `${label}, bước ${offset + 1}`)
          })
        }
      }
    }
  })

  test('mảng rỗng: kết thúc ngay với 0 phép so sánh', () => {
    for (const generate of [generateLinearSearchSteps, generateBinarySearchSteps]) {
      const steps = generate([], 10)

      assert.equal(steps.length, 2)
      assert.equal(steps.at(-1).comparisons, 0)
      assert.equal(steps.at(-1).foundIndex, -1)
      assert.equal(steps.at(-1).message, 'Không tìm thấy 10 trong mảng.')
    }
  })

  test('thông báo kết quả dùng mục tiêu đã chốt khi sinh bước', () => {
    const numbers = [10, 20, 30]

    assert.equal(
      generateLinearSearchSteps(numbers, 30).at(-1).message,
      'Đã tìm thấy 30 tại vị trí 3.',
    )
    assert.equal(
      generateBinarySearchSteps(numbers, 25).at(-1).message,
      'Không tìm thấy 25 trong mảng.',
    )
  })

  test('sinh bước không làm thay đổi mảng đầu vào', () => {
    const numbers = [10, 20, 30]

    generateLinearSearchSteps(numbers, 20)
    generateBinarySearchSteps(numbers, 20)

    assert.deepEqual(numbers, [10, 20, 30])
  })

  const oneToNine = [10, 20, 30, 40, 50, 60, 70, 80, 90]

  test('Linear Search: lần so sánh cuối là bước riêng, kết luận "không tìm thấy" ở bước sau', () => {
    const steps = generateLinearSearchSteps(oneToNine, 95)
    const lastComparison = steps.at(-2)
    const conclusion = steps.at(-1)

    assert.equal(steps.length, oneToNine.length + 2)
    assert.equal(lastComparison.finished, false)
    assert.equal(lastComparison.comparisons, 9)
    assert.equal(conclusion.finished, true)
    assert.equal(conclusion.foundIndex, -1)
    assert.equal(conclusion.comparisons, 9)
  })

  test('Binary Search: lần cập nhật phạm vi cuối là bước riêng, kết luận ở bước sau', () => {
    const steps = generateBinarySearchSteps(oneToNine, 95)
    const lastUpdate = steps.at(-2)
    const conclusion = steps.at(-1)

    // 90 < 95 nên left = mid + 1 = 9 > right = 8: phạm vi rỗng nhưng chưa kết luận.
    assert.deepEqual(
      { mid: lastUpdate.mid, left: lastUpdate.left, right: lastUpdate.right },
      { mid: 8, left: 9, right: 8 },
    )
    assert.equal(lastUpdate.finished, false)
    assert.equal(lastUpdate.comparisons, 4)
    assert.equal(conclusion.finished, true)
    assert.equal(conclusion.foundIndex, -1)
    assert.equal(conclusion.comparisons, 4)
  })

  test('Binary Search: mảng một phần tử không chứa mục tiêu có bước cập nhật trước kết luận', () => {
    const steps = generateBinarySearchSteps([42], 99)

    assert.equal(steps.length, 3)
    assert.deepEqual(
      { left: steps[1].left, right: steps[1].right, finished: steps[1].finished },
      { left: 1, right: 0, finished: false },
    )
    assert.equal(steps[2].finished, true)
    assert.equal(steps[2].comparisons, 1)
  })

  // --- D: dữ liệu bước thay cho việc đọc số trong message ---

  function forEachSearchCase(run) {
    for (const generate of [generateLinearSearchSteps, generateBinarySearchSteps]) {
      for (const numbers of arrays) {
        for (const target of getTargets(numbers)) {
          run({ generate, numbers, target, steps: generate(numbers, target) })
        }
      }
    }
  }

  test('mọi bước tìm kiếm đều lưu target đã chốt', () => {
    forEachSearchCase(({ target, steps }) => {
      steps.forEach((step) => assert.equal(step.target, target))
    })
  })

  test('bước so sánh lưu currentIndex và currentValue của phần tử vừa so sánh', () => {
    forEachSearchCase(({ generate, numbers, target, steps }) => {
      steps.forEach((step, index) => {
        const label = `${generate.name} [${numbers}] / ${target}, bước ${index}`
        const isComparison = index > 0 && step.comparisons > steps[index - 1].comparisons

        if (!isComparison) {
          // Bước 0 và bước kết luận "không tìm thấy" không xét phần tử nào.
          assert.equal(step.currentIndex, null, label)
          assert.equal(step.currentValue, null, label)
          return
        }

        const expectedIndex =
          generate === generateBinarySearchSteps ? step.mid : step.comparisons - 1

        assert.equal(step.currentIndex, expectedIndex, label)
        assert.equal(step.currentValue, numbers[expectedIndex], label)
      })
    })
  })

  test('Linear Search: currentIndex là phần tử vừa so sánh, index giữ nghĩa con trỏ kế tiếp', () => {
    const step = generateLinearSearchSteps(oneToNine, 80)[1]

    assert.equal(step.currentIndex, 0)
    assert.equal(step.currentValue, 10)
    assert.equal(step.index, 1)
  })

  test('Binary Search [10..90] tìm 95: bước áp chót xét A[8] = 90', () => {
    const steps = generateBinarySearchSteps(oneToNine, 95)

    assert.equal(steps.at(-2).currentIndex, 8)
    assert.equal(steps.at(-2).currentValue, 90)
    assert.equal(steps.at(-1).currentIndex, null)
  })

  // --- pseudocodeLine: mỗi bước trỏ đúng một dòng mã giả ---

  function getSearchLineText(lines, step) {
    return lines[step.pseudocodeLine - 1]?.trim()
  }

  function getExpectedSearchLine(generate, step) {
    const binary = generate === generateBinarySearchSteps

    if (step.finished && step.foundIndex === -1) return 'return -1'
    if (step.finished) return binary ? 'return mid' : 'return i'
    if (!binary) return 'if A[i] == target'

    return step.currentValue < step.target ? 'left = mid + 1' : 'right = mid - 1'
  }

  test('bước tìm kiếm trỏ đúng dòng mã giả theo nhánh thực tế', () => {
    forEachSearchCase(({ generate, numbers, target, steps }) => {
      const lines = generate === generateBinarySearchSteps ? binarySearchPseudocode : linearSearchPseudocode

      assert.equal(steps[0].pseudocodeLine, null)

      steps.slice(1).forEach((step, offset) => {
        assert.equal(
          getSearchLineText(lines, step),
          getExpectedSearchLine(generate, step),
          `${generate.name} [${numbers}] / ${target}, bước ${offset + 1}`,
        )
      })
    })
  })

  test('Binary Search [42] tìm 99: 42 < 99 nên bước so sánh trỏ dòng 7, kết luận dòng 10', () => {
    const steps = generateBinarySearchSteps([42], 99)

    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 7, 10])
    assert.equal(getSearchLineText(binarySearchPseudocode, steps[1]), 'left = mid + 1')
  })

  test('Binary Search [10..90] tìm 95: bước áp chót dòng 7, bước cuối dòng 10 và không tăng comparisons', () => {
    const steps = generateBinarySearchSteps(oneToNine, 95)

    assert.equal(steps.at(-2).pseudocodeLine, 7)
    assert.equal(steps.at(-2).currentIndex, 8)
    assert.equal(steps.at(-1).pseudocodeLine, 10)
    assert.equal(steps.at(-1).comparisons, steps.at(-2).comparisons)
  })

  test('Linear Search [10..90] tìm 95: lần so sánh cuối dòng 2, kết luận dòng 4', () => {
    const steps = generateLinearSearchSteps(oneToNine, 95)

    assert.equal(steps.at(-2).pseudocodeLine, 2)
    assert.equal(steps.at(-2).currentValue, 90)
    assert.equal(steps.at(-1).pseudocodeLine, 4)
  })

  test('linearSearch.js và binarySearch.js export mảng mã giả', () => {
    for (const [name, lines, length] of [
      ['linearSearchPseudocode', linearSearchPseudocode, 4],
      ['binarySearchPseudocode', binarySearchPseudocode, 10],
    ]) {
      assert.ok(Array.isArray(lines), `${name} phải là mảng`)
      assert.equal(lines.length, length, name)
      lines.forEach((line) => assert.ok(typeof line === 'string' && line.trim() !== '', name))
    }
  })

  function getSearchTrace(lines, steps) {
    return steps.map((step) => [step.pseudocodeLine, step.pseudocodeLine === null ? null : getSearchLineText(lines, step)])
  }

  test('Binary Search: nhánh tìm thấy trỏ dòng 5, nhánh A[mid] > target trỏ dòng 9', () => {
    // [10..90] tìm 20: mid = 4 (50 > 20) → right = mid - 1, rồi mid = 1 trúng.
    assert.deepEqual(getSearchTrace(binarySearchPseudocode, generateBinarySearchSteps(oneToNine, 20)), [
      [null, null],
      [9, 'right = mid - 1'],
      [5, 'return mid'],
    ])

    // [10..90] tìm 50: trúng ngay mid đầu tiên.
    assert.deepEqual(getSearchTrace(binarySearchPseudocode, generateBinarySearchSteps(oneToNine, 50)), [
      [null, null],
      [5, 'return mid'],
    ])
  })

  test('Linear Search: nhánh tìm thấy trỏ dòng 3', () => {
    assert.deepEqual(getSearchTrace(linearSearchPseudocode, generateLinearSearchSteps(oneToNine, 20)), [
      [null, null],
      [2, 'if A[i] == target'],
      [3, 'return i'],
    ])
  })

  test('mảng rỗng: bước 0 không tô dòng nào, bước kết luận trỏ return -1', () => {
    assert.deepEqual(getSearchTrace(linearSearchPseudocode, generateLinearSearchSteps([], 10)), [
      [null, null],
      [4, 'return -1'],
    ])
    assert.deepEqual(getSearchTrace(binarySearchPseudocode, generateBinarySearchSteps([], 10)), [
      [null, null],
      [10, 'return -1'],
    ])
  })

  // --- Message bước so sánh cuối khi phạm vi tìm kiếm đã hết ---

  test('Binary Search: bước so sánh làm phạm vi rỗng nêu left > right, không nói "Tiếp tục tìm"', () => {
    // Nhánh A[mid] < target (tìm 95) và nhánh A[mid] > target (tìm 5).
    for (const target of [95, 5]) {
      const steps = generateBinarySearchSteps(oneToNine, target)
      const lastComparison = steps.at(-2)

      assert.ok(lastComparison.left > lastComparison.right)
      assert.doesNotMatch(lastComparison.message, /Tiếp tục tìm/, `tìm ${target}`)
      assert.match(lastComparison.message, /left > right/, `tìm ${target}`)
      assert.match(lastComparison.message, /phạm vi tìm kiếm đã rỗng/, `tìm ${target}`)

      // Các bước so sánh trước đó vẫn còn phạm vi nên giữ message cũ.
      steps.slice(1, -2).forEach((step) => {
        assert.match(step.message, /Tiếp tục tìm ở nửa bên (phải|trái)\.$/)
      })
    }
  })

  test('Linear Search: bước so sánh phần tử cuối nêu đã xét hết mảng, không nói "phần tử tiếp theo"', () => {
    const steps = generateLinearSearchSteps(oneToNine, 95)
    const lastComparison = steps.at(-2)

    assert.equal(lastComparison.currentIndex, oneToNine.length - 1)
    assert.doesNotMatch(lastComparison.message, /phần tử tiếp theo/)
    assert.match(lastComparison.message, /xét hết mảng/)

    steps.slice(1, -2).forEach((step) => {
      assert.match(step.message, /Chuyển sang phần tử tiếp theo\.$/)
    })
  })

  test('OP19-B: oracle full trace Linear Search trên mảng chưa sắp xếp và có trùng', () => {
    // Expected dò tay từ OP19-A; thứ tự cột không suy từ output generator.
    // index, currentIndex, currentValue, foundIndex, target, comparisons, finished, pseudocodeLine.
    const cases = [
      {
        numbers: [3, 1, 2], target: 2, foundIndex: 2, comparisons: 3, snapshots: 4,
        expected: [
          [0, null, null, -1, 2, 0, false, null],
          [1, 0, 3, -1, 2, 1, false, 2],
          [2, 1, 1, -1, 2, 2, false, 2],
          [2, 2, 2, 2, 2, 3, true, 3],
        ],
      },
      {
        numbers: [3, 1, 2], target: 9, foundIndex: -1, comparisons: 3, snapshots: 5,
        expected: [
          [0, null, null, -1, 9, 0, false, null],
          [1, 0, 3, -1, 9, 1, false, 2],
          [2, 1, 1, -1, 9, 2, false, 2],
          [3, 2, 2, -1, 9, 3, false, 2],
          [3, null, null, -1, 9, 3, true, 4],
        ],
      },
      {
        numbers: [5, 2, 2, 1], target: 2, foundIndex: 1, comparisons: 2, snapshots: 3,
        expected: [
          [0, null, null, -1, 2, 0, false, null],
          [1, 0, 5, -1, 2, 1, false, 2],
          [1, 1, 2, 1, 2, 2, true, 3],
        ],
      },
    ]

    for (const fixture of cases) {
      const numbers = deepFreeze([...fixture.numbers])
      const label = `[${fixture.numbers}]/${fixture.target}`
      const steps = generateLinearSearchSteps(numbers, fixture.target)

      assert.equal(steps.length, fixture.snapshots, `Oracle số bước ${label}`)
      assert.equal(steps.at(-1).foundIndex, fixture.foundIndex, `Oracle khớp đầu tiên ${label}`)
      assert.equal(steps.at(-1).comparisons, fixture.comparisons, `Oracle so sánh ${label}`)
      assert.deepEqual(
        steps.map(({ index, currentIndex, currentValue, foundIndex, target, comparisons, finished, pseudocodeLine }) =>
          [index, currentIndex, currentValue, foundIndex, target, comparisons, finished, pseudocodeLine]),
        fixture.expected,
        `Oracle full trace ${label}`,
      )
      assert.deepEqual(numbers, fixture.numbers, `Input không bị mutation ${label}`)
    }
  })

  test('OP20-B: oracle full trace độc lập O6/O7/O8', () => {
    const fields = ['index', 'mid', 'left', 'right', 'comparisons', 'foundIndex',
      'finished', 'target', 'currentIndex', 'currentValue', 'pseudocodeLine']
    const cases = [
      {
        id: 'O6', numbers: [1, 3], target: 2,
        expected: [
          [0, -1, 0, 1, 0, -1, false, 2, null, null, null],
          [0, 0, 1, 1, 1, -1, false, 2, 0, 1, 7],
          [0, 1, 1, 0, 2, -1, false, 2, 1, 3, 9],
          [0, 1, 1, 0, 2, -1, true, 2, null, null, 10],
        ],
      },
      {
        id: 'O7', numbers: [1, 2, 2, 2, 5], target: 2,
        expected: [
          [0, -1, 0, 4, 0, -1, false, 2, null, null, null],
          [0, 2, 0, 4, 1, 2, true, 2, 2, 2, 5],
        ],
      },
      {
        id: 'O8', numbers: [1, 2, 3, 4, 5, 6, 7, 8], target: 5,
        expected: [
          [0, -1, 0, 7, 0, -1, false, 5, null, null, null],
          [0, 3, 4, 7, 1, -1, false, 5, 3, 4, 7],
          [0, 5, 4, 4, 2, -1, false, 5, 5, 6, 9],
          [0, 4, 4, 4, 3, 4, true, 5, 4, 5, 5],
        ],
      },
    ]
    for (const { id, numbers, target, expected } of cases) {
      const input = deepFreeze([...numbers])
      const steps = generateBinarySearchSteps(input, target)
      assert.deepEqual(steps.map((step) => fields.map((field) => step[field])),
        expected, `${id}: trace Binary phải khớp oracle độc lập`)
      assert.deepEqual(input, numbers, `${id}: input không bị thay đổi`)
    }
  })
}

// Advanced search.
{
  const kinds = Object.keys(advancedSearchLessons)
  const run = generateAdvancedSearchSteps

  test('Advanced searches match an independent linear oracle and keep original indices', () => {
    let seed = 59321
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 12
    const cases = [[], [0], [1, 1, 1, 1], [-999, -999, 0, 999], [-100, -99, -98, -2, 500, 940]]
    for (let i = 0; i < 795; i++) {
      const base = random() % 1000 - 900
      cases.push(Array.from({ length: random() % 13 }, () => base + random() % (i % 2 ? 8 : 800)).sort((a, b) => a - b))
    }
    for (const values of cases) for (const kind of kinds) {
      for (const target of [-999, 0, 999, ...new Set(values)]) {
        const trace = run(kind, Object.freeze(values), target)
        const final = trace.at(-1)
        const first = values.findIndex(value => value === target)
        assert.equal(final.foundIndex === -1, first === -1)
        if (first >= 0) assert.equal(values[final.foundIndex], target)
        if (kind === 'jump-search') assert.equal(final.foundIndex, first)
        assert(trace.length <= advancedSearchStepLimit(kind, values.length))
        for (const [i, step] of trace.entries()) {
          assert.deepEqual(step.values, values)
          assert.equal(step.values, trace[0].values)
          assert.equal(step.finished, i === trace.length - 1)
          assert(Object.isFrozen(step) && Object.isFrozen(step.values))
          if (step.currentIndex !== null) {
            assert(step.low <= step.currentIndex && step.currentIndex <= step.high)
            assert(step.currentIndex >= 0 && step.currentIndex < values.length)
          }
          assert(step.reads >= (trace[i - 1]?.reads ?? 0))
          assert(step.comparisons >= (trace[i - 1]?.comparisons ?? 0))
        }
      }
    }
  })

  test('Jump clips its last block and draws the actual candidate and scan', () => {
    const trace = run('jump-search', [-5, -3, 0, 2, 6, 9, 12], 10)
    assert.deepEqual(trace.filter(step => step.phase === 'jump').map(step => step.currentIndex), [1, 3, 5, 6])
    assert.deepEqual(trace.filter(step => step.phase === 'scan').map(step => step.currentIndex), [6])
    assert.equal(trace.find(step => step.phase === 'block').low, 6)
    assert.equal(trace.at(-1).comparisons, 5)
    assert.equal(trace.at(-1).reads, 5)
    assert.equal(run('jump-search', [0], 0).at(-1).size, 1)
    assert.equal(run('jump-search', [], 0).at(-1).size, 0)
  })

  test('Interpolation guards its denominator, caches endpoints and strictly shrinks on misses', () => {
    const even = run('interpolation-search', [-8, -4, 0, 4, 8], 4)
    assert.equal(even.find(step => step.phase === 'probe').position, 3)
    assert.equal(even.at(-1).reads, 3)
    assert.equal(even.at(-1).comparisons, 3)
    const equal = run('interpolation-search', [4, 4, 4], 4)
    assert.equal(equal.find(step => step.phase === 'probe').position, 0)
    assert.equal(equal.at(-1).reads, 2)
    assert.equal(equal.at(-1).comparisons, 3)
    const outside = run('interpolation-search', [4, 4, 4], -1)
    assert.equal(outside.some(step => step.phase === 'probe'), false)
    assert.equal(outside.at(-1).comparisons, 1)
    const singleton = run('interpolation-search', [-1], -1).at(-1)
    assert.equal(singleton.reads, 1)
    assert.equal(singleton.foundIndex, 0)
    const skew = run('interpolation-search', [0, 1, 2, 3, 4, 5, 990], 5).filter(step => step.phase === 'probe')
    assert(skew.length > 1)
    for (let i = 1; i < skew.length; i++) assert(skew[i].high - skew[i].low < skew[i - 1].high - skew[i - 1].low)
  })

  test('Exponential phases reuse bounded Binary Search probes without shifting indices', () => {
    const values = [-9, -6, -4, 0, 1, 4, 5, 6, 9, 10, 11, 16]
    const trace = run('exponential-search', values, 16)
    assert.deepEqual(trace.filter(step => step.phase === 'expand').map(step => step.bound), [0, 1, 2, 4, 8])
    const range = trace.find(step => step.phase === 'binary-range')
    assert.deepEqual([range.low, range.high, range.bound], [9, 11, 16])
    const binarySteps = generateBinarySearchSteps(values, 16, { start: 9, end: 11 }).filter(step => step.currentIndex !== null)
    assert.deepEqual(trace.filter(step => step.phase === 'binary').map(step => step.currentIndex), binarySteps.map(step => step.currentIndex))
    const final = trace.at(-1)
    assert.equal(final.foundIndex, 11)
    assert.equal(final.reads, 7)
    assert.equal(final.comparisons, 7)
    assert.equal(run('exponential-search', values, -9).at(-1).reads, 1)
    assert.equal(run('exponential-search', [], 0).at(-1).reads, 0)
    assert.equal(run('exponential-search', [1, 2, 3], 4).at(-1).foundIndex, -1)
    assert.throws(() => generateBinarySearchSteps(values, 0, { start: 0, end: 12 }), RangeError)
  })

  test('Search validation rejects unsorted or unsafe input without mutating it', () => {
    for (const kind of kinds) {
      for (const input of [[1, 0], [0, 1000], [1.5], [Infinity], Array(1), Array(13).fill(0)]) {
        const copy = input.slice()
        assert.throws(() => run(kind, input, 0), RangeError)
        assert.deepEqual(input, copy)
      }
      assert.throws(() => run(kind, [0], Number.MAX_SAFE_INTEGER), RangeError)
      assert.throws(() => run(kind, [0], '0'), RangeError)
    }
    const input = [-2, 0, 5]
    const trace = run('jump-search', input, 0)
    input[1] = 66
    assert.equal(trace[0].values[1], 0)
    assert.throws(() => { trace.at(-1).values[1] = 3 }, TypeError)
    assert.throws(() => trace.push({}), TypeError)
  })
}

// Binary search step limit.
{
  // Giới hạn số bước: bước đầu + tối đa ⌊log2 n⌋ + 1 lần so sánh (mỗi lần một bước) + bước kết luận "không tìm thấy".
  test('giới hạn số bước Binary Search theo số dò tay: ⌊log2 n⌋ + 3, mảng rỗng 2', () => {
    const cases = [[0, 2], [1, 3], [2, 4], [3, 4], [7, 5], [8, 6], [12, 6], [1000, 12], [2 ** 20, 23]]
    for (const [length, expected] of cases) {
      assert.equal(binaryModule.binarySearchStepLimit(length), expected, `n = ${length}`)
    }
  })

  test('mọi n 0..300 × mọi target (gồm không có): số bước ≤ giới hạn, và có target đạt đúng giới hạn', () => {
    for (let length = 0; length <= 300; length++) {
      const numbers = Array.from({ length }, (_, index) => 2 * index)
      const limit = binaryModule.binarySearchStepLimit(length)
      let worst = 0
      for (let target = -1; target <= 2 * length; target++) {
        const count = binaryModule.generateBinarySearchSteps(numbers, target).length
        assert.ok(count <= limit, `n = ${length}, target ${target}: ${count} bước vượt giới hạn ${limit}`)
        worst = Math.max(worst, count)
      }
      assert.equal(worst, limit, `n = ${length}: số bước xấu nhất phải đúng bằng giới hạn`)
    }
  })
}
