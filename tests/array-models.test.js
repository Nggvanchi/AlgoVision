import test from 'node:test'
import assert from 'node:assert/strict'
import * as array from '../src/structures/array.js'
import { getArrayElement, appendArrayElement, insertArrayElement, removeArrayElement, findArrayElement } from '../src/structures/array.js'
import { deepFreeze } from './helpers/deep-freeze.js'

// Array.
{
  test('truy cập phần tử theo index', () => {
    assert.equal(getArrayElement([10, 20, 30], 1), 20)
  })

  test('thêm phần tử vào cuối mảng', () => {
    const original = [10, 20]
    const result = appendArrayElement(original, 30)

    assert.deepEqual(result, [10, 20, 30])
    assert.deepEqual(original, [10, 20])
    assert.notEqual(result, original)
  })

  test('chèn phần tử vào đầu mảng', () => {
    assert.deepEqual(
      insertArrayElement([20, 30], 0, 10),
      [10, 20, 30],
    )
  })

  test('chèn phần tử vào giữa mảng', () => {
    assert.deepEqual(
      insertArrayElement([10, 30], 1, 20),
      [10, 20, 30],
    )
  })

  test('chèn phần tử vào cuối mảng bằng index length', () => {
    assert.deepEqual(
      insertArrayElement([10, 20], 2, 30),
      [10, 20, 30],
    )
  })

  test('chèn phần tử vào mảng rỗng', () => {
    assert.deepEqual(insertArrayElement([], 0, 10), [10])
  })

  test('xóa phần tử và trả về giá trị đã xóa', () => {
    const result = removeArrayElement([10, 20, 30], 1)

    assert.deepEqual(result, {
      numbers: [10, 30],
      removedValue: 20,
    })
  })

  test('xóa phần tử duy nhất trong mảng', () => {
    assert.deepEqual(removeArrayElement([10], 0), {
      numbers: [],
      removedValue: 10,
    })
  })

  test('tìm vị trí xuất hiện đầu tiên của phần tử trùng lặp', () => {
    assert.equal(findArrayElement([10, 20, 10], 10), 0)
  })

  test('trả về -1 khi không tìm thấy giá trị', () => {
    assert.equal(findArrayElement([10, 20, 30], 99), -1)
  })

  test('từ chối index âm', () => {
    assert.throws(
      () => getArrayElement([10, 20], -1),
      RangeError,
    )
  })

  test('từ chối index lớn hơn phạm vi khi truy cập', () => {
    assert.throws(
      () => getArrayElement([10, 20], 2),
      RangeError,
    )
  })

  test('từ chối index không nguyên', () => {
    assert.throws(
      () => insertArrayElement([10, 20], 1.5, 30),
      TypeError,
    )
  })

  test('từ chối giá trị không phải số hữu hạn', () => {
    assert.throws(
      () => appendArrayElement([10], Infinity),
      TypeError,
    )
  })

  test('từ chối dữ liệu đầu vào không phải mảng', () => {
    assert.throws(
      () => appendArrayElement('10,20', 30),
      TypeError,
    )
  })

  // Xóa khi mảng rỗng nói rõ "đang rỗng" (như Stack/Queue); index sai trên mảng không rỗng giữ thông báo cũ.
  test('xóa khi mảng rỗng ném RangeError ghi rõ mảng đang rỗng', () => {
    assert.throws(() => removeArrayElement([], 0), (error) => error instanceof RangeError && /đang rỗng/.test(error.message))
  })

  test('xóa index sai trên mảng không rỗng giữ thông báo "ngoài phạm vi", không nhắc rỗng', () => {
    for (const index of [-1, 1, 5]) {
      assert.throws(
        () => removeArrayElement([10], index),
        (error) => error instanceof RangeError && /Index nằm ngoài phạm vi cho phép/.test(error.message) && !/rỗng/.test(error.message),
        `index ${index}`,
      )
    }
  })

  test('chèn index > 0 trên mảng rỗng vẫn ghi "ngoài phạm vi" (không đổi ngoài ca xóa)', () => {
    assert.throws(() => insertArrayElement([], 1, 10), (error) => error instanceof RangeError && /Index nằm ngoài phạm vi cho phép/.test(error.message))
  })

  test('EDU3A2 Array: oracle độc lập và cách ly mảng kết quả', () => {
    const input = Object.freeze([3, 1])
    const inserted = insertArrayElement(input, 1, 2)
    assert.deepEqual(inserted, [3, 2, 1])
    inserted[0] = 99
    assert.deepEqual(input, [3, 1])
    const original = Object.freeze([3, 2, 1])
    const removed = removeArrayElement(original, 1)
    assert.equal(removed.removedValue, 2)
    assert.deepEqual(removed.numbers, [3, 1])
    removed.numbers[0] = 99
    assert.deepEqual(original, [3, 2, 1])
    const duplicates = Object.freeze([5, 2, 2, 1])
    for (const [target, expected] of [[2, 1], [9, -1]]) {
      assert.equal(findArrayElement(duplicates, target), expected)
    }
    assert.equal(findArrayElement([], 2), -1)
    assert.deepEqual(duplicates, [5, 2, 2, 1])
    assert.throws(() => insertArrayElement(input, 3, 2), RangeError)
    assert.deepEqual(input, [3, 1])
  })
}

// Array model.
{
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
}

// Static array model.
{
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
}

// Matrix model.
{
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
}
