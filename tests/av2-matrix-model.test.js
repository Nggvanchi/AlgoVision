import assert from 'node:assert/strict'
import test from 'node:test'
import * as array from '../src/structures/array.js'
import { deepFreeze } from './helpers/deep-freeze.js'

const initial = [10, 20, 30, 40, 50, 60]

test('MAT-01: Matrix khởi tạo 2×3 dưới dạng sáu giá trị row-major', () => {
  assert.deepEqual(array.createMatrix(), initial)
})

test('MAT-02/03: cả sáu tọa độ đọc đúng ô theo thứ tự hàng rồi cột', () => {
  const values = deepFreeze(array.createMatrix())
  for (const [row, column, expected] of [
    [0, 0, 10], [0, 1, 20], [0, 2, 30], [1, 0, 40], [1, 1, 50], [1, 2, 60],
  ]) {
    assert.equal(array.getMatrixElement(values, row, column), expected)
  }
})

test('MAT-04/05: Update chỉ đổi một ô và giữ cả hai snapshot đã đóng băng', () => {
  const original = deepFreeze(array.createMatrix())
  const changed = deepFreeze(array.updateMatrixElement(original, 1, 0, -2.5))
  const updated = array.updateMatrixElement(changed, 0, 2, 7)
  assert.notEqual(changed, original)
  assert.notEqual(updated, changed)
  assert.deepEqual(updated, [10, 20, 7, -2.5, 50, 60])
  assert.deepEqual(changed, [10, 20, 30, -2.5, 50, 60])
  assert.deepEqual(original, initial)
})

test('MAT-06: kiểm tra riêng hàng và cột, kể cả tọa độ sai ánh xạ vào ô có thật', () => {
  const values = deepFreeze(array.createMatrix())
  for (const [row, column] of [[-1, 0], [2, 0], [1, -1], [0, 3], [-1, 3], [2, -1]]) {
    assert.throws(() => array.getMatrixElement(values, row, column), RangeError)
    assert.throws(() => array.updateMatrixElement(values, row, column, 3), RangeError)
  }
  assert.deepEqual(values, initial)
})

test('MAT-07: tọa độ nguyên đúng kiểu và Update chỉ nhận số hữu hạn', () => {
  const values = deepFreeze(array.createMatrix())
  for (const bad of ['1', null, true, 0.5, NaN, Infinity, -Infinity]) {
    for (const [row, column] of [[bad, 1], [0, bad]]) {
      assert.throws(() => array.getMatrixElement(values, row, column), TypeError)
      assert.throws(() => array.updateMatrixElement(values, row, column, 3), TypeError)
    }
  }
  for (const bad of ['3', null, true, NaN, Infinity, -Infinity]) {
    assert.throws(() => array.updateMatrixElement(values, 1, 1, bad), TypeError)
  }
  assert.deepEqual(values, initial)
})

test('MAT-07: Access và Update từ chối snapshot sai kiểu, độ dài hoặc ô không hữu hạn', () => {
  for (const [values, error] of [
    [null, TypeError], [[], RangeError], [[...initial, 70], RangeError],
    [Array(6), TypeError], [[10, 20, 30, 40, 50, Infinity], TypeError],
  ]) {
    assert.throws(() => array.getMatrixElement(values, 0, 0), error)
    assert.throws(() => array.updateMatrixElement(values, 0, 0, 1), error)
  }
})

test('MAT-08: Reset tạo snapshot độc lập với dữ liệu trước và những lần reset khác', () => {
  const before = deepFreeze(array.updateMatrixElement(array.createMatrix(), 1, 2, 3))
  const reset = array.createMatrix()
  const again = array.createMatrix()
  assert.notEqual(reset, before)
  assert.notEqual(reset, again)
  assert.deepEqual(reset, initial)
  reset[5] = 9
  assert.deepEqual(again, initial)
  assert.equal(before[5], 3)
})
