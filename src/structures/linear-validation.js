export function validateArrayType(values, name) {
  if (!Array.isArray(values)) {
    throw new TypeError(`${name} phải là một mảng.`)
  }
}

export function validateValue(value) {
  if (!Number.isFinite(value)) {
    throw new TypeError('Giá trị cần thêm phải là số hữu hạn.')
  }
}
