import test from 'node:test'
import assert from 'node:assert/strict'
import * as search from '../src/algorithms/hashTableSearch.js'
import { buildHashTable, createHashTable, toKeys, containsKey, hasEntry, findEntry, removeEntry } from '../src/structures/hashTable.js'
import { assertHashStepInvariants, lineText } from './helpers/hash-step-invariants.js'
import * as insert from '../src/algorithms/hashTableInsert.js'
import * as remove from '../src/algorithms/hashTableDelete.js'

// Hash table search.
{
  const SAMPLE_KEYS = [15, 8, 22, 3, 11, 30]
  const pseudocode = search.chainingSearchPseudocode

  function generate(table, key) {
    return search.generateHashTableSearchSteps(table, key)
  }

  test('Search chaining export mã giả 5 dòng', () => {
    assert.equal(pseudocode.length, 5)
  })

  test('Search tìm thấy 22 ở cuối chain [15, 8, 22]: dòng 1, 3, 3, 3, 4; comparisons = 3', () => {
    const steps = generate(buildHashTable(7, SAMPLE_KEYS), 22)

    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 1, 3, 3, 3, 4])
    assert.match(lineText(pseudocode, steps[1]), /key mod m/)
    assert.match(lineText(pseudocode, steps[2]), /e\.key == key/)
    assert.match(lineText(pseudocode, steps.at(-1)), /return e$/)
    assert.deepEqual(steps.map((step) => step.comparisons), [0, 0, 1, 2, 3, 3])

    const last = steps.at(-1)
    assert.equal(last.result, 'found')
    assert.equal(last.foundEntryId, 'e3')
    assert.equal(last.currentEntryId, 'e3')
    assert.deepEqual(last.pathEntryIds, ['e1', 'e2', 'e3'])
    assertHashStepInvariants(steps)
  })

  test('Search tìm thấy phần tử đầu chain: comparisons = 1', () => {
    const steps = generate(buildHashTable(7, SAMPLE_KEYS), 15)

    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 1, 3, 4])
    assert.equal(steps.at(-1).comparisons, 1)
    assertHashStepInvariants(steps)
  })

  test('Search không tìm thấy 29 (cùng ô 1): so cả chain rồi kết luận ở dòng 5, không tăng comparisons', () => {
    const steps = generate(buildHashTable(7, SAMPLE_KEYS), 29)
    const last = steps.at(-1)

    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 1, 3, 3, 3, 5])
    assert.match(lineText(pseudocode, last), /không tìm thấy/)
    assert.equal(last.result, 'not-found')
    assert.equal(last.comparisons, 3)
    assert.equal(last.comparisons, steps.at(-2).comparisons)
    assert.equal(last.currentEntryId, null)
    assert.equal(last.foundEntryId, null)
    assertHashStepInvariants(steps)
  })

  test('Search trên ô rỗng: 0 phép so sánh, kết luận ngay sau bước hash', () => {
    const steps = generate(buildHashTable(7, SAMPLE_KEYS), 12)

    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 1, 5])
    assert.equal(steps.at(-1).comparisons, 0)
    assert.equal(steps.at(-1).result, 'not-found')
    assertHashStepInvariants(steps)
  })

  test('Search không sửa bảng: mọi bước dùng đúng bảng đầu vào', () => {
    const table = buildHashTable(7, SAMPLE_KEYS)
    const steps = generate(table, 30)

    steps.forEach((step) => assert.equal(step.table, table))
    assert.equal(steps[0].operation, 'search')
    assert.equal(steps[0].key, 30)
  })

  test('Search: comparisons tăng đúng 1 mỗi bước so sánh, bằng 0 ở bước hash', () => {
    const table = buildHashTable(5, [0, 5, 10, 15, 1, 6, 2])

    for (const key of [0, 5, 10, 15, 20, 1, 6, 11, 2, 3, 4]) {
      const steps = generate(table, key)
      steps.slice(1).forEach((step, index) => {
        const previous = steps[index]
        const expected = step.pseudocodeLine === 3 ? previous.comparisons + 1 : previous.comparisons
        assert.equal(step.comparisons, expected, `khóa ${key}, bước ${index + 1}`)
      })
      assertHashStepInvariants(steps)
    }
  })

  test('Search từ chối khóa không nguyên', () => {
    assert.throws(() => generate(createHashTable(7), Number.NaN), TypeError)
  })
}

// Hash table insert.
{
  const SAMPLE_KEYS = [15, 8, 22, 3, 11, 30]
  const pseudocode = insert.chainingInsertPseudocode

  function generate(table, key) {
    return insert.generateHashTableInsertSteps(table, key)
  }

  const keyOf = (step, id) => step.table.buckets.flat().find((entry) => entry.id === id)?.key

  test('Insert chaining export mã giả 5 dòng', () => {
    assert.equal(pseudocode.length, 5)
  })

  test('Insert vào ô rỗng: bước 0, tính hash (dòng 1), nối vào cuối (dòng 5), 0 phép so sánh', () => {
    const table = buildHashTable(7, SAMPLE_KEYS)
    const steps = generate(table, 5)

    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 1, 5])
    assert.match(lineText(pseudocode, steps[1]), /key mod m/)
    assert.match(lineText(pseudocode, steps[2]), /cuối bucket\[i\]/)

    assert.equal(steps[0].hashIndex, null)
    assert.equal(steps[1].hashIndex, 5)
    assert.equal(steps[1].currentBucket, 5)

    const last = steps.at(-1)
    assert.equal(last.result, 'inserted')
    assert.equal(last.comparisons, 0)
    assert.equal(last.insertedEntryId, 'e7')
    assert.deepEqual(last.table.buckets[5], [{ id: 'e7', key: 5 }])
    assertHashStepInvariants(steps)
  })

  test('Insert khóa mới vào chain [15, 8, 22]: so sánh cả 3 khóa rồi nối cuối, comparisons = 3', () => {
    const table = buildHashTable(7, SAMPLE_KEYS)
    const steps = generate(table, 29)

    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 1, 3, 3, 3, 5])
    assert.match(lineText(pseudocode, steps[2]), /e\.key == key/)
    assert.deepEqual(steps.slice(2, 5).map((step) => keyOf(step, step.currentEntryId)), [15, 8, 22])
    assert.deepEqual(steps.map((step) => step.comparisons), [0, 0, 1, 2, 3, 3])
    assert.deepEqual(steps[4].pathEntryIds, ['e1', 'e2', 'e3'])

    const last = steps.at(-1)
    assert.equal(last.result, 'inserted')
    assert.equal(last.currentEntryId, null)
    assert.deepEqual(last.table.buckets[1].map((entry) => entry.key), [15, 8, 22, 29])
    assertHashStepInvariants(steps)
  })

  test('Insert khóa trùng: dừng ở phần tử bằng khóa, dòng 4, bảng giữ nguyên', () => {
    const table = buildHashTable(7, SAMPLE_KEYS)
    const steps = generate(table, 8)

    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 1, 3, 3, 4])
    assert.match(lineText(pseudocode, steps.at(-1)), /đã tồn tại/)

    const last = steps.at(-1)
    assert.equal(last.result, 'duplicate')
    assert.equal(last.comparisons, 2, 'bước kết luận không tăng comparisons')
    assert.equal(last.foundEntryId, 'e2')
    assert.equal(last.insertedEntryId, null)
    assert.deepEqual(toKeys(last.table), toKeys(table))
    assertHashStepInvariants(steps)
  })

  test('Insert chốt bảng: steps.at(-1).table là bảng mới, bảng đầu vào và các bước trước không đổi', () => {
    const table = buildHashTable(7, [15])
    const steps = generate(table, 8)

    assert.deepEqual(toKeys(table), [15])
    steps.slice(0, -1).forEach((step) => assert.deepEqual(toKeys(step.table), [15]))
    assert.deepEqual(toKeys(steps.at(-1).table), [15, 8])
  })

  test('Insert lưu dữ liệu ở trường bước: bước 0 không có hash, mọi bước giữ operation và key', () => {
    const steps = generate(createHashTable(5), 42)

    assert.equal(steps[0].operation, 'insert')
    assert.equal(steps[0].key, 42)
    assert.equal(steps[0].currentBucket, null)
    assert.equal(steps[1].hashIndex, 2)
    assertHashStepInvariants(steps)
  })

  test('Insert từ chối khóa không nguyên', () => {
    assert.throws(() => generate(createHashTable(7), 2.5), TypeError)
  })
}

// Hash table delete.
{
  const SAMPLE_KEYS = [15, 8, 22, 3, 11, 30]
  const pseudocode = remove.chainingDeletePseudocode

  function generate(table, key) {
    return remove.generateHashTableDeleteSteps(table, key)
  }

  test('Delete chaining export mã giả 5 dòng', () => {
    assert.equal(pseudocode.length, 5)
  })

  test('Delete 8 ở giữa chain [15, 8, 22]: so 2 khóa rồi xóa ở dòng 4, comparisons = 2', () => {
    const table = buildHashTable(7, SAMPLE_KEYS)
    const steps = generate(table, 8)
    const last = steps.at(-1)

    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 1, 3, 3, 4])
    assert.match(lineText(pseudocode, steps[2]), /e\.key == key/)
    assert.match(lineText(pseudocode, last), /xóa e khỏi bucket\[i\]/)
    assert.equal(last.result, 'deleted')
    assert.equal(last.comparisons, 2)
    assert.deepEqual(last.table.buckets[1].map((entry) => entry.key), [15, 22])
    assertHashStepInvariants(steps)
  })

  test('Delete không để id treo: bước xóa đặt currentEntryId/foundEntryId = null, pathEntryIds bỏ phần tử đã xóa', () => {
    const steps = generate(buildHashTable(7, SAMPLE_KEYS), 8)
    const beforeLast = steps.at(-2)
    const last = steps.at(-1)

    assert.equal(beforeLast.currentEntryId, 'e2')
    assert.equal(hasEntry(beforeLast.table, 'e2'), true, 'bước so sánh vẫn thấy phần tử')
    assert.equal(hasEntry(last.table, 'e2'), false)
    assert.equal(last.currentEntryId, null)
    assert.equal(last.foundEntryId, null)
    assert.deepEqual(last.pathEntryIds, ['e1'])
    assertHashStepInvariants(steps)
  })

  test('Delete chốt bảng: bảng đầu vào và các bước trước vẫn còn khóa, chỉ bước cuối mất khóa', () => {
    const table = buildHashTable(7, SAMPLE_KEYS)
    const steps = generate(table, 30)

    assert.equal(containsKey(table, 30), true)
    steps.slice(0, -1).forEach((step) => assert.equal(containsKey(step.table, 30), true))
    assert.equal(containsKey(steps.at(-1).table, 30), false)
    assert.deepEqual(toKeys(steps.at(-1).table), [15, 8, 22, 3, 11])
  })

  test('Delete khóa vắng 29 (cùng ô 1): so cả chain, kết luận ở dòng 5, không tăng comparisons, bảng giữ nguyên', () => {
    const table = buildHashTable(7, SAMPLE_KEYS)
    const steps = generate(table, 29)
    const last = steps.at(-1)

    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 1, 3, 3, 3, 5])
    assert.match(lineText(pseudocode, last), /không tìm thấy/)
    assert.equal(last.result, 'not-found')
    assert.equal(last.comparisons, 3)
    assert.equal(last.comparisons, steps.at(-2).comparisons)
    assert.equal(last.table, table)
    assertHashStepInvariants(steps)
  })

  test('Delete trên ô rỗng: 0 phép so sánh', () => {
    const steps = generate(createHashTable(7), 4)

    assert.deepEqual(steps.map((step) => step.pseudocodeLine), [null, 1, 5])
    assert.equal(steps.at(-1).comparisons, 0)
    assertHashStepInvariants(steps)
  })

  test('Delete từng khóa của bảng mẫu: mỗi lần chỉ mất đúng khóa đó', () => {
    let table = buildHashTable(7, SAMPLE_KEYS)
    const remaining = [...SAMPLE_KEYS]

    for (const key of [22, 15, 3, 30, 11, 8]) {
      const steps = generate(table, key)
      assertHashStepInvariants(steps)
      table = steps.at(-1).table
      remaining.splice(remaining.indexOf(key), 1)
      assert.deepEqual([...toKeys(table)].sort((a, b) => a - b), [...remaining].sort((a, b) => a - b))
    }
  })
}

// Hash table probing steps.
{
  const SAMPLE_KEYS = [15, 8, 22, 3, 11, 30]
  const build = (capacity, keys) => buildHashTable(capacity, keys, 'probing')
  const deleteKey = (table, key) => removeEntry(table, findEntry(table, key).id)
  const lines = (steps) => steps.map((step) => step.pseudocodeLine)

  const cellsOf = (table) => table.cells.map((cell) => {
    if (cell.kind === 'occupied') return cell.key
    return cell.kind === 'tombstone' ? 'DEL' : '·'
  })

  const runSearch = (table, key) => search.generateHashTableSearchSteps(table, key)
  const runInsert = (table, key) => insert.generateHashTableInsertSteps(table, key)
  const runDelete = (table, key) => remove.generateHashTableDeleteSteps(table, key)

  test('Probing export mã giả: Insert 9 dòng, Search 8 dòng, Delete 8 dòng', () => {
    assert.equal(insert.probingInsertPseudocode.length, 9)
    assert.equal(search.probingSearchPseudocode.length, 8)
    assert.equal(remove.probingDeletePseudocode.length, 8)
  })

  test('Bảng mẫu probing: Search 30 dò ô 2..6, probes = 5, comparisons = 5, tìm thấy ở dòng 7', () => {
    const steps = runSearch(build(7, SAMPLE_KEYS), 30)
    const last = steps.at(-1)
    const pseudocode = search.probingSearchPseudocode

    assert.deepEqual(lines(steps), [null, 1, 3, 6, 3, 6, 3, 6, 3, 6, 3, 6, 7])
    assert.match(lineText(pseudocode, steps[1]), /key mod m/)
    assert.match(lineText(pseudocode, steps[2]), /\(i \+ j\) mod m/)
    assert.match(lineText(pseudocode, steps[3]), /T\[p\]\.key == key/)
    assert.match(lineText(pseudocode, last), /return p/)
    assert.deepEqual(last.probedBuckets, [2, 3, 4, 5, 6])
    assert.equal(last.probes, 5)
    assert.equal(last.comparisons, 5)
    assert.equal(last.result, 'found')
    assert.equal(last.foundEntryId, 'e6')
    assert.equal(last.currentBucket, 6)
    assertHashStepInvariants(steps)
  })

  test('Bảng mẫu probing: Search 9 dò ô 2..6 rồi gặp ô 0 trống, probes = 6, comparisons = 5', () => {
    const steps = runSearch(build(7, SAMPLE_KEYS), 9)
    const last = steps.at(-1)

    assert.deepEqual(lines(steps).slice(-3), [6, 3, 4])
    assert.match(lineText(search.probingSearchPseudocode, last), /trống/)
    assert.deepEqual(last.probedBuckets, [2, 3, 4, 5, 6, 0])
    assert.equal(last.probes, 6)
    assert.equal(last.comparisons, 5)
    assert.equal(last.result, 'not-found')
    assert.equal(last.currentEntryId, null)
    assertHashStepInvariants(steps)
  })

  test('Tombstone: m = 7, chèn 3, 10, 17, xóa 10 rồi Search 17 → probes = 3, comparisons = 2', () => {
    const table = deleteKey(build(7, [3, 10, 17]), 10)
    const steps = runSearch(table, 17)
    const last = steps.at(-1)

    assert.deepEqual(lines(steps), [null, 1, 3, 6, 3, 5, 3, 6, 7])
    assert.match(lineText(search.probingSearchPseudocode, steps[5]), /tombstone/)
    assert.equal(steps[5].comparisons, 1, 'ô tombstone không tính so sánh')
    assert.equal(last.result, 'found')
    assert.equal(last.probes, 3)
    assert.equal(last.comparisons, 2)
    assertHashStepInvariants(steps)
  })

  test('Search/Delete khóa vắng trên bảng đầy khóa (m = 3) dừng sau đúng m lần dò ở dòng 8', () => {
    const table = build(3, [0, 1, 2])

    for (const steps of [runSearch(table, 5), runDelete(table, 5)]) {
      const last = steps.at(-1)
      assert.equal(last.pseudocodeLine, 8)
      assert.deepEqual(last.probedBuckets, [2, 0, 1])
      assert.equal(last.probes, 3)
      assert.equal(last.comparisons, 3)
      assert.equal(last.comparisons, steps.at(-2).comparisons, 'bước kết luận không tăng')
      assert.equal(last.result, 'not-found')
      assertHashStepInvariants(steps)
    }
    assert.match(lineText(search.probingSearchPseudocode, runSearch(table, 5).at(-1)), /không tìm thấy/)
  })

  test('Search trên bảng toàn tombstone (m = 3): dò đủ 3 ô, 0 phép so sánh, kết luận ở dòng 8', () => {
    let table = build(3, [0, 1, 2])
    for (const key of [0, 1, 2]) table = deleteKey(table, key)

    const last = runSearch(table, 5).at(-1)
    assert.equal(last.pseudocodeLine, 8)
    assert.equal(last.probes, 3)
    assert.equal(last.comparisons, 0)
  })

  test('Insert 9 vào bảng mẫu: dò ô 2..6, gặp ô 0 trống (dòng 4) rồi đặt khóa (dòng 9)', () => {
    const steps = runInsert(build(7, SAMPLE_KEYS), 9)
    const last = steps.at(-1)
    const pseudocode = insert.probingInsertPseudocode

    assert.deepEqual(lines(steps), [null, 1, 3, 6, 3, 6, 3, 6, 3, 6, 3, 6, 3, 4, 9])
    assert.match(lineText(pseudocode, steps.at(-2)), /trống/)
    assert.match(lineText(pseudocode, last), /T\[vt\] = key/)
    assert.equal(last.result, 'inserted')
    assert.equal(last.probes, 6)
    assert.equal(last.comparisons, 5)
    assert.equal(last.currentBucket, 0)
    assert.deepEqual(cellsOf(last.table), [9, 15, 8, 22, 3, 11, 30])
    assert.equal(last.insertedEntryId, 'e7')
    assertHashStepInvariants(steps)
  })

  test('Insert kiểm trùng qua tombstone: 17 đã có phía sau tombstone ô 4 → "đã tồn tại", không đặt vào tombstone', () => {
    const table = deleteKey(build(7, [3, 10, 17]), 10)
    const steps = runInsert(table, 17)
    const last = steps.at(-1)

    assert.deepEqual(lines(steps), [null, 1, 3, 6, 3, 5, 3, 6, 7])
    assert.match(lineText(insert.probingInsertPseudocode, last), /đã tồn tại/)
    assert.equal(last.result, 'duplicate')
    assert.equal(last.probes, 3)
    assert.equal(last.comparisons, 2)
    assert.equal(last.table, table)
    assertHashStepInvariants(steps)
  })

  test('Insert 24 dùng lại tombstone đầu tiên (ô 4) sau khi dò tới ô trống để kiểm trùng', () => {
    const table = deleteKey(build(7, [3, 10, 17]), 10)
    const steps = runInsert(table, 24)
    const last = steps.at(-1)

    assert.deepEqual(lines(steps), [null, 1, 3, 6, 3, 5, 3, 6, 3, 4, 9])
    assert.equal(last.currentBucket, 4)
    assert.equal(last.probes, 4)
    assert.equal(last.comparisons, 2)
    assert.deepEqual(cellsOf(last.table), ['·', '·', '·', 3, 24, 17, '·'])
    assertHashStepInvariants(steps)
  })

  test('Insert vào bảng đầy khóa (m = 3): khóa mới → "bảng đầy" ở dòng 8, khóa trùng → "đã tồn tại"', () => {
    const table = build(3, [0, 1, 2])
    const full = runInsert(table, 3)
    const duplicate = runInsert(table, 2)

    assert.equal(full.at(-1).pseudocodeLine, 8)
    assert.match(lineText(insert.probingInsertPseudocode, full.at(-1)), /bảng đầy/)
    assert.equal(full.at(-1).result, 'full')
    assert.equal(full.at(-1).probes, 3)
    assert.equal(full.at(-1).comparisons, 3)
    assert.equal(full.at(-1).table, table)

    assert.equal(duplicate.at(-1).result, 'duplicate')
    assert.equal(duplicate.at(-1).probes, 1)
    assertHashStepInvariants(full)
    assertHashStepInvariants(duplicate)
  })

  test('Insert vào bảng toàn tombstone (m = 3): dò đủ m ô để kiểm trùng rồi dùng tombstone đầu tiên', () => {
    let table = build(3, [0, 1, 2])
    for (const key of [0, 1, 2]) table = deleteKey(table, key)

    const steps = runInsert(table, 5)
    const last = steps.at(-1)

    assert.deepEqual(lines(steps), [null, 1, 3, 5, 3, 5, 3, 5, 9])
    assert.equal(last.result, 'inserted')
    assert.equal(last.probes, 3)
    assert.equal(last.comparisons, 0)
    assert.deepEqual(cellsOf(last.table), ['DEL', 'DEL', 5])
    assertHashStepInvariants(steps)
  })

  test('m = 1: Search thấy, Search vắng dừng sau 1 lần dò, Insert báo đầy, Delete thành tombstone', () => {
    const table = build(1, [4])

    assert.equal(runSearch(table, 4).at(-1).result, 'found')
    assert.equal(runSearch(table, 9).at(-1).pseudocodeLine, 8)
    assert.equal(runSearch(table, 9).at(-1).probes, 1)
    assert.equal(runInsert(table, 9).at(-1).result, 'full')

    const deleted = runDelete(table, 4).at(-1).table
    assert.deepEqual(cellsOf(deleted), ['DEL'])
    const again = runDelete(deleted, 4).at(-1)
    assert.equal(again.result, 'not-found')
    assert.equal(again.probes, 1)
    assert.equal(again.comparisons, 0)
  })

  test('Delete probing: ô thành tombstone ở dòng 7, không để id treo, Search khóa phía sau vẫn thấy', () => {
    const table = build(7, [3, 10, 17])
    const steps = runDelete(table, 10)
    const last = steps.at(-1)

    assert.deepEqual(lines(steps), [null, 1, 3, 6, 3, 6, 7])
    assert.match(lineText(remove.probingDeletePseudocode, last), /tombstone/)
    assert.equal(hasEntry(steps.at(-2).table, 'e2'), true)
    assert.equal(last.result, 'deleted')
    assert.equal(last.currentEntryId, null)
    assert.equal(last.foundEntryId, null)
    assert.deepEqual(last.pathEntryIds, ['e1'])
    assert.equal(last.currentBucket, 4)
    assert.deepEqual(cellsOf(last.table), ['·', '·', '·', 3, 'DEL', 17, '·'])
    assert.deepEqual(toKeys(table), [3, 10, 17], 'bảng đầu vào giữ nguyên')
    assertHashStepInvariants(steps)

    assert.equal(runSearch(last.table, 17).at(-1).result, 'found')
  })
}
