import { hashIndex } from '../structures/hashTable.js'
import { assertWithinStepLimit } from './stepLimit.js'

export const probeCapacities = Object.freeze([5, 11, 23, 47])
const probeStrategies = Object.freeze(['quadratic', 'double', 'rehashing'])
export const maxProbeSeed = 16
export const probeCode = Object.freeze([
  'base = h1(key); offset = probeOffset(key, mode)',
  'for step in 0..probeLimit - 1: index = (base + offset(step)) % capacity',
  '    if slot[index] == TOMBSTONE: firstFree ??= index; continue',
  '    if slot[index].key == key: return matchOrDelete(index, op)',
  '    if slot[index] == EMPTY: return insertOrMiss(firstFree ?? index, op)',
  'if projectedLoad > 0.70: newTable = allocate(nextPrime)',
  '    for slot in oldTable: if slot.live: reinsert(slot.key, newTable)',
  'return result',
])

const empty = Object.freeze({ kind: 'empty' })
const tombstone = Object.freeze({ kind: 'tombstone' })
const newSlots = capacity => Array(capacity).fill(empty)

function requireKey(key) {
  if (!Number.isInteger(key) || Math.abs(key) > 999) throw new RangeError('Khóa phải là số nguyên từ −999 đến 999.')
}

function requireMode(strategy, capacity) {
  if (!probeStrategies.includes(strategy) || !probeCapacities.includes(capacity)) {
    throw new RangeError('Chọn chiến lược và sức chứa nguyên tố hợp lệ.')
  }
}

export function* probeSequence(key, capacity, strategy) {
  requireKey(key)
  requireMode(strategy, capacity)
  const h1 = hashIndex(key, capacity)
  const quadratic = strategy === 'quadratic'
  const jump = quadratic ? null : 1 + hashIndex(key, capacity - 1)
  // For these odd primes the first (m+1)/2 squares are distinct; the rest repeat.
  const limit = quadratic ? (capacity + 1) / 2 : capacity
  for (let i = 0; i < limit; i++) {
    yield (h1 + (quadratic ? i * i : i * jump)) % capacity
  }
}

function copySlots(table) {
  if (!Array.isArray(table.slots) || table.slots.length !== table.capacity) {
    throw new RangeError('Số ô của bảng không khớp sức chứa.')
  }
  const keys = new Set()
  let removed = 0
  const slots = Array.from(table.slots, cell => {
    if (cell?.kind === 'empty') return empty
    if (cell?.kind === 'tombstone') { removed++; return tombstone }
    if (cell?.kind !== 'occupied' || keys.has(cell.key)) throw new RangeError('Ô bảng hoặc khóa trùng không hợp lệ.')
    requireKey(cell.key)
    keys.add(cell.key)
    return Object.freeze({ kind: 'occupied', key: cell.key })
  })
  if (keys.size !== table.size || removed !== table.tombstones) {
    throw new RangeError('Số khóa hoặc tombstone không khớp bảng.')
  }
  return slots
}

export function generateProbeSteps({ strategy = 'quadratic', capacity = 5, seed = [], table, operation = 'build', key } = {}) {
  requireMode(strategy, capacity)
  if (!Array.isArray(seed) || seed.length > maxProbeSeed) throw new RangeError('Nhập tối đa 16 khóa.')
  for (const item of seed) requireKey(item)
  if (['insert', 'search', 'delete'].includes(operation)) requireKey(key)
  else if (operation !== 'build' && !(strategy === 'rehashing' && operation === 'rehash')) {
    throw new RangeError('Thao tác không hợp lệ cho chiến lược này.')
  }
  if (table && (table.strategy !== strategy || !probeCapacities.includes(table.capacity))) {
    throw new RangeError('Trạng thái bảng không khớp chiến lược.')
  }
  let m = table?.capacity ?? capacity
  let slots = table ? copySlots(table) : newSlots(m)
  let size = table?.size ?? 0, removed = table?.tombstones ?? 0
  let probes = 0, comparisons = 0, writes = 0, scans = 0
  let source = null, sourceIndex = null, active = null, currentKey = null, sequence = []
  let phase = 'ready'
  const steps = []
  const state = () => Object.freeze({
    strategy, capacity: m, size, tombstones: removed, slots: Object.freeze([...slots]),
  })
  const record = (pseudocodeLine, message, result = null, settled = false) => {
    assertWithinStepLimit(steps, 4095, 'hash expansion')
    steps.push(Object.freeze({
      kind: 'hash-expansion', expansion: state(), previousTable: source, sourceIndex,
      active, key: currentKey, sequence: Object.freeze([...sequence]),
      phase, probes, comparisons, writes, scans, pseudocodeLine, message, result, settled,
    }))
  }
  const search = value => {
    currentKey = value
    sequence = []
    active = null
    const start = hashIndex(value, m)
    const offset = strategy === 'quadratic' ? 'i²' : `i×${1 + hashIndex(value, m - 1)}`
    record(1, `h₁(${value}) = ${start}; ô dò = (${start} + ${offset}) mod ${m}.`)
    let first = null
    for (const index of probeSequence(value, m, strategy)) {
      active = index
      sequence.push(index)
      probes++
      const cell = slots[index]
      if (cell.kind === 'occupied') {
        comparisons++
        const found = cell.key === value
        record(found ? 4 : 2, found ? `Tìm thấy khóa ${value} ở ô ${index}.` : `Va chạm ở ô ${index} với khóa ${cell.key}.`)
        if (found) return { found: index, first }
      } else if (cell.kind === 'empty') {
        record(2, `Ô ${index} chưa từng được ghi. Dừng tìm kiếm.`)
        return { found: null, first: first ?? { index, reuse: false } }
      } else {
        first ??= { index, reuse: true }
        record(3, `Ô ${index} là tombstone. Ghi nhớ ô có thể tái dùng và tiếp tục dò.`)
      }
    }
    return { found: null, first }
  }
  const put = (value, slot, line = 5) => {
    active = slot.index
    slots[active] = Object.freeze({ kind: 'occupied', key: value })
    if (slot.reuse) removed--
    size++
    writes++
    record(line, `${line === 7 ? 'Chèn lại' : 'Ghi'} khóa ${value} vào ô ${active}.`)
  }
  const rehash = (next, message) => {
    source = state()
    phase = 'rehash'
    sourceIndex = active = currentKey = null
    sequence = []
    m = next
    slots = newSlots(m)
    size = removed = 0
    record(6, message)
    for (const [index, slot] of source.slots.entries()) {
      sourceIndex = index
      scans++
      if (slot.kind !== 'occupied') {
        active = currentKey = null
        sequence = []
        record(7, `Bỏ qua ô cũ ${index}: ${slot.kind === 'tombstone' ? 'tombstone' : 'rỗng'}.`)
        continue
      }
      const { first } = search(slot.key)
      put(slot.key, first, 7)
    }
    sourceIndex = null
    phase = 'ready'
  }
  const insert = value => {
    source = null
    const { found, first } = search(value)
    if (found !== null) return 'duplicate'
    if (strategy === 'rehashing' && (size + 1) * 10 > m * 7) {
      const next = probeCapacities.find(capacity => capacity > m)
      if (!next) return 'capacity-limit'
      rehash(next, `Tải dự kiến ${size + 1}/${m} > 0,70. Tăng sức chứa từ ${m} lên ${next}.`)
      put(value, search(value).first)
    } else if (first) put(value, first)
    else return size === m ? 'full' : 'probe-exhausted'
    return 'inserted'
  }

  record(null, 'Trạng thái ban đầu của bảng.', null, true)
  let result
  if (operation === 'build') {
    result = 'built'
    const skipped = []
    for (const item of seed) {
      const outcome = insert(item)
      if (outcome !== 'inserted') skipped.push(`${item}: ${resultMessages[outcome]}`)
    }
    if (skipped.length) {
      record(8, `Đã nạp ${size} khóa. Bỏ qua ${skipped.join(' · ')}`, 'build-skipped', true)
      return Object.freeze(steps)
    }
  } else if (operation === 'insert') result = insert(key)
  else if (operation === 'rehash') {
    rehash(m, `Dọn tombstone bằng cách chèn lại khóa đang sống vào bảng ${m} ô.`)
    result = 'rehashed'
  } else {
    const { found } = search(key)
    result = found === null ? 'missing' : 'found'
    if (found !== null && operation === 'delete') {
      slots[found] = tombstone
      size--
      removed++
      writes++
      result = 'deleted'
      record(4, `Đánh dấu ô ${found} bằng tombstone để không cắt chuỗi dò.`)
    }
  }
  record(8, resultMessages[result], result, true)
  return Object.freeze(steps)
}

const resultMessages = Object.freeze({
  built: 'Đã tạo bảng.',
  inserted: 'Đã chèn khóa.',
  found: 'Tìm thấy khóa.',
  deleted: 'Đã xóa khóa.',
  missing: 'Không tìm thấy khóa.',
  duplicate: 'Khóa đã tồn tại, bảng giữ nguyên.',
  full: 'Bảng đầy: mọi ô đều chứa khóa.',
  'probe-exhausted': 'Chuỗi dò không còn ô tới được; bảng vẫn có chỗ ngoài chuỗi.',
  'capacity-limit': 'Đã đến giới hạn minh họa; không chèn vượt ngưỡng tải 0,70.',
  rehashed: 'Đã chèn lại mọi khóa đang sống và loại tombstone.',
})
