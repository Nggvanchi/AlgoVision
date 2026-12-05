import test from 'node:test'
import assert from 'node:assert/strict'

import * as array from '../src/structures/array.js'
import { deepFreeze } from './helpers/deep-freeze.js'

test('STA-01: Static Array khởi tạo đúng năm phần tử', () => {
  assert.deepEqual(array.createStaticArray(), [10, 20, 30, 40, 50])
})

test('STA-02: Access đọc phần tử đầu, giữa và cuối', () => {
  const values = deepFreeze(array.createStaticArray())
  assert.equal(array.getArrayElement(values, 0), 10)
  assert.equal(array.getArrayElement(values, 2), 30)
  assert.equal(array.getArrayElement(values, 4), 50)
  assert.deepEqual(values, [10, 20, 30, 40, 50])
})

test('STA-03/STA-06: Update chỉ đổi đúng index và giữ snapshot trước', () => {
  const initial = deepFreeze(array.createStaticArray())
  const next = deepFreeze(array.updateStaticArray(initial, 2, 99))

  assert.deepEqual(next, [10, 20, 99, 40, 50])
  assert.deepEqual(initial, [10, 20, 30, 40, 50])
  assert.deepEqual(array.updateStaticArray(next, 4, 9), [10, 20, 99, 40, 9])
  assert.deepEqual(next, [10, 20, 99, 40, 50])
})

test('STA-04/STA-05: Nhiều Update giữ length và hỗ trợ giá trị âm, 0, thực, trùng', () => {
  let values = array.createStaticArray()
  for (const [index, value] of [[4, -8], [1, 0], [3, 1.25], [0, 1.25]]) {
    values = array.updateStaticArray(values, index, value)
    assert.equal(values.length, 5)
  }
  assert.deepEqual(values, [1.25, 0, 30, 1.25, -8])
})

test('STA-07: Access và Update từ chối index lỗi; Update từ chối giá trị không hữu hạn', () => {
  const values = deepFreeze(array.createStaticArray())
  assert.equal(typeof array.updateStaticArray, 'function')

  for (const index of [-1, 5, 2.5, NaN, Infinity, '2']) {
    const error = Number.isInteger(index) ? RangeError : TypeError
    assert.throws(() => array.getArrayElement(values, index), error)
    assert.throws(() => array.updateStaticArray(values, index, 99), error)
  }
  for (const value of [NaN, Infinity, -Infinity, '7', '', null]) {
    assert.throws(() => array.updateStaticArray(values, 2, value), TypeError)
  }
  assert.throws(() => array.updateStaticArray([10, 20], 0, 1), RangeError)
  assert.deepEqual(values, [10, 20, 30, 40, 50])
})

test('STA-08: Reset tạo lại dữ liệu ban đầu độc lập', () => {
  const changed = deepFreeze(array.updateStaticArray(array.createStaticArray(), 0, -10))
  assert.deepEqual(array.createStaticArray(), [10, 20, 30, 40, 50])
  assert.deepEqual(changed, [-10, 20, 30, 40, 50])
})
