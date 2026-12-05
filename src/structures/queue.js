import { validateArrayType, validateValue } from './linear-validation.js'

function validateQueue(queue) {
  validateArrayType(queue, 'Queue')

  if (!queue.every(Number.isFinite)) {
    throw new TypeError(
      'Các phần tử trong Queue phải là số hữu hạn.',
    )
  }
}

export { validateQueue }

export function enqueueQueue(queue, value) {
  validateQueue(queue)
  validateValue(value)

  return [...queue, value]
}

export function dequeueQueue(queue) {
  validateQueue(queue)

  if (queue.length === 0) {
    throw new RangeError(
      'Không thể Dequeue vì Queue đang rỗng.',
    )
  }

  return {
    queue: queue.slice(1),
    dequeuedValue: queue[0],
  }
}

export function frontQueue(queue) {
  validateQueue(queue)

  if (queue.length === 0) {
    throw new RangeError(
      'Không thể xem Front vì Queue đang rỗng.',
    )
  }

  return queue[0]
}

export function isQueueEmpty(queue) {
  validateQueue(queue)

  return queue.length === 0
}
