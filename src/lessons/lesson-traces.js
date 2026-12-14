// Adapt real generators to the shared R2 lesson contract without changing core steps.
import { createDynamicArray, appendDynamicArray, createStaticArray, createMatrix } from '../structures/array.js'
import { buildTree } from '../structures/bst.js'
import { buildHashTable } from '../structures/hashTable.js'
import { buildGraph } from '../structures/graph.js'
import { generateBubbleSortSteps, bubbleSortPseudocode } from '../algorithms/bubbleSort.js'
import { generateSelectionSortSteps, selectionSortPseudocode } from '../algorithms/selectionSort.js'
import { generateInsertionSortSteps, insertionSortPseudocode } from '../algorithms/insertionSort.js'
import { generateLinearSearchSteps, linearSearchPseudocode } from '../algorithms/linearSearch.js'
import { generateBinarySearchSteps, binarySearchPseudocode } from '../algorithms/binarySearch.js'
import { generateBstSearchSteps, bstSearchPseudocode } from '../algorithms/bstSearch.js'
import { generateHashTableInsertSteps, chainingInsertPseudocode } from '../algorithms/hashTableInsert.js'
import { generateGraphNeighborsSteps, listNeighborsPseudocode } from '../algorithms/graphNeighbors.js'
import { generateGraphBfsSteps, listBfsPseudocode } from '../algorithms/graphBfs.js'
import { generateGraphDfsSteps, listDfsPseudocode } from '../algorithms/graphDfs.js'
import { linearPseudocode, traceArrayInsert, traceStaticUpdate, traceDynamicAppend, traceMatrixUpdate, traceStackPush, traceQueueDequeue, traceLinkedInsert } from '../algorithms/r2-linear-traces.js'
import { topicById } from './catalog.js'
import { knowledgeByTopic } from './knowledge.js'

export const linearLessonIds = Object.freeze(Object.keys(linearPseudocode))
const input = [48, 24, 36, 12, 60, 42, 30, 54]
const ordered = [...input].sort((a, b) => a - b)
const graph = () => buildGraph(false, 5, [[0, 1], [0, 2], [1, 3], [2, 4]])
const lessons = {
  'array': [linearPseudocode['array'], () => traceArrayInsert([10, 20, 30, 40, 50], 1, 15)],
  'static-array': [linearPseudocode['static-array'], () => traceStaticUpdate(createStaticArray(), 2, 99)],
  'dynamic-array': [linearPseudocode['dynamic-array'], () => traceDynamicAppend(appendDynamicArray(appendDynamicArray(createDynamicArray(), 10), 20), 30)],
  'matrix': [linearPseudocode['matrix'], () => traceMatrixUpdate(createMatrix(), 1, 2, 99)],
  'stack': [linearPseudocode['stack'], () => traceStackPush([10, 20, 30], 40)],
  'queue': [linearPseudocode['queue'], () => traceQueueDequeue([10, 20, 30])],
  'linked-list': [linearPseudocode['linked-list'], () => traceLinkedInsert([10, 20, 30], 1, 15)],
  'bst': [bstSearchPseudocode, () => generateBstSearchSteps(buildTree([40, 20, 60, 10, 30, 50, 70]), 30)],
  'hash-table': [chainingInsertPseudocode, () => generateHashTableInsertSteps(buildHashTable(5, [2, 7]), 12)],
  'graph': [listNeighborsPseudocode, () => generateGraphNeighborsSteps(graph(), 'v1', 'list')],
  'bubble-sort': [bubbleSortPseudocode, () => generateBubbleSortSteps(input)],
  'selection-sort': [selectionSortPseudocode, () => generateSelectionSortSteps(input)],
  'insertion-sort': [insertionSortPseudocode, () => generateInsertionSortSteps(input)],
  'linear-search': [linearSearchPseudocode, () => generateLinearSearchSteps(input, 36).map(step => ({ ...step, values: [...input] }))],
  'binary-search': [binarySearchPseudocode, () => generateBinarySearchSteps(ordered, 54).map(step => ({ ...step, values: [...ordered] }))],
  'bfs': [listBfsPseudocode, () => generateGraphBfsSteps(graph(), 'v1', 'list')],
  'dfs': [listDfsPseudocode, () => generateGraphDfsSteps(graph(), 'v1', 'list')],
}
// Translate only display strings, preserving line numbers and source generators.
export function englishPseudocodeLine(line) {
  return line.replaceAll('"đã tồn tại"', '"already exists"')
    .replaceAll('thêm key vào cuối bucket[i]', 'append key to bucket[i]')
    .replaceAll('ghi nhận w', 'record w').replaceAll('không rỗng', 'is not empty')
    .replaceAll('vào[', 'discovery[').replaceAll('ra[', 'finish[')
    .replaceAll('T[p] trống', 'T[p] is empty').replaceAll('T[p] là tombstone', 'T[p] is a tombstone')
    .replaceAll('dừng dò', 'break').replaceAll('tiếp tục', 'continue')
    .replaceAll('bảng đầy', 'table full').replaceAll('không tìm thấy', 'not found')
    .replaceAll('xóa e khỏi bucket[i]', 'remove e from bucket[i]')
    .replaceAll('không có x', 'x not found').replaceAll('TH1: lá', 'Case 1: leaf')
    .replaceAll('thay z bằng null trong parent', 'replace z with null in parent')
    .replaceAll('TH2: một con', 'Case 2: one child')
    .replaceAll('thay z bằng con duy nhất của z', 'replace z with its only child')
    .replaceAll('xóa s khỏi cây con phải', 'delete s from the right subtree')
    .replaceAll('s không có con trái', 's has no left child').replaceAll('đã tồn tại', 'already exists')
}
export function freezeLessonValue(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezeLessonValue(child)
    Object.freeze(value)
  }
  return value
}
export const supportedLessonIds = Object.freeze(Object.keys(lessons))
export function createR2Lesson(id) {
  if (!Object.hasOwn(lessons, id)) throw new RangeError(`Unknown R2 topic: ${id}`)
  const [lines, generate] = lessons[id]
  const code = Object.freeze(lines.map(englishPseudocodeLine))
  const steps = generate().map(step => freezeLessonValue({ ...step, kind: id }))
  return Object.freeze({ topic: topicById(id), code, knowledge: knowledgeByTopic(id), steps: Object.freeze(steps) })
}
