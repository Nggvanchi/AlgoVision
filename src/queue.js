import { enqueueQueue, dequeueQueue, frontQueue } from './structures/queue.js'
import { mountLinearView } from './linear-view.js'

export function initQueue(document = window.document) {
  const getQueue = mountLinearView(document, 'queue', [enqueueQueue, dequeueQueue, frontQueue], ['enqueue', 'dequeue', 'front'], [[false, 'front'], [true, 'rear']])
  return { getQueue }
}
