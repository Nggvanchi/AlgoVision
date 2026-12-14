import { bindOperation, createLinearCell, readInsertValue, showStatus } from './dom-helpers.js'

const initialValues = [10, 20, 30]

export function mountLinearView(document, kind, [insert, remove, peek], [add, take, inspect], endpoints) {
  const $ = suffix => document.getElementById(kind + '-' + suffix)
  const elements = {
    visualizer: $('visualizer'), input: $('value'), status: $('status'),
    [add + 'Button']: $(add), [take + 'Button']: $(take), [inspect + 'Button']: $(inspect), resetButton: $('reset'),
  }
  const missing = Object.keys(elements).find(key => !elements[key])
  if (missing) throw new Error(`Không tìm thấy phần tử giao diện: ${missing}`)

  const { input, visualizer, status, resetButton } = elements
  const title = kind === 'stack' ? 'Stack' : 'Queue'
  const pascal = operation => operation[0].toUpperCase() + operation.slice(1)
  let values = [...initialValues]
  const label = (tag, name, text) => {
    const element = document.createElement(tag)
    element.className = kind + '-' + name
    element.textContent = text
    return element
  }
  function render() {
    if (!values.length) {
      visualizer.replaceChildren(label('p', 'empty', `${title} đang rỗng.`))
      return
    }
    visualizer.replaceChildren(...values.map((value, index) => {
      const cell = createLinearCell(document, kind, value)
      for (const [end, name] of endpoints) {
        if (index !== (end ? values.length - 1 : 0)) continue
        cell.classList.add('is-' + name)
        cell.append(label('span', name + '-label', name.toUpperCase()))
      }
      return cell
    }))
  }

  input.addEventListener('input', () => {
    if (!input.hasAttribute('aria-invalid')) return
    input.removeAttribute('aria-invalid')
    showStatus(status, '')
  })
  bindOperation(elements[add + 'Button'], status, () => {
    let value
    try {
      value = readInsertValue(input)
    } catch (error) {
      input.setAttribute('aria-invalid', 'true')
      input.focus()
      throw error
    }
    input.removeAttribute('aria-invalid')
    values = insert(values, value)
    render()
    showStatus(status, `Đã ${pascal(add)} ${value} vào ${title}.`)
    input.value = ''
  })
  bindOperation(elements[take + 'Button'], status, () => {
    const result = remove(values)
    values = result[kind]
    render()
    showStatus(status, `Đã ${pascal(take)} phần tử ${result[kind === 'stack' ? 'poppedValue' : 'dequeuedValue']}.`)
  })
  bindOperation(elements[inspect + 'Button'], status, () => {
    const value = peek(values)
    showStatus(status, kind === 'stack' ? `Phần tử trên đỉnh Stack là ${value}.` : `Phần tử đầu hàng đợi (Front) là ${value}.`)
  })
  resetButton.addEventListener('click', () => {
    input.removeAttribute('aria-invalid')
    values = [...initialValues]
    render()
    showStatus(status, `Đã khôi phục ${title} ban đầu.`)
    input.value = ''
  })
  render()
  showStatus(status, `${title} Visualizer đã sẵn sàng.`)
  return () => [...values]
}
