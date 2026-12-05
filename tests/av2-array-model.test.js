import test from 'node:test'
import assert from 'node:assert/strict'

import * as array from '../src/structures/array.js'
import { deepFreeze } from './helpers/deep-freeze.js'

test('Dynamic Array bắt đầu rỗng với capacity 2 và bộ đếm bằng 0', () => {
  assert.deepEqual(array.createDynamicArray(), { values: [], capacity: 2, copyCount: 0 })
})

test('Append khi còn chỗ giữ capacity và bộ đếm, không sửa snapshot cũ', () => {
  const initial = deepFreeze(array.createDynamicArray())
  const first = deepFreeze(array.appendDynamicArray(initial, -1.5))
  const second = array.appendDynamicArray(first, 0)

  assert.deepEqual(second, { values: [-1.5, 0], capacity: 2, copyCount: 0 })
  assert.deepEqual(first, { values: [-1.5], capacity: 2, copyCount: 0 })
  assert.deepEqual(initial.values, [])
})

test('Các mốc resize bảo toàn thứ tự, giá trị trùng và tổng copy count', () => {
  const values = [7, 7, 0, 7, -4.5, 0, 1, 2, 7]
  const capacities = [2, 2, 4, 4, 8, 8, 8, 8, 16]
  const copies = [0, 0, 2, 2, 6, 6, 6, 6, 14]
  let snapshot = array.createDynamicArray()

  for (let i = 0; i < values.length; i++) {
    const previous = deepFreeze(snapshot)
    snapshot = array.appendDynamicArray(previous, values[i])
    assert.equal(snapshot.capacity, capacities[i], `Capacity sau lần thêm ${i + 1}`)
    assert.equal(snapshot.copyCount, copies[i], `Copy count sau lần thêm ${i + 1}`)
    assert.deepEqual(snapshot.values, values.slice(0, i + 1), 'Giữ thứ tự và giá trị trùng')
    assert.ok(snapshot.values.length <= snapshot.capacity, 'Size phải nằm trong capacity')
    assert.deepEqual(previous.values, values.slice(0, i), 'Snapshot trước phải nguyên vẹn')
  }
})

test('Reset tạo trạng thái ban đầu độc lập với snapshot đã có dữ liệu', () => {
  let snapshot = array.createDynamicArray()
  for (const value of [2, 4, 6]) snapshot = array.appendDynamicArray(snapshot, value)
  deepFreeze(snapshot)

  assert.deepEqual(array.createDynamicArray(), { values: [], capacity: 2, copyCount: 0 })
  assert.deepEqual(snapshot, { values: [2, 4, 6], capacity: 4, copyCount: 2 })
})

test('Từ chối giá trị không hữu hạn và snapshot sai mà giữ nguyên dữ liệu', () => {
  const valid = deepFreeze({ values: [11], capacity: 2, copyCount: 0 })
  assert.deepEqual(array.appendDynamicArray(valid, 3).values, [11, 3])
  for (const value of [NaN, Infinity, -Infinity, '', '11', null]) {
    assert.throws(() => array.appendDynamicArray(valid, value), TypeError)
  }
  for (const invalid of [
    null,
    { ...valid, capacity: 3 },
    { ...valid, capacity: 128 },
    { ...valid, values: [1, 2, 3] },
    { ...valid, values: [NaN] },
    { ...valid, values: new Array(1) },
    { ...valid, copyCount: -1 },
  ]) {
    assert.throws(() => array.appendDynamicArray(deepFreeze(invalid), 1), TypeError)
  }
  assert.deepEqual(valid, { values: [11], capacity: 2, copyCount: 0 })
})

test('Giới hạn 64 cho phép đầy rồi từ chối Append mà không thay đổi snapshot', () => {
  const values = Array.from({ length: 64 }, (_, i) => i)
  const full = deepFreeze(values.reduce(array.appendDynamicArray, array.createDynamicArray()))

  assert.deepEqual(full, { values, capacity: 64, copyCount: 62 })
  assert.throws(() => array.appendDynamicArray(full, 64), RangeError)
  assert.deepEqual(full, { values, capacity: 64, copyCount: 62 })
})
