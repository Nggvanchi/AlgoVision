import { buildHashTable } from '../structures/hashTable.js'
import { generateHashTableInsertSteps, chainingInsertPseudocode, probingInsertPseudocode } from '../algorithms/hashTableInsert.js'
import { generateAvlSteps } from '../algorithms/avlLessons.js'
import { createQueue, generateQueueSteps } from '../algorithms/queueOperations.js'
import { loadQueueLesson } from '../lessons/queue-workspace.js'
import { loadWeightedLesson } from '../lessons/weighted-workspace.js'
import { loadOrderedLesson } from '../lessons/ordered-workspace.js'
import { englishPseudocodeLine, freezeLessonValue } from '../lessons/lesson-traces.js'
import { arrayTrace } from './traces.js'
import { buildRecursiveLesson } from './recursion.js'

// Shared with the existing sorting/searching input form.
export const arrayPresets = freezeLessonValue({
  empty: [], single: [0], ordered: [-2, 0, 0, 3, 7], reversed: [7, 3, 0, 0, -2],
  duplicates: [3, 1, 3, -2, 1], equal: [4, 4, 4, 4, 4], skewed: [-90, 0, 1, 2, 3, 800],
})
export const learningPresets = freezeLessonValue([
  ['bubble-sort', 'array', 'ordered'],
  ['bubble-sort', 'array', 'reversed'],
  ['merge-sort', 'array', 'duplicates'],
  ['quick-sort', 'array', 'equal'],
  ['merge-sort', 'array', 'empty'],
  ['merge-sort', 'array', 'single'],
  ['binary-search', 'array', 'ordered', 0],
  ['binary-search', 'array', 'ordered', 8],
  ['exponential-search', 'array', 'ordered', 7],
  ['interpolation-search', 'array', 'skewed', 3],
  ['hash-table', 'hash', 'chaining'],
  ['hash-table', 'hash', 'probing'],
  ['circular-queue', 'queue'],
  ['avl-tree', 'avl'],
  ['bst', 'bst'],
  ['prim', 'graph', 'forest'],
  ['topological-sort', 'graph', 'cycle'],
  ['bellman-ford', 'graph', 'sample'],
  ['bellman-ford', 'graph', 'cycle'],
])

export function loadLearningPreset(topic, knowledge, entry) {
  const [id, kind, key, target] = entry
  if (topic.id !== id) throw new RangeError('Preset không khớp bài học.')
  let lesson
  if (kind === 'graph') lesson = loadWeightedLesson(topic, knowledge, { preset: key })
  else if (kind === 'queue') {
    const seed = { text: '10, 20, 30, 40', capacity: 4 }
    const initial = createQueue(topic.id, [10,20,30,40], 4)
    const pop = queue => generateQueueSteps(queue, 'dequeue').at(-1).queue
    lesson = loadQueueLesson(topic, knowledge, { seed, queue: pop(pop(initial)), operation: 'enqueue', value: 50 })
  } else if (kind === 'avl') {
    const tree = generateAvlSteps([30,20]).at(-1).avl
    lesson = loadOrderedLesson(topic, knowledge, { seed: '30, 20', tree, operation: 'insert', value: 10 })
  } else if (kind === 'bst') lesson = buildRecursiveLesson(topic, knowledge, [1, 2, 3, 4, 5])
  else if (kind === 'hash') {
    const probing = key === 'probing'
    const table = buildHashTable(5, probing ? [4,9,14,19,24] : [4,9], key)
    lesson = { topic, knowledge: probing ? { ...knowledge,
      definition: 'Linear Probing dò từng ô kế tiếp theo modulo sức chứa.',
      idea: 'Bắt đầu tại phần dư, dùng lại ô đã xóa nếu có, và dừng sau tối đa một vòng.',
      condition: 'Bảng giữ sức chứa cố định; kiểm trùng trước khi ghi.', time: 'O(m) xấu nhất', space: 'O(1) ngoài bảng.' } : knowledge,
      code: (probing ? probingInsertPseudocode : chainingInsertPseudocode).map(englishPseudocodeLine),
      steps: generateHashTableInsertSteps(table, probing ? 29 : 14).map(step => ({ ...step, kind: id })) }
  } else {
    const values = arrayPresets[key]
    lesson = ['merge-sort','quick-sort'].includes(id) ? buildRecursiveLesson(topic, knowledge, values)
      : { topic, knowledge, values, ...arrayTrace(id, values, target) }
  }
  return freezeLessonValue({ ...lesson, study: true, custom: true })
}
