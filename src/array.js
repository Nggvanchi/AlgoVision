import {
  getArrayElement,
  appendArrayElement,
  insertArrayElement,
  removeArrayElement,
  findArrayElement,
  createDynamicArray,
  appendDynamicArray,
  createStaticArray,
  updateStaticArray,
  createMatrix,
  getMatrixElement,
  updateMatrixElement,
} from './structures/array.js'

export function initArray(options = {}) {
  const document = options.document ?? globalThis.document

  if (!document) {
    throw new Error('Không tìm thấy document để khởi tạo Array.')
  }  
  const elements = {
    container: document.querySelector('#array-visualizer'),
    inputValue: document.querySelector('#array-value'),
    inputIndex: document.querySelector('#array-index'),
    inputRemoveIndex: document.querySelector('#array-remove-index'),
    inputTarget: document.querySelector('#array-target'),
    appendButton: document.querySelector('#array-append'),
    insertButton: document.querySelector('#array-insert'),
    removeButton: document.querySelector('#array-remove'),
    findButton: document.querySelector('#array-find'),
    resetButton: document.querySelector('#array-reset'),
    status: document.querySelector('#array-status'),
  }

  const missingElements = Object.entries(elements)
    .filter(([, element]) => !element)
    .map(([name]) => name)

  if (missingElements.length > 0) {
    console.error(
      `Không thể khởi tạo Array. Thiếu phần tử: ${missingElements.join(', ')}`,
    )
    return null
  }

  const initialNumbers = options.initialNumbers ?? [10, 20, 30, 40, 50]

  if (
    !Array.isArray(initialNumbers) ||
    !initialNumbers.every(Number.isFinite)
  ) {
    throw new TypeError('Mảng khởi tạo phải chứa các số hữu hạn.')
  }

  let numbers = [...initialNumbers]

  function render() {
    elements.container.replaceChildren()

    numbers.forEach((value, index) => {
      elements.container.append(createArrayCell(document, value, index))
    })
  }

  function readNumber(input, label) {
    const rawValue = input.value.trim()

    if (rawValue === '') {
      throw new Error(`Vui lòng nhập ${label}.`)
    }

    const value = Number(rawValue)

    if (!Number.isFinite(value)) {
      throw new Error(`${label} phải là một số hữu hạn.`)
    }

    return value
  }

  function readIndex(input = elements.inputIndex) {
    const index = readNumber(input, 'index')

    if (!Number.isInteger(index)) {
        throw new Error('Index phải là số nguyên.')
    }

    return index
  }

  function showStatus(message, isError = false) {
    elements.status.textContent = message
    elements.status.dataset.state = isError ? 'error' : 'success'
  }

  function runOperation(operation) {
    try {
      const message = operation()
      render()
      showStatus(message)
    } catch (error) {
      showStatus(error.message, true)
    }
  }

  elements.appendButton.addEventListener('click', () => {
    runOperation(() => {
      const value = readNumber(elements.inputValue, 'giá trị')
      numbers = appendArrayElement(numbers, value)
      return `Đã thêm ${value} vào cuối mảng.`
    })
  })

    elements.insertButton.addEventListener('click', () => {
    runOperation(() => {
        const index = readIndex(elements.inputIndex)
        const value = readNumber(elements.inputValue, 'giá trị')
        numbers = insertArrayElement(numbers, index, value)
        return `Đã chèn ${value} tại index ${index}.`
    })
    })

    elements.removeButton.addEventListener('click', () => {
    runOperation(() => {
        const index = readIndex(elements.inputRemoveIndex)
        const result = removeArrayElement(numbers, index)

        numbers = result.numbers

        return `Đã xóa giá trị ${result.removedValue} tại index ${index}.`
    })
    })

  elements.findButton.addEventListener('click', () => {
    runOperation(() => {
      const target = readNumber(elements.inputTarget, 'giá trị cần tìm')
      const index = findArrayElement(numbers, target)

      if (index === -1) {
        return `Không tìm thấy giá trị ${target}.`
      }

      return `Tìm thấy ${target} tại index ${index}.`
    })
  })

  elements.resetButton.addEventListener('click', () => {
    numbers = [...initialNumbers]
    render()
    showStatus('Đã khôi phục mảng ban đầu.')
  })

  render()
  showStatus('Array Visualizer đã sẵn sàng.')
  initDynamicArray(document, readNumber)
  initFixedArray(document, readNumber, 'static')
  initFixedArray(document, readNumber, 'matrix')

  return {
    getNumbers() {
      return [...numbers]
    },
    render,
  }
}

function createArrayCell(document, value, index, label = `index ${index}`) {
  const cell = document.createElement('div')
  cell.className = 'array-cell'
  cell.dataset.index = String(index)

  const valueElement = document.createElement('span')
  valueElement.className = 'array-cell-value'
  valueElement.textContent = String(value)

  const indexElement = document.createElement('span')
  indexElement.className = 'array-cell-index'
  indexElement.textContent = label

  cell.append(valueElement, indexElement)
  return cell
}

function initDynamicArray(document, readNumber) {
  const get = (id) => document.getElementById(id)
  const toggle = get('array-dynamic-toggle')
  if (!toggle) return

  const panel = get('array-dynamic-panel')
  const legacyPanel = get('array-legacy-panel')
  const legacyOperations = get('array-legacy-operations')
  const slots = get('array-dynamic-slots')
  const size = get('array-dynamic-size')
  const capacity = get('array-dynamic-capacity')
  const copies = get('array-dynamic-copies')
  const input = get('array-dynamic-value')
  const status = get('array-dynamic-status')
  let snapshot = createDynamicArray()

  function render(message) {
    const { values, capacity: limit, copyCount } = snapshot
    size.textContent = String(values.length)
    capacity.textContent = String(limit)
    copies.textContent = String(copyCount)

    const cells = document.createDocumentFragment()
    for (let index = 0; index < limit; index++) {
      cells.append(createArrayCell(document, values[index] ?? 'Trống', index))
    }
    slots.replaceChildren(cells)
    if (message) status.textContent = message
  }

  toggle.addEventListener('click', () => {
    const dynamic = panel.hidden
    panel.hidden = !dynamic
    legacyPanel.hidden = legacyOperations.hidden = dynamic
    toggle.setAttribute('aria-expanded', String(dynamic))
    toggle.textContent = dynamic ? 'Về Array hiện tại' : 'Mở Dynamic Array'
    if (dynamic) render()
  })

  get('array-dynamic-form').addEventListener('submit', (event) => {
    event.preventDefault()
    try {
      const value = readNumber(input, 'giá trị')
      const previousCapacity = snapshot.capacity
      snapshot = appendDynamicArray(snapshot, value)
      render(snapshot.capacity > previousCapacity
        ? `Đã thêm ${value} và tăng capacity lên ${snapshot.capacity}.`
        : `Đã thêm ${value} vào cuối Dynamic Array.`)
    } catch (error) {
      status.textContent = `Lỗi: ${error.message}`
    }
  })

  get('array-dynamic-reset').addEventListener('click', () => {
    snapshot = createDynamicArray()
    render('Đã khôi phục Dynamic Array ban đầu.')
  })
}

function initFixedArray(document, readNumber, mode) {
  const id = `array-${mode}`
  const form = document.getElementById(`${id}-form`)
  if (!form) return

  const matrix = mode === 'matrix'
  const create = matrix ? createMatrix : createStaticArray
  const slots = document.getElementById(`${id}-slots`)
  const status = document.getElementById(`${id}-status`)
  const [indexInput, secondInput, matrixValueInput] = form.querySelectorAll('input')
  let values = create()

  function render() {
    const cells = values.map((value, index) => createArrayCell(document, value, index,
      matrix ? `(${Math.floor(index / 3)}, ${index % 3})` : undefined))
    if (matrix) {
      slots.firstElementChild.replaceChildren(...cells.slice(0, 3))
      slots.lastElementChild.replaceChildren(...cells.slice(3))
    } else {
      slots.replaceChildren(...cells)
    }
  }

  form.onsubmit = (event) => {
    event.preventDefault()
    try {
      const index = readNumber(indexInput, matrix ? 'hàng' : 'index')
      const column = matrix ? readNumber(secondInput, 'cột') : 0
      let value
      if (event.submitter?.value === 'update') {
        value = readNumber(matrixValueInput ?? secondInput, 'giá trị')
        values = matrix ? updateMatrixElement(values, index, column, value) : updateStaticArray(values, index, value)
        render()
      } else {
        value = matrix ? getMatrixElement(values, index, column) : getArrayElement(values, index)
      }
      const label = matrix ? `Ô (${index}, ${column})` : `Index ${index}`
      status.textContent = `${label}: ${value}.`
      status.dataset.state = 'success'
    } catch (error) {
      status.textContent = error.message
      status.dataset.state = 'error'
    }
  }

  form.onreset = () => {
    values = create()
    render()
    status.textContent = `Đã khôi phục ${matrix ? 'Matrix' : 'Static Array'} ban đầu.`
    status.dataset.state = 'success'
  }

  render()
}
