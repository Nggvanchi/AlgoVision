export function getArrayElement(numbers, index) {
  validateArray(numbers)
  validateIndex(index, numbers.length, false)

  return numbers[index]
}

export function appendArrayElement(numbers, value) {
  validateArray(numbers)
  validateValue(value)

  return [...numbers, value]
}

export function insertArrayElement(numbers, index, value) {
  validateArray(numbers)
  validateIndex(index, numbers.length, true)
  validateValue(value)

  const result = [...numbers]
  result.splice(index, 0, value)

  return result
}

export function removeArrayElement(numbers, index) {
  validateArray(numbers)

  if (numbers.length === 0) {
    throw new RangeError('Không thể xóa phần tử vì mảng đang rỗng.')
  }

  validateIndex(index, numbers.length, false)

  const result = [...numbers]
  const [removedValue] = result.splice(index, 1)

  return {
    numbers: result,
    removedValue,
  }
}

export function findArrayElement(numbers, target) {
  validateArray(numbers)
  validateValue(target)

  for (let index = 0; index < numbers.length; index += 1) {
    if (numbers[index] === target) {
      return index
    }
  }

  return -1
}

function validateArray(numbers) {
  if (!Array.isArray(numbers)) {
    throw new TypeError('Dữ liệu phải là một mảng.')
  }
}

function validateValue(value) {
  if (!Number.isFinite(value)) {
    throw new TypeError('Giá trị phải là một số hữu hạn.')
  }
}

function validateIndex(index, length, allowEnd) {
  if (!Number.isInteger(index)) {
    throw new TypeError('Index phải là một số nguyên.')
  }

  const upperBound = allowEnd ? length : length - 1

  if (index < 0 || index > upperBound) {
    throw new RangeError('Index nằm ngoài phạm vi cho phép.')
  }
}

const INITIAL_CAPACITY = 2
const MAX_CAPACITY = 64

export function createDynamicArray() {
  return { values: [], capacity: INITIAL_CAPACITY, copyCount: 0 }
}

export function appendDynamicArray(snapshot, value) {
  const { values, capacity, copyCount } = snapshot ?? {}
  if (!Array.isArray(values) || !Number.isInteger(capacity) ||
      capacity < INITIAL_CAPACITY || capacity > MAX_CAPACITY || (capacity & (capacity - 1)) ||
      values.length > capacity || copyCount !== capacity - INITIAL_CAPACITY) {
    throw new TypeError('Trạng thái Dynamic Array không hợp lệ.')
  }
  for (const entry of values) validateValue(entry)
  validateValue(value)

  const needsResize = values.length === capacity
  if (needsResize && capacity === MAX_CAPACITY) {
    throw new RangeError(`Dynamic Array đã đạt giới hạn ${MAX_CAPACITY} phần tử.`)
  }

  // Sao chép snapshot ở mọi lần Append; bộ đếm chỉ ghi chi phí chuyển ô do resize trong mô hình.
  return {
    values: [...values, value],
    capacity: needsResize ? capacity * 2 : capacity,
    copyCount: copyCount + (needsResize ? values.length : 0),
  }
}

export function createStaticArray() {
  return [10, 20, 30, 40, 50]
}

export function updateStaticArray(numbers, index, value) {
  validateArray(numbers)
  if (numbers.length !== 5) {
    throw new RangeError('Static Array phải có đúng 5 phần tử.')
  }
  validateIndex(index, numbers.length, false)
  validateValue(value)

  return replaceArrayElement(numbers, index, value)
}

function replaceArrayElement(numbers, index, value) {
  const result = [...numbers]
  result[index] = value
  return result
}

export function createMatrix() {
  return [10, 20, 30, 40, 50, 60]
}

function getMatrixIndex(values, row, column) {
  validateArray(values)
  if (values.length !== 6) {
    throw new RangeError('Matrix phải có đúng 6 phần tử.')
  }
  validateIndex(row, 2, false)
  validateIndex(column, 3, false)
  for (const value of values) validateValue(value)
  return row * 3 + column
}

export function getMatrixElement(values, row, column) {
  return values[getMatrixIndex(values, row, column)]
}

export function updateMatrixElement(values, row, column, value) {
  const index = getMatrixIndex(values, row, column)
  validateValue(value)
  return replaceArrayElement(values, index, value)
}
