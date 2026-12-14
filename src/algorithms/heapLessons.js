import { siftDown, siftUp } from '../structures/binaryHeap.js'
import { assertWithinStepLimit } from './stepLimit.js'

export const maxOrderedItems = 12
export const heapCode = Object.freeze([
  'for i from floor(n / 2) - 1 down to 0: siftDown(i)',
  'append(value); siftUp(last index)',
  'read the root; on extract, replace it with the last value',
  'compare parent and child; choose the higher-priority child',
  'swap the two positions and continue sifting',
  'swap the maximum with A[end - 1]; shrink the heap',
  'return the result',
])

export function validateTreeValues(values) {
  if (!Array.isArray(values) || values.length > maxOrderedItems ||
      Array.from(values).some(value => !Number.isInteger(value) || Math.abs(value) > 999)) {
    throw new RangeError('Nhập tối đa 12 số nguyên từ −999 đến 999.')
  }
}

export function generateHeapSteps(input, { mode = 'min', operation = 'build', value } = {}) {
  validateTreeValues(input)
  const sort = operation === 'sort'
  if (sort) mode = 'max'
  if (!['min', 'max'].includes(mode) || !['build', 'insert', 'extract', 'peek', 'sort'].includes(operation)) {
    throw new RangeError('Chế độ hoặc thao tác heap không hợp lệ.')
  }
  if (operation === 'insert') {
    validateTreeValues([value])
    if (input.length >= maxOrderedItems) throw new RangeError('Heap đã đủ 12 phần tử.')
  }

  const values = [...input], steps = []
  const compare = mode === 'min' ? (a, b) => a - b : (a, b) => b - a
  let end = values.length, result = null
  let comparisons = 0, reads = 0, writes = 0, swaps = 0
  const record = (pseudocodeLine, message, active = [], change = 'active', settled = false) => {
    // Twelve nodes, at most four levels plus one temporary AVL level.
    assertWithinStepLimit(steps, 511, 'heap trace')
    steps.push(Object.freeze({
      kind: sort ? 'heap-sort' : 'binary-heap', values: Object.freeze([...values]),
      active: Object.freeze(active), change, end, mode, result, comparisons, reads, writes, swaps,
      pseudocodeLine, message, settled,
    }))
  }
  const onCompare = (a, b) => {
    comparisons++
    reads += 2
    record(4, `So sánh giá trị ở ô ${a} và ô ${b}.`, [a, b])
  }
  const countSwap = (a, b) => {
    swaps++
    reads += 2
    writes += 2
    record(5, `Đổi chỗ ô ${a} và ô ${b} để sửa trật tự heap.`, [a, b], 'swap')
  }
  const down = i => siftDown(values, i, compare, onCompare, countSwap, end)
  const heapOrdered = () => values.every((item, i) => i === 0 || compare(values[Math.floor((i - 1) / 2)], item) <= 0)
  if (!sort && operation !== 'build' && !heapOrdered()) throw new RangeError('Hoàn tất Build Heap trước khi thao tác.')
  record(null, sort ? 'Bắt đầu với toàn bộ mảng; chưa có vùng đã sắp xếp.' : `Dữ liệu ban đầu cho ${mode === 'min' ? 'Min Heap' : 'Max Heap'}.`,
    [], 'normal', !sort && heapOrdered())

  if (sort || operation === 'build') {
    for (let i = Math.floor(end / 2) - 1; i >= 0; i--) {
      record(1, `Vun đống từ nút ${i}; các nút lá đã là heap.`, [i])
      down(i)
    }
  } else if (operation === 'insert') {
    values.push(value)
    end++
    writes++
    record(2, `Thêm ${value} ở vị trí lá cuối; bắt đầu Sift Up.`, [end - 1])
    siftUp(values, end - 1, compare, onCompare, countSwap)
  } else if (end > 0) {
    result = values[0]
    reads++
    if (operation === 'extract') {
      if (end > 1) {
        values[0] = values.pop()
        reads++
        writes++
      } else values.pop()
      end--
      record(3, `Lấy gốc ${result}; đưa phần tử cuối lên gốc nếu còn phần tử.`, end ? [0] : [])
      down(0)
    } else record(3, `Gốc là ${result}; heap giữ nguyên.`, [0], 'found')
  }

  if (sort) {
    while (end > 1) {
      const last = end - 1
      ;[values[0], values[last]] = [values[last], values[0]]
      swaps++
      reads += 2
      writes += 2
      end--
      record(6, `Đưa cực đại ${values[last]} vào vùng đã sắp xếp; thu heap còn ${end} ô.`, [0, last], 'swap')
      down(0)
    }
    end = 0
  }
  record(7, sort ? 'Mảng đã sắp xếp tăng dần.' : result !== null ? `Kết quả: ${result}.`
    : !end && ['extract', 'peek'].includes(operation) ? 'Heap rỗng, không có gốc.' : 'Heap thỏa bất biến.',
  [], 'normal', true)
  return Object.freeze(steps)
}
