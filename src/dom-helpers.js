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

// Keep inline live regions stable when the outcome is unchanged.
export function writeFeedback(node, state, message = '') {
  if (node.textContent !== message) node.textContent = message
  if (state) node.dataset.state = state
  else node.removeAttribute('data-state')
}

export function fillSelect(select, entries) {
  const doc = select.ownerDocument
  select.replaceChildren(...entries.map(([value, label]) => {
    const option = doc.createElement('option')
    option.value = value
    option.textContent = label
    return option
  }))
}

export function clearInputFeedback(form, feedback) {
  for (const field of form.querySelectorAll('[aria-invalid]')) field.removeAttribute('aria-invalid')
  writeFeedback(feedback)
}

export function showInputError(message, text, input) {
  if (message) {
    message.textContent = text
    message.hidden = text === ''
  }
  input?.setAttribute('aria-invalid', String(text !== ''))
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

export function splitInput(value) {
  const input = value.trim()
  return input ? input.split(/\s*,\s*|\s+/) : []
}
