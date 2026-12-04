export function readInsertValue(input) {
  const rawValue = input.value.trim()

  if (rawValue === '') {
    throw new TypeError('Vui lòng nhập giá trị cần thêm.')
  }

  const value = Number(rawValue)

  if (!Number.isFinite(value)) {
    throw new TypeError('Giá trị phải là số hữu hạn.')
  }

  return value
}

export function showStatus(status, message, isError = false) {
  status.textContent = message
  status.classList.toggle('is-error', isError)
}

export function fillText(cells, values) {
  for (const [key, element] of Object.entries(cells)) {
    if (element) element.textContent = values[key] ?? ''
  }
}

export function setText(element, text) {
  if (element) element.textContent = text
}
