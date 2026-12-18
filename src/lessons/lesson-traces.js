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
import { validateSearchInput } from '../algorithms/advancedSearch.js'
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
const englishPhrases = [
  ['thêm key vào cuối bucket[i]', 'append key to bucket[i]'],
  ['ghi nhận w', 'record w'],
  ['không rỗng', 'is not empty'],
  ['vào[', 'discovery['],
  ['ra[', 'finish['],
  ['T[p] trống', 'T[p] is empty'],
  ['T[p] là tombstone', 'T[p] is a tombstone'],
  ['dừng dò', 'break'],
  ['tiếp tục', 'continue'],
  ['bảng đầy', 'table full'],
  ['không tìm thấy', 'not found'],
  ['xóa e khỏi bucket[i]', 'remove e from bucket[i]'],
  ['không có x', 'x not found'],
  ['TH1: lá', 'Case 1: leaf'],
  ['thay z bằng null trong parent', 'replace z with null in parent'],
  ['TH2: một con', 'Case 2: one child'],
  ['thay z bằng con duy nhất của z', 'replace z with its only child'],
  ['xóa s khỏi cây con phải', 'delete s from the right subtree'],
  ['s không có con trái', 's has no left child'],
  ['đã tồn tại', 'already exists'],
]

export function englishPseudocodeLine(line) {
  for (const [original, english] of englishPhrases) line = line.replaceAll(original, english)
  return line
}
export function freezeLessonValue(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezeLessonValue(child)
    Object.freeze(value)
  }
  return value
}
export const supportedLessonIds = Object.freeze(Object.keys(lessons))
export function createR2Lesson(id, input) {
  if (!Object.hasOwn(lessons, id)) throw new RangeError(`Unknown R2 topic: ${id}`)
  const [lines, generate] = lessons[id]
  const code = Object.freeze(lines.map(englishPseudocodeLine))
  let trace
  if (id === 'binary-search' && input) {
    const { values, target } = input
    validateSearchInput(values, target)
    const immutableValues = Object.freeze([...values])
    trace = generateBinarySearchSteps(immutableValues, target).map(step => ({ ...step, values: immutableValues }))
  } else trace = generate()
  const steps = Object.freeze(trace.map(step => freezeLessonValue({ ...step, kind: id })))
  const lesson = { topic: topicById(id), code, knowledge: knowledgeByTopic(id), steps }
  if (id === 'binary-search' && input !== undefined) return Object.freeze({
    ...lesson, editableReference: true, advancedSearch: true, values: steps[0].values, target: steps[0].target,
  })
  return Object.freeze(lesson)
}
