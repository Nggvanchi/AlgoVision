import { clearInputFeedback, fillSelect, writeFeedback, splitInput } from '../dom-helpers.js'
import { commandsForQueue, createQueue, generateQueueSteps, queueOperations, queuePseudocode } from '../algorithms/queueOperations.js'

const queueTopics = ['circular-queue', 'deque', 'priority-queue']
export const isQueueTopic = id => queueTopics.includes(id)

export function loadQueueLesson(topic, knowledge, input) {
  const isPriority = topic.id === 'priority-queue'
  const seed = input?.seed ?? { text: isPriority ? '10:2, 20:1, 30:2' : '10, 20, 30', capacity: 5 }
  const { capacity } = seed
  const tokens = splitInput(seed.text)
  const syntax = isPriority ? /^[+-]?\d{1,3}:[+-]?\d{1,3}$/ : /^[+-]?\d{1,3}$/
  if (!tokens.every(token => syntax.test(token))) {
    throw new RangeError(isPriority ? 'Dùng cặp giá trị:ưu tiên, ví dụ 10:2, 20:1.' : 'Dùng số nguyên cách nhau bằng dấu phẩy hoặc khoảng trắng.')
  }
  const values = isPriority ? tokens.map(token => {
    const [value, priority] = token.split(':').map(Number)
    return { value, priority }
  }) : tokens.map(Number)
  const queue = input?.queue ?? createQueue(topic.id, values, capacity)
  const operation = input?.operation
  const code = queuePseudocode(topic.id, operation)
  const steps = generateQueueSteps(queue, operation, input?.value, input?.priority)
  return Object.freeze({
    topic, code, knowledge, queue, steps, seed: Object.freeze({ ...seed }),
    custom: input?.custom ?? input != null,
  })
}

export function mountQueueWorkspace(form, controller, scene) {
  const { seed, capacity, operation, value, priority, sample, resetQueue } = form.elements
  const label = seed.closest('label').querySelector('span')
  const feedback = form.querySelector('[role=status]')
  const description = form.querySelector('[data-queue-result]')
  let previousKind
  const clearFeedback = () => clearInputFeedback(form, feedback)
  const announce = writeFeedback.bind(null, feedback)
  const updateFields = () => {
    const push = queueOperations[operation.value]?.[0] === 'push'
    value.closest('label').hidden = !push
    priority.closest('label').hidden = !push || previousKind !== 'priority-queue'
  }
  operation.onchange = () => {
    clearFeedback()
    updateFields()
    // Keep a completed result visible until the next operation.
  }
  form.oninput = clearFeedback
  function execute(input, success, focus) {
    const { lesson } = controller().getSnapshot()
    clearFeedback()
    try {
      controller().open(lesson.topic.id, { input })
      const status = controller().getSnapshot().lesson.steps.at(-1)
      announce(status.blocked ? 'error' : 'success', status.blocked ? status.message : success)
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      focus.setAttribute('aria-invalid', 'true')
      focus.focus()
      announce('error', error.message)
    }
  }
  const readNumber = field => field.value.trim() ? Number(field.value) : NaN
  form.onsubmit = event => {
    event.preventDefault()
    const { lesson, step } = controller().getSnapshot()
    if (event.submitter?.value === 'operate') {
      const v = readNumber(value), p = readNumber(priority)
      const target = previousKind === 'priority-queue' && Number.isInteger(v) && Math.abs(v) <= 999 ? priority : value
      execute({ seed: lesson.seed, queue: step.queue, custom: lesson.custom, operation: operation.value, value: v, priority: p },
        'Đã tạo mô phỏng. Chọn Phát hoặc tua để xem từng bước.', target)
    } else {
      const cap = readNumber(capacity)
      const valid = Number.isInteger(cap) && cap >= 1 && cap <= 12
      execute({ seed: { text: seed.value.trim(), capacity: cap } }, 'Đã nạp dữ liệu đầu vào.', valid ? seed : capacity)
    }
  }
  sample.onclick = () => execute(null, 'Đã nạp ví dụ mẫu.', seed)
  resetQueue.onclick = () => {
    const { lesson } = controller().getSnapshot()
    execute(lesson.custom ? { seed: lesson.seed } : null, 'Đã khôi phục hàng đợi ban đầu.', seed)
  }
  const selectCell = cell => {
    if (!cell || form.hidden) return
    scene.querySelector('[data-queue-selected]')?.removeAttribute('data-queue-selected')
    cell.setAttribute('data-queue-selected', '')
    cell.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    description.textContent = 'Ô ' + cell.dataset.index + ': ' + cell.dataset.queueValue
  }
  scene.addEventListener('click', event => selectCell(event.target.closest('[data-queue-value]')))
  scene.addEventListener('keydown', event => {
    if (form.hidden || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    const cells = [...scene.querySelectorAll('[data-queue-value]')]
    if (!cells.length) return
    event.preventDefault()
    const selected = cells.findIndex(cell => cell.hasAttribute('data-queue-selected'))
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? cells.length - 1
      : selected < 0 ? 0 : selected + (event.key === 'ArrowLeft' ? -1 : 1)
    selectCell(cells[Math.max(0, Math.min(index, cells.length - 1))])
  })
  return Object.freeze({
    sync(lesson) {
      form.hidden = !lesson.queue
      scene.setAttribute('aria-label', lesson.queue ? 'Vùng hàng đợi; dùng phím mũi tên để chọn ô' : 'Vùng mô phỏng có thể cuộn')
      if (!lesson.queue) return
      clearFeedback()
      seed.value = lesson.seed.text
      capacity.value = lesson.seed.capacity
      if (previousKind !== lesson.topic.id) {
        previousKind = lesson.topic.id
        if (previousKind === 'circular-queue' && value.value === '') value.value = '40'
        fillSelect(operation, commandsForQueue(previousKind).map(command => [command, queueOperations[command][2]]))
        label.textContent = previousKind === 'priority-queue' ? 'Dữ liệu (giá trị:ưu tiên)' : 'Dữ liệu ban đầu'
        updateFields()
      }
    },
    render(step) {
      if (!step.queue || form.hidden) return
      const result = step.result
      description.textContent = result == null ? '' : typeof result === 'object'
        ? `Kết quả: ${result.value} (ưu tiên ${result.priority}).` : `Kết quả: ${result}.`
    },
  })
}
