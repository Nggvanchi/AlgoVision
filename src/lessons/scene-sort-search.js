import { colors, rect, text, chip, cell } from './scene-linear.js'
import { radixDigit } from '../algorithms/advancedSort.js'

export function sortSearchScene(step) {
  if (step.advancedSearch) return advancedSearchScene(step)
  const marks = []
  if (step.array) {
    const baseline = 205
    for (const [index, value] of step.array.entries()) {
      const state = step.swapped.includes(index) ? 'swap' : step.comparing.includes(index) ? 'active' : step.sortedIndices.includes(index) ? 'found' : 'default'
      const [fill, stroke, fg] = colors[state]
      const height = Math.max(25, value * 2.3), x = 46 + 69 * index
      marks.push(rect(x, baseline - height, 49, height, fill, stroke, 5, { 'data-index': index, 'data-state': state, 'stroke-width': 2 }), text(x + 24.5, baseline - 12, value, 20, fg, 'middle', 700), text(x + 24, 227, index, 13))
    }
    const label = step.key != null && step.kind === 'insertion-sort' ? `Khóa giữ riêng   ${step.key}` : step.kind === 'selection-sort' && step.pseudocodeLine === 5 ? `MIN   ${step.array[step.comparing[1]]}` : `So sánh   ${step.comparisons}      Đổi chỗ   ${step.swaps}`
    marks.push(...chip(label, 248))
  } else {
    const binary = step.kind === 'binary-search'
    for (const [index, value] of step.values.entries()) {
      const state = index === step.foundIndex ? 'found' : index === step.currentIndex ? 'active' : binary ? index < step.left || index > step.right ? 'empty' : 'default' : index < step.index ? 'read' : 'default'
      const x = 41.5 + 70.125 * index
      marks.push(text(x + 31.5625, 111, index, 13), ...cell(x, 124, 63.125, 59, value, state, { 'data-index': index, 'data-state': state }))
    }
    marks.push(...chip(`Mục tiêu   ${step.target}${binary ? `      left = ${step.left}     right = ${step.right}` : ''}`))
  }
  return { width: 646, height: 313, marks }
}

export function divideSortScene(step) {
  const { array, stack, placed, buffer, mid, pivotIndex, boundary, scan, written, swapped } = step
  const [lo, hi] = stack.at(-1) ?? []
  const width = Math.max(465, 45 * array.length + 48)
  const marks = []
  const row = (value, index, y, state) => marks.push(...cell(24 + index * 45, y, 42, 40, value, state, { 'data-index': index, 'data-state': state }))
  for (const [i, value] of array.entries()) {
    const state = swapped?.includes(i) || i === written ? 'swap' : i === scan || i === pivotIndex ? 'active' : placed.includes(i) ? 'found' : i >= lo && i <= hi ? 'read' : 'default'
    marks.push(text(45 + i * 45, 36, i))
    row(value, i, 44, state)
  }
  if (buffer) {
    marks.push(text(24, 112, 'Bộ đệm', 14, undefined, 'start'))
    buffer.forEach((value, j) => {
      const i = lo + j
      row(value, i, 124, [step.left, step.right, step.source].includes(i) ? 'active' : i <= mid ? 'read' : 'default')
    })
  }
  const range = stack.map(([left, right]) => left > right ? '∅' : `[${left}, ${right}]`).join(' → ')
  marks.push(text(24, 194, 'Ngăn xếp đệ quy', 14, undefined, 'start'))
  const columns = Math.floor((width - 40) / 8)
  for (let i = 0; i < range.length; i += columns) marks.push(text(24, 213 + 16 * (i / columns), range.slice(i, i + columns), 13, undefined, 'start'))
  if (pivotIndex !== undefined) marks.push(text(24, 261, `Chốt ${step.pivot} @ ${pivotIndex} · Biên ${boundary}`, 14, undefined, 'start'))
  marks.push(text(24, 289, `So sánh ${step.comparisons} · Đổi chỗ ${step.swaps} · Ghi mảng ${step.writes} · Ghi đệm ${step.bufferWrites}`, 14, undefined, 'start'))
  return { width, height: 303, marks }
}

const markKey = (key, label) => ({ 'data-ordered-key': key, 'data-ordered-label': label })

function advancedSearchScene(step) {
  const { values, target, low, high, currentIndex, foundIndex, size, bound, position, first, last } = step
  const marks = []
  const heading = (value, y) => marks.push(text(18, y, value, 15, undefined, 'start', 700, false))
  heading(`Đích ${target} · Đọc ${step.reads} · So sánh với đích ${step.comparisons}`, 25)
  const phase = {
    init: 'Khởi tạo', jump: 'Nhảy tới cuối khối', block: 'Khối ứng viên', scan: 'Quét tuyến tính',
    range: 'Kiểm tra miền giá trị', probe: 'Xét vị trí nội suy', expand: 'Mở rộng phạm vi',
    'binary-range': 'Giới hạn vùng tìm nhị phân', binary: 'Tìm nhị phân', finish: 'Kết quả',
  }
  heading(`${phase[step.phase]}${size ? ` · Kích thước khối ${size}` : ''}${bound !== undefined ? ` · Biên thử ${bound}` : ''}`, 53)
  for (const [index, value] of values.entries()) {
    const x = 18 + index * 58
    const state = index === foundIndex ? 'found' : index === currentIndex ? 'active'
      : index < low || index > high ? 'empty' : 'read'
    const role = index === position ? ' · vị trí nội suy' : index === currentIndex ? ' · đang xét' : ''
    marks.push(text(x + 27, 90, index, 13), ...cell(x, 99, 54, 42, value, state, {
      ...markKey(`index:${index}`, `A[${index}] = ${value}${role}`), 'data-search-state': state,
    }))
  }
  if (low <= high) {
    const label = size && step.phase !== 'init' ? `Khối [${low}, ${high}]` : `Vùng [${low}, ${high}]`
    const description = `${label} · biên trái ${low}, biên phải ${high}`
    const [box] = cell(18, 155, 144, 32, label, 'read', markKey('range', description))
    marks.push(box, text(90, 176, label, 14, colors.read[2]))
  } else heading('Vùng tìm kiếm rỗng', 176)
  if (position !== undefined) {
    const formula = first === last ? `A[low] = A[high]; chọn low = ${low}`
      : `${low} + ⌊((${target} − (${first})) × (${high} − ${low})) / (${last} − (${first}))⌋ = ${position}`
    heading(formula, 220)
  } else if (first !== undefined) {
    heading(`A[low] = ${first} · A[high] = ${last}`, 220)
  }
  return { width: Math.max(646, 36 + values.length * 58), height: 248, marks }
}

const sortCounters = {
  reads: 'Đọc', counts: 'Đếm', prefixes: 'Cộng dồn', writes: 'Ghi',
  passes: 'Lượt', digitReads: 'Đọc chữ số', bucketWrites: 'Vào xô', bucketReads: 'Ra xô',
  comparisons: 'So sánh', shifts: 'Dịch',
}

export function advancedSortScene(step) {
  const { items, output, frequency, cumulative, buckets, gap, held, place, offset } = step
  const marks = []
  const width = Math.max(690, 38 + items.length * 58)
  const heading = (value, y) => marks.push(text(18, y, value, 15, undefined, 'start', 700, false))
  const drawItems = (values, y, prefix, active, destination) => {
    for (const [index, item] of values.entries()) {
      const x = 18 + index * 58
      const state = index === active ? 'active' : index === destination ? 'swap'
        : step.finished ? 'found' : item ? 'default' : 'empty'
      const attrs = item ? markKey(`${prefix}:${item.id}`, `Ô ${index}: ${item.value}, vị trí gốc ${item.id}`) : {}
      marks.push(...cell(x, y, 54, 34, item?.value, state, { 'data-sort-state': state, ...attrs }))
      if (item) marks.push(text(x + 27, y + 49, `#${item.id}`, 12))
    }
  }
  heading(items.length ? (step.finished ? 'Kết quả · # là vị trí gốc' : 'Mảng · # là vị trí gốc') : 'Mảng rỗng', 24)
  drawItems(items, 34, 'item', step.activeIndex, gap === undefined ? undefined : step.destination)
  let y = 108

  if (frequency) {
    heading(`Ô đếm · T: tần suất · Σ: tích lũy · Mốc đầu ${step.min}`, y)
    for (const [index, count] of frequency.entries()) {
      const x = 18 + index % 12 * 54, row = y + 12 + Math.floor(index / 12) * 60
      const value = step.min + index, sum = cumulative[index]
      const state = index === step.bucket ? 'active' : 'read'
      const [box] = cell(x, row, 50, 56, value, state, markKey(`bucket:${index}`,
        `Giá trị ${value}, tần suất ${count}, tích lũy ${sum ?? 'chưa tính'}`))
      marks.push(box, text(x + 25, row + 15, value, 13, colors[state][2], 'middle', 700),
        text(x + 25, row + 33, `T ${count}`, 11), text(x + 25, row + 48, `Σ ${sum ?? '·'}`, 11))
    }
    y += 42 + Math.ceil(frequency.length / 12) * 60
  } else if (buckets) {
    heading(`Lượt ${step.pass} · Hàng ${place} · Khóa = giá trị + ${offset}`, y)
    for (const [index, item] of items.entries()) {
      const x = 18 + index * 58, key = item.value + offset, digit = radixDigit(key, place)
      const state = index === step.activeIndex ? 'active' : 'read'
      marks.push(...cell(x, y + 10, 54, 31, digit, state, markKey(`digit:${item.id}`,
        `Vị trí gốc ${item.id}, khóa ${key}, chữ số hàng ${place} là ${digit}`)))
      marks.push(text(x + 27, y + 56, key, 12))
    }
    y += 84
    if (buckets.length) {
      heading('Xô FIFO', y)
      const collected = new Set(output.map(item => item.id))
      for (const [digit, bucket] of buckets.entries()) {
        const x = 18 + digit * 64, state = digit === step.bucket ? 'active' : 'read'
        marks.push(...cell(x, y + 9, 60, 33, digit, state, markKey(`bucket:${digit}`,
          `Xô ${digit}: ${bucket.length} phần tử. ${bucket.map(item => item.value).join(', ')}`)))
        for (const [index, item] of bucket.entries()) {
          marks.push(text(x + 30, y + 61 + index * 16, `${item.value} #${item.id}${collected.has(item.id) ? ' ✓' : ''}`, 11))
        }
      }
      y += 79 + Math.max(...buckets.map(bucket => bucket.length)) * 16
    }
  } else if (gap) {
    for (const index of items.keys()) marks.push(text(45 + index * 58, y, `Nhóm ${index % gap}`, 12))
    y += 15
    marks.push(...cell(18, y, 84, 36, `Gap ${gap}`, 'read',
      markKey('gap', `Khoảng cách ${gap}, các ô cùng số dư thuộc cùng nhóm.`)))
    if (held) {
      marks.push(...cell(126, y, 54, 36, held.value, 'active',
        markKey(`item:${held.id}`, `Khóa đang giữ ${held.value}, vị trí gốc ${held.id}`)))
      marks.push(text(190, y + 23, 'Khóa đang giữ', 14, undefined, 'start'))
    }
    y += 71
  }
  if (output?.length && !step.finished) {
    heading('Đang ghi mảng đầu ra', y)
    drawItems(output, y + 10, 'output', step.destination)
    y += 80
  }
  marks.push(text(18, y, Object.entries(step.counters).map(([name, value]) => `${sortCounters[name]} ${value}`).join(' · '), 13, undefined, 'start'))
  return { width, height: Math.max(190, y + 35), marks }
}
