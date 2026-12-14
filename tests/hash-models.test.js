import test from 'node:test'
import assert from 'node:assert/strict'
import * as hashTable from '../src/structures/hashTable.js'
import { buildHashTable } from '../src/structures/hashTable.js'
import { deepFreeze } from './helpers/deep-freeze.js'
import { readFile } from 'node:fs/promises'
import * as layout from '../src/hash-table-layout.js'
import { collisionPresetKeys } from '../src/hash-table.js'

// Hash table.
{
  const bucketKeys = (table) => table.buckets.map((bucket) => bucket.map((entry) => entry.key))

  test('hashIndex = key mod m, khóa âm vẫn rơi vào 0..m-1', () => {
    assert.equal(hashTable.hashIndex(15, 7), 1)
    assert.equal(hashTable.hashIndex(30, 7), 2)
    assert.equal(hashTable.hashIndex(0, 7), 0)
    assert.equal(hashTable.hashIndex(-1, 7), 6)
    assert.equal(hashTable.hashIndex(-14, 7), 0)
    assert.equal(hashTable.hashIndex(42, 1), 0)
  })

  test('khóa không phải số nguyên hoặc m không hợp lệ bị từ chối', () => {
    assert.throws(() => hashTable.hashIndex(1.5, 7), TypeError)
    assert.throws(() => hashTable.hashIndex('3', 7), TypeError)
    assert.throws(() => hashTable.createHashTable(0), RangeError)
    assert.throws(() => hashTable.createHashTable(2.5), RangeError)
    assert.throws(() => hashTable.createHashTable(7, 'cuckoo'), RangeError)
  })

  test('createHashTable tạo bảng chaining rỗng với m ô độc lập', () => {
    const table = hashTable.createHashTable(5)

    assert.equal(table.strategy, 'chaining')
    assert.equal(table.capacity, 5)
    assert.deepEqual(table.buckets, [[], [], [], [], []])
    assert.equal(table.nextId, 1)
    assert.notEqual(table.buckets[0], table.buckets[1])
    assert.equal(hashTable.countEntries(table), 0)
    assert.equal(hashTable.loadFactor(table), 0)
  })

  test('insertKey nối khóa vào cuối chain, id ổn định e1, e2, … và không dùng lại', () => {
    let table = hashTable.createHashTable(7)
    const first = hashTable.insertKey(table, 15)
    table = first.table
    const second = hashTable.insertKey(table, 8)
    table = second.table

    assert.equal(first.inserted, true)
    assert.equal(first.id, 'e1')
    assert.equal(second.id, 'e2')
    assert.deepEqual(table.buckets[1], [{ id: 'e1', key: 15 }, { id: 'e2', key: 8 }])

    table = hashTable.removeEntry(table, 'e1')
    const third = hashTable.insertKey(table, 22)
    assert.equal(third.id, 'e3', 'id đã xóa không được cấp lại')
  })

  test('insertKey với khóa trùng trả inserted = false và giữ nguyên bảng', () => {
    const table = hashTable.buildHashTable(7, [15, 8])
    const result = hashTable.insertKey(table, 8)

    assert.equal(result.inserted, false)
    assert.equal(result.id, 'e2')
    assert.equal(result.table, table)
  })

  test('bảng mẫu m=7 (15, 8, 22, 3, 11, 30) phân bố đúng như dò tay', () => {
    const table = hashTable.buildHashTable(7, [15, 8, 22, 3, 11, 30])

    assert.deepEqual(bucketKeys(table), [[], [15, 8, 22], [30], [3], [11], [], []])
    assert.equal(hashTable.countEntries(table), 6)
    assert.equal(hashTable.loadFactor(table), 6 / 7)
  })

  test('containsKey và hasEntry chỉ đọc bảng', () => {
    const table = deepFreeze(hashTable.buildHashTable(7, [15, 8, 22]))

    assert.equal(hashTable.containsKey(table, 22), true)
    assert.equal(hashTable.containsKey(table, 29), false)
    assert.equal(hashTable.hasEntry(table, 'e3'), true)
    assert.equal(hashTable.hasEntry(table, 'e9'), false)
    assert.deepEqual(hashTable.findEntry(table, 8), { bucketIndex: 1, position: 1, id: 'e2' })
    assert.equal(hashTable.findEntry(table, 29), null)
  })

  test('insertKey và removeEntry không sửa bảng đầu vào (snapshot độc lập)', () => {
    const original = deepFreeze(hashTable.buildHashTable(7, [15, 8, 22, 30]))

    const { table: inserted } = hashTable.insertKey(original, 1)
    const removed = hashTable.removeEntry(original, 'e2')

    assert.deepEqual(bucketKeys(original), [[], [15, 8, 22], [30], [], [], [], []])
    assert.deepEqual(bucketKeys(inserted), [[], [15, 8, 22, 1], [30], [], [], [], []])
    assert.deepEqual(bucketKeys(removed), [[], [15, 22], [30], [], [], [], []])
    assert.notEqual(inserted.buckets[2], original.buckets[2], 'ô không đổi cũng được sao chép')
    assert.notEqual(inserted.buckets[1][0], original.buckets[1][0], 'phần tử được sao chép')
  })

  test('removeEntry với id không tồn tại báo lỗi thay vì lặng lẽ bỏ qua', () => {
    const table = hashTable.buildHashTable(7, [15])
    assert.throws(() => hashTable.removeEntry(table, 'e9'), RangeError)
  })

  test('tầng structures không giới hạn quy mô: 1000 khóa cùng ô', () => {
    const keys = Array.from({ length: 1000 }, (_, k) => k * 7)
    const table = hashTable.buildHashTable(7, keys)

    assert.equal(table.buckets[0].length, 1000)
    assert.equal(hashTable.countEntries(table), 1000)
    assert.deepEqual(hashTable.toKeys(table), keys)
    assert.equal(hashTable.containsKey(table, 6993), true)
    assert.equal(hashTable.containsKey(table, 7000), false)
  })
}

// Hash table layout.
{
  const SAMPLE_KEYS = [15, 8, 22, 3, 11, 30]

  test('HASH_TABLE_LAYOUT export kích thước cố định', () => {
    assert.deepEqual({ ...layout.HASH_TABLE_LAYOUT }, {
      LABEL_WIDTH: 44,
      CELL_WIDTH: 40,
      CELL_HEIGHT: 32,
      LINK_GAP: 10,
      ROW_HEIGHT: 48,
      PADDING: 8,
    })
  })

  test('Chaining: mỗi ô một hàng, phần tử nối sang phải theo vị trí trong chain', () => {
    const result = layout.computeHashTableLayout(buildHashTable(7, SAMPLE_KEYS))

    assert.equal(result.buckets.length, 7)
    assert.deepEqual(result.buckets[1], { index: 1, x: 44, y: 56, centerX: 64, centerY: 72 })
    assert.equal(result.buckets[6].centerY, 6 * 48 + 24)

    // ô 1 = [15 (e1), 8 (e2), 22 (e3)]: tâm x = 44 + 40 + 10 + 20 + p · (10 + 40) = 114 + 50p (trước: 120 + 56p)
    assert.deepEqual(result.entries.e1, { bucketIndex: 1, position: 0, centerX: 44 + 40 + 10 + 20, centerY: 72 })
    assert.equal(result.entries.e2.centerX, 44 + 40 + 10 + 20 + 1 * (10 + 40))
    assert.equal(result.entries.e3.centerX, 44 + 40 + 10 + 20 + 2 * (10 + 40))
    assert.equal(result.entries.e6.bucketIndex, 2, '30 nằm ở ô 2')

    // rộng = nhãn + ô đầu + 3 phần tử dài nhất + lề; cao = 7 hàng
    assert.equal(result.width, 44 + 40 + 3 * (10 + 40) + 8)
    assert.equal(result.height, 7 * 48)
  })

  test('Chaining bảng rỗng vẫn có đủ hàng và độ rộng tối thiểu của nhãn + ô đầu', () => {
    const result = layout.computeHashTableLayout(buildHashTable(5, []))

    assert.equal(result.buckets.length, 5)
    assert.deepEqual(result.entries, {})
    assert.equal(result.width, 44 + 40 + 8)
    assert.equal(result.height, 5 * 48)
  })

  test('Chain 15 phần tử (giới hạn giao diện) rộng hơn 360px: khung phải tự cuộn ngang', () => {
    const keys = Array.from({ length: 15 }, (_, k) => 3 + 7 * k)
    const result = layout.computeHashTableLayout(buildHashTable(7, keys))

    assert.equal(result.width, 44 + 40 + 15 * (10 + 40) + 8)
    assert.ok(result.width > 360)
  })

  test('Probing: phần tử nằm ngay trong ô của nó, không có chain', () => {
    const result = layout.computeHashTableLayout(buildHashTable(7, SAMPLE_KEYS, 'probing'))

    assert.equal(result.entries.e6.bucketIndex, 6)
    assert.equal(result.entries.e6.centerX, result.buckets[6].centerX)
    assert.equal(result.entries.e6.centerY, result.buckets[6].centerY)
    assert.equal(result.width, 44 + 40 + 8)
  })

  test('scrollTargetFor ưu tiên phần tử đang xét, rồi phần tử vừa chèn/tìm thấy, rồi ô đang xét', () => {
    const table = buildHashTable(7, SAMPLE_KEYS)
    const result = layout.computeHashTableLayout(table)
    const step = { currentEntryId: null, insertedEntryId: null, foundEntryId: null, currentBucket: null }

    assert.equal(layout.scrollTargetFor(result, step), null)
    assert.deepEqual(layout.scrollTargetFor(result, { ...step, currentBucket: 4 }), { x: 64, y: 216 })
    assert.deepEqual(layout.scrollTargetFor(result, { ...step, currentBucket: 1, foundEntryId: 'e3' }), { x: 44 + 40 + 10 + 20 + 2 * (10 + 40), y: 72 })
    assert.deepEqual(
      layout.scrollTargetFor(result, { ...step, currentBucket: 1, currentEntryId: 'e2', foundEntryId: 'e3' }),
      { x: 44 + 40 + 10 + 20 + 1 * (10 + 40), y: 72 },
    )
  })

  test('scrollTargetFor bỏ qua id không có trong layout (không ném lỗi, lùi về ô đang xét)', () => {
    const result = layout.computeHashTableLayout(buildHashTable(7, SAMPLE_KEYS))
    const step = { currentEntryId: 'e99', insertedEntryId: null, foundEntryId: null, currentBucket: 2 }

    assert.deepEqual(layout.scrollTargetFor(result, step), { x: 64, y: 120 })
  })

  // --- Ngân sách bề rộng: chuỗi dài nhất của preset va chạm phải vừa khung ở 1280px (R12) ---
  // Trước đây LINK_GAP = 16: preset 14 khóa (m = 7) rộng 876px trong khung có nội dung 855px nên khung cuộn ngang 21px.
  const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')

  function declaration(selector, property) {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const block = css.match(new RegExp(`(?:^|\\n)${escaped} \\{([^}]*)\\}`))

    if (!block) throw new Error(`style.css không có luật "${selector}" ở cấp trên cùng`)

    const value = block[1].match(new RegExp(`(?:^|[;\\s])${property}:\\s*([^;]+);`))

    if (!value) throw new Error(`luật "${selector}" không khai báo ${property}`)

    return value[1].trim().split(/\s+/)
  }

  const px = (token) => Number.parseFloat(token)
  // padding: 1 giá trị = cả bốn cạnh; 2 hoặc 3 giá trị: giá trị thứ hai là trái/phải.
  const horizontalPadding = (tokens) => px(tokens.length === 1 ? tokens[0] : tokens[1])
  const borderWidth = (tokens) => px(tokens.find((token) => /^\d+(\.\d+)?px$/.test(token)))

  // Bề rộng nội dung của #hash-table-frame ở viewport 1280px, suy từ chính style.css thay vì gõ chết.
  // Nguồn đối chiếu: CDP (Chrome 152, Windows) 2026-11-06 cho khung clientWidth 877px và nội dung 861px ở 1280px có thanh cuộn
  // dọc kiểu máy bàn 15px, với sidebar 256px + padding 40px của Redesign Phase 2. Trước Phase 2 (sidebar 250px + padding 46px):
  // khung 871px, nội dung 855px (CDP 2026-11-05, bản rà soát Ubuntu cũng ra 871px). Chuỗi rộng nhất (15 khóa) là 842px.
  const DESKTOP_VIEWPORT = 1280
  const CLASSIC_SCROLLBAR = 15

  function frameContentWidthAt1280() {
    const footprint = declaration('.page-shell', 'margin-left')[0]
    assert.equal(footprint, 'var(--sidebar-width-collapsed)')
    const sidebar = px(declaration(':root', '--sidebar-width-collapsed')[0])
    const mainPadding = px(declaration(':is(.main-content, .topbar, .narrow-viewport-notice)', 'padding-inline')[0])
    const cardPadding = horizontalPadding(declaration('.visualizer-placeholder', 'padding'))
    const cardBorder = borderWidth(declaration('.visualizer-placeholder', 'border'))
    const framePadding = horizontalPadding(declaration('.hash-table-frame', 'padding'))
    const frameBorder = borderWidth(declaration('.hash-table-frame', 'border'))

    return DESKTOP_VIEWPORT - CLASSIC_SCROLLBAR - sidebar - 2 * mainPadding - 2 * (cardPadding + cardBorder) - 2 * (frameBorder + framePadding)
  }

  test('preset va chạm chaining (mọi m) vừa nội dung của khung ở 1280px: không cuộn ngang', () => {
    const available = frameContentWidthAt1280()

    for (const capacity of [5, 7, 11]) {
      const keys = collisionPresetKeys(capacity, 'chaining')
      const result = layout.computeHashTableLayout(buildHashTable(capacity, keys))

      assert.ok(
        result.width <= available,
        `m = ${capacity}, ${keys.length} khóa: svg ${result.width}px phải <= nội dung khung ${available}px`,
      )
    }
  })

  test('preset va chạm: số khóa dò tay (m = 5 giới hạn 15 khóa, m = 7 là 14 khóa, m = 11 là 9 khóa)', () => {
    // khóa 3 + k·m <= 99: m = 5 có 20 khóa nhưng chaining dừng ở 15; m = 7: k <= 13 nên 14; m = 11: k <= 8 nên 9
    assert.equal(collisionPresetKeys(5, 'chaining').length, 15)
    assert.equal(collisionPresetKeys(7, 'chaining').length, 14)
    assert.equal(collisionPresetKeys(11, 'chaining').length, 9)
  })
}

// Hash table probing.
{
  // Mô tả gọn từng ô: số = khóa, '·' = trống, 'DEL' = tombstone.
  const cellsOf = (table) => table.cells.map((cell) => {
    if (cell.kind === 'occupied') return cell.key
    return cell.kind === 'tombstone' ? 'DEL' : '·'
  })

  const build = (capacity, keys) => hashTable.buildHashTable(capacity, keys, 'probing')

  function deleteKey(table, key) {
    return hashTable.removeEntry(table, hashTable.findEntry(table, key).id)
  }

  test('createHashTable probing: m ô trống độc lập', () => {
    const table = hashTable.createHashTable(5, 'probing')

    assert.equal(table.strategy, 'probing')
    assert.deepEqual(cellsOf(table), ['·', '·', '·', '·', '·'])
    assert.notEqual(table.cells[0], table.cells[1])
    assert.equal(hashTable.countEntries(table), 0)
    assert.equal(hashTable.countTombstones(table), 0)
  })

  test('Bảng mẫu m = 7 (15, 8, 22, 3, 11, 30) bằng probing: ô 1..6 = 15, 8, 22, 3, 11, 30, ô 0 trống', () => {
    const table = build(7, [15, 8, 22, 3, 11, 30])

    assert.deepEqual(cellsOf(table), ['·', 15, 8, 22, 3, 11, 30])
    assert.deepEqual(hashTable.findEntry(table, 30), { bucketIndex: 6, position: 0, id: 'e6' })
    assert.equal(hashTable.containsKey(table, 9), false)
    assert.equal(hashTable.loadFactor(table), 6 / 7)
  })

  test('removeEntry trong probing để lại tombstone (không giữ id), tìm khóa phía sau vẫn thấy', () => {
    const table = deleteKey(build(7, [3, 10, 17]), 10)

    assert.deepEqual(cellsOf(table), ['·', '·', '·', 3, 'DEL', 17, '·'])
    assert.deepEqual(table.cells[4], { kind: 'tombstone' })
    assert.equal(hashTable.containsKey(table, 17), true, 'tombstone không được chặn chuỗi dò')
    assert.equal(hashTable.containsKey(table, 10), false)
    assert.equal(hashTable.countEntries(table), 2)
    assert.equal(hashTable.countTombstones(table), 1)
    assert.equal(hashTable.hasEntry(table, 'e2'), false)
  })

  test('insertKey probing kiểm trùng qua tombstone trước khi dùng lại ô tombstone đầu tiên', () => {
    const table = deleteKey(build(7, [3, 10, 17]), 10)

    const duplicate = hashTable.insertKey(table, 17)
    assert.equal(duplicate.inserted, false)
    assert.equal(duplicate.full, false)
    assert.equal(duplicate.table, table)

    const reused = hashTable.insertKey(table, 24)
    assert.equal(reused.inserted, true)
    assert.deepEqual(cellsOf(reused.table), ['·', '·', '·', 3, 24, 17, '·'])
    assert.equal(hashTable.countTombstones(reused.table), 0)
  })

  test('Bảng đầy khóa (m = 3): khóa mới báo full, khóa trùng vẫn báo trùng chứ không báo full', () => {
    const table = build(3, [0, 1, 2])

    const full = hashTable.insertKey(table, 3)
    assert.equal(full.inserted, false)
    assert.equal(full.full, true)
    assert.equal(full.id, null)

    const duplicate = hashTable.insertKey(table, 2)
    assert.equal(duplicate.full, false)
    assert.equal(duplicate.id, 'e3')
    assert.equal(hashTable.containsKey(table, 5), false, 'dừng sau đúng m lần dò')
  })

  test('Bảng toàn tombstone (m = 3): tìm dừng sau m ô, chèn dùng tombstone đầu tiên trên chuỗi dò', () => {
    let table = build(3, [0, 1, 2])
    for (const key of [0, 1, 2]) table = deleteKey(table, key)

    assert.deepEqual(cellsOf(table), ['DEL', 'DEL', 'DEL'])
    assert.equal(hashTable.countEntries(table), 0)
    assert.equal(hashTable.containsKey(table, 5), false)

    const { table: next, inserted } = hashTable.insertKey(table, 5)
    assert.equal(inserted, true)
    assert.deepEqual(cellsOf(next), ['DEL', 'DEL', 5])
  })

  test('m = 1: một ô, chèn, đầy, trùng, xóa thành tombstone rồi dùng lại', () => {
    let table = build(1, [4])
    assert.deepEqual(cellsOf(table), [4])
    assert.equal(hashTable.insertKey(table, 9).full, true)
    assert.equal(hashTable.insertKey(table, 4).full, false)

    table = deleteKey(table, 4)
    assert.deepEqual(cellsOf(table), ['DEL'])
    assert.equal(hashTable.containsKey(table, 4), false)

    table = hashTable.insertKey(table, 9).table
    assert.deepEqual(cellsOf(table), [9])
  })

  test('insertKey và removeEntry probing không sửa bảng đầu vào', () => {
    const original = deepFreeze(build(7, [3, 10, 17]))

    const inserted = hashTable.insertKey(original, 24).table
    const removed = deleteKey(original, 10)

    assert.deepEqual(cellsOf(original), ['·', '·', '·', 3, 10, 17, '·'])
    assert.deepEqual(cellsOf(inserted), ['·', '·', '·', 3, 10, 17, 24])
    assert.deepEqual(cellsOf(removed), ['·', '·', '·', 3, 'DEL', 17, '·'])
    assert.notEqual(inserted.cells[0], original.cells[0], 'ô được sao chép')
  })

  test('Probing quy mô lớn: m = 1000, 999 khóa cùng hash chiếm ô 0..998', () => {
    const keys = Array.from({ length: 999 }, (_, k) => 1000 * k)
    const table = build(1000, keys)

    assert.equal(hashTable.countEntries(table), 999)
    assert.equal(table.cells[998].key, 998000)
    assert.equal(table.cells[999].kind, 'empty')
    assert.deepEqual(hashTable.toKeys(table), keys)
    assert.equal(hashTable.containsKey(table, 999000), false)
  })
}
