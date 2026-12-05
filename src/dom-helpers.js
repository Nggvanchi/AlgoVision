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

export function createLinearCell(document, kind, value) {
  const cell = document.createElement('div')
  cell.className = `${kind}-cell`

  const valueElement = document.createElement('span')
  valueElement.className = `${kind}-cell-value`
  valueElement.textContent = String(value)
  cell.append(valueElement)

  return cell
}

export function bindOperation(button, status, operation) {
  button.addEventListener('click', () => {
    try {
      operation()
    } catch (error) {
      showStatus(status, error.message, true)
    }
  })
}
