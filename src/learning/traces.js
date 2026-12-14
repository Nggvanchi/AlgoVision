// Common input adapters. All visual events and counters come from the existing generators.
import { generateBubbleSortSteps, bubbleSortPseudocode } from '../algorithms/bubbleSort.js'
import { generateSelectionSortSteps, selectionSortPseudocode } from '../algorithms/selectionSort.js'
import { generateInsertionSortSteps, insertionSortPseudocode } from '../algorithms/insertionSort.js'
import { divideSortLessons, maxSortItems } from '../algorithms/divideSort.js'
import { advancedSortLessons } from '../algorithms/advancedSort.js'
import { generateHeapSteps, heapCode } from '../algorithms/heapLessons.js'
import { generateLinearSearchSteps, linearSearchPseudocode } from '../algorithms/linearSearch.js'
import { generateBinarySearchSteps, binarySearchPseudocode } from '../algorithms/binarySearch.js'
import { advancedSearchLessons, generateAdvancedSearchSteps, validateSearchInput } from '../algorithms/advancedSearch.js'
import { generateWeightedSteps, weightedCode } from '../algorithms/weightedGraph.js'
import { advancedGraphCode, generateAdvancedGraphSteps } from '../algorithms/advancedGraph.js'
import { buildWeightedGraph } from '../structures/weightedGraph.js'
import { extensionTopics, topicById } from '../lessons/catalog.js'
import { freezeLessonValue } from '../lessons/lesson-traces.js'

const sorting = {
  'bubble-sort': { generate: generateBubbleSortSteps, code: bubbleSortPseudocode },
  'selection-sort': { generate: generateSelectionSortSteps, code: selectionSortPseudocode },
  'insertion-sort': { generate: generateInsertionSortSteps, code: insertionSortPseudocode },
  ...divideSortLessons,
  'heap-sort': { generate: values => generateHeapSteps(values, { operation: 'sort' }), code: heapCode },
  ...advancedSortLessons,
}
const basicSearch = {
  'linear-search': { generate: generateLinearSearchSteps, code: linearSearchPseudocode },
  'binary-search': { generate: generateBinarySearchSteps, code: binarySearchPseudocode },
}
const searching = { ...basicSearch, ...advancedSearchLessons }

export const comparisonGroups = freezeLessonValue({
  sorting: { label: 'Sắp xếp', ids: Object.keys(sorting),
    note: 'Cùng mảng đầu vào và cùng thứ tự tăng dần. So sánh khóa, đổi chỗ, dịch, lượt ghi và thao tác bộ đệm là các bộ đếm riêng.' },
  searching: { label: 'Tìm kiếm', ids: Object.keys(searching),
    note: 'Tìm cùng giá trị trên mảng không giảm. Nếu có khóa trùng, các chỉ số khớp khác nhau đều hợp lệ. Một lượt xét ô và một phép so sánh với đích là hai đơn vị khác nhau.' },
  paths: { label: 'Đường đi ngắn nhất từ một nguồn', ids: ['dijkstra', 'bellman-ford'],
    note: 'Cùng nguồn, cùng đích và cùng đồ thị trọng số không âm. Dijkstra dùng heap. Bellman-Ford duyệt cạnh theo lượt và kiểm chu trình âm riêng.' },
  forest: { label: 'Cây hoặc rừng khung nhỏ nhất', ids: ['prim', 'kruskal'],
    note: 'Cùng đồ thị vô hướng. Prim mở rộng từ đỉnh bắt đầu. Kruskal xếp cạnh và gộp tập. Cạnh có thể khác khi hòa trọng số. So kết quả theo tổng trọng số và số thành phần.' },
})

export const learningTopic = id => topicById(id) ?? extensionTopics.find(topic => topic.id === id)

const metricLabels = {
  comparisons: 'So sánh khóa', reads: 'Đọc phần tử', swaps: 'Đổi chỗ', moves: 'Di chuyển', shifts: 'Dịch ô',
  writes: 'Ghi mảng', bufferWrites: 'Ghi bộ đệm', counts: 'Đếm tần suất', prefixes: 'Cộng dồn',
  passes: 'Lượt', digitReads: 'Đọc chữ số', bucketWrites: 'Ghi vào xô', bucketReads: 'Đọc từ xô',
  edgeScans: 'Lượt xét cạnh', relaxations: 'Lượt thử nới lỏng', updates: 'Cập nhật',
  pushes: 'Đưa vào heap', pops: 'Lấy khỏi heap', heapComparisons: 'So sánh heap', stale: 'Mục heap lỗi thời',
  cycleScans: 'Lượt kiểm chu trình âm', propagationScans: 'Lượt quét lan truyền',
  probes: 'Dò ô', scans: 'Quét ô', visits: 'Thăm', rotations: 'Xoay', recolors: 'Đổi màu', lookups: 'Tra nhánh', pruned: 'Cắt nhánh',
  accepted: 'Cạnh nhận', rejected: 'Cạnh bỏ', sortComparisons: 'So sánh khi xếp cạnh',
  finds: 'Find', parentLinks: 'Liên kết cha đã đi', compressions: 'Nén đường đi', unions: 'Union',
}

export function executionCounters(step) {
  const isSearch = step.kind?.endsWith('-search')
  const metrics = step.counters ?? step
  return Object.entries(metricLabels).flatMap(([key, label]) => {
    if (!Number.isFinite(metrics[key])) return []
    const searchLabel = key === 'comparisons' ? step.advancedSearch ? 'So sánh với đích' : 'Ô đã xét' : label
    return [{ key, label: isSearch ? searchLabel : label, value: metrics[key] }]
  })
}

export function arrayTrace(id, values, target) {
  const adapter = sorting[id] ?? searching[id]
  let raw
  if (Object.hasOwn(sorting, id)) raw = adapter.generate(values)
  else if (adapter.generate) raw = adapter.generate(values, target).map(step => ({ ...step, values }))
  else raw = generateAdvancedSearchSteps(id, values, target)
  const steps = Object.freeze(raw.map(step => step.kind === id ? step : freezeLessonValue({ ...step, kind: id })))
  return { steps, code: adapter.code }
}

function graphTrace(id, graph, source, target) {
  return Object.hasOwn(advancedGraphCode, id)
    ? { steps: generateAdvancedGraphSteps(id, graph, source, target), code: advancedGraphCode[id] }
    : { steps: generateWeightedSteps(id, graph, source, target), code: weightedCode[id] }
}

function createInput(group, input) {
  if (group === 'paths' || group === 'forest') {
    const { size, edges, source, target, directed } = input
    if (group === 'forest' && directed) throw new RangeError('Cây hoặc rừng khung cần đồ thị vô hướng.')
    const graph = buildWeightedGraph(directed, size, edges)
    if (group === 'paths' && Object.values(graph.edges).some(edge => edge.weight < 0)) {
      throw new RangeError('Hai thuật toán chỉ so sánh trên đồ thị có trọng số không âm.')
    }
    return { graph, source, target: group === 'paths' ? target : null }
  }
  const { values, target } = input
  if (!Array.isArray(values) || values.length > maxSortItems ||
      Array.from(values).some(value => !Number.isSafeInteger(value) || Math.abs(value) > 999)) {
    throw new RangeError('Nhập từ 0 đến 12 số nguyên trong khoảng −999 đến 999.')
  }
  if (group === 'searching') validateSearchInput(values, target)
  return { values: Object.freeze([...values]), target }
}

function resultFor(group, final) {
  if (group === 'searching') return final.foundIndex
  if (group === 'paths') return final.distance
  if (group === 'forest') return Object.freeze({ total: final.total, components: final.components })
  return Object.freeze(final.array ?? final.values ?? final.items.map(item => item.value))
}

export function createComparison(group, ids, input) {
  if (!Object.hasOwn(comparisonGroups, group) || !ids.every(id => comparisonGroups[group].ids.includes(id))) throw new RangeError('Hai thuật toán phải cùng nhóm bài toán.')
  if (ids.length !== 2 || ids[0] === ids[1]) throw new RangeError('Hãy chọn hai thuật toán khác nhau.')
  const { values, target, graph, source } = createInput(group, input)
  return Object.freeze(ids.map(id => {
    const trace = graph ? graphTrace(id, graph, source, target) : arrayTrace(id, values, target)
    return Object.freeze({ ...trace, topic: learningTopic(id), counters: executionCounters, result: resultFor(group, trace.steps.at(-1)) })
  }))
}

const formulae = {
  constant: { label: '1', evaluate: () => 1 },
  logarithmic: { label: '1 + log₂ n', evaluate: n => 1 + Math.log2(n) },
  linear: { label: 'n', evaluate: n => n },
  loglinear: { label: 'n log₂ n', evaluate: n => n * Math.log2(n) },
  quadratic: { label: 'n²', evaluate: n => n * n },
}
const profiles = {
  'bubble-sort': [['linear', 'quadratic'], 'Tốt nhất Θ(n) với mảng đã sắp và dừng sớm. Trung bình Θ(n²) trên hoán vị đều của khóa phân biệt; xấu nhất Θ(n²).', 'Θ(1) ô phụ ngoài mảng.'],
  'selection-sort': [['quadratic'], 'Cả ba trường hợp có đúng n(n − 1)/2 phép so sánh khóa.', 'Θ(1) ô phụ ngoài mảng.'],
  'insertion-sort': [['linear', 'quadratic'], 'Tốt nhất Θ(n) trên mảng đã sắp. Số lần dịch tỷ lệ với nghịch thế; trung bình Θ(n²) trên hoán vị đều của khóa phân biệt, xấu nhất Θ(n²).', 'Θ(1) ô phụ ngoài mảng.'],
  'merge-sort': [['loglinear'], 'Tốt, trung bình và xấu nhất đều Θ(n log n) theo thời gian do luôn chia và chép/trộn; số so sánh khóa cụ thể phụ thuộc vào thứ tự.', 'Θ(n) ô đệm ở lần trộn lớn nhất và Θ(log n) khung đệ quy.'],
  'quick-sort': [['loglinear', 'quadratic'], 'Với chốt cuối, tốt nhất Θ(n log n) khi phân hoạch cân đối; trung bình Θ(n log n) trên hoán vị đều của khóa phân biệt. Mảng đã sắp là trường hợp xấu Θ(n²) của cách chọn chốt này.', 'Θ(log n) khung khi cân đối và Θ(n) khung khi lệch.'],
  'linear-search': [['constant', 'linear'], 'Tốt nhất một ô. Nếu đích có xác suất đều tại mỗi vị trí, trung bình (n+1)/2 ô. Không có đích phải xét đủ n ô.', 'Θ(1) ô phụ.'],
  'binary-search': [['constant', 'logarithmic'], 'Tốt nhất một ô ở giữa. Với đích thành công phân bố đều trên các khóa phân biệt, trung bình Θ(log n) ô. Xấu nhất ⌊log₂ n⌋+1 ô với n≥1.', 'Θ(1) ô phụ trong tìm kiếm lặp.'],
}
export const complexityTopics = Object.freeze(Object.keys(profiles))

export function complexitySample(id, maxN) {
  if (!Object.hasOwn(profiles, id) || !Number.isInteger(maxN) || maxN < 1 || maxN > maxSortItems) {
    throw new RangeError('Chọn một thuật toán và cỡ dữ liệu từ 1 đến 12.')
  }
  const [families, time, space] = profiles[id]
  const isSearch = Object.hasOwn(basicSearch, id)
  const sizes = Array.from({ length: maxN }, (_, i) => i + 1)
  const theory = families.map(key => ({ label: formulae[key].label, values: sizes.map(formulae[key].evaluate) }))
  const measured = (isSearch ? ['Đích khớp ở lần xét đầu', 'Đích lớn hơn toàn mảng'] : ['Mảng tăng dần', 'Mảng giảm dần'])
    .map((label, series) => ({
      label,
      values: sizes.map(n => {
        const ascending = Array.from({ length: n }, (_, i) => i + 1)
        const target = series ? n + 1 : id === 'binary-search' ? ascending[Math.floor((n - 1) / 2)] : ascending[0]
        const values = !isSearch && series ? ascending.reverse() : ascending
        return arrayTrace(id, Object.freeze(values), target).steps.at(-1).comparisons
      }),
    }))
  return freezeLessonValue({ sizes, theory, measured, time, space, unit: isSearch ? 'Ô đã xét' : 'So sánh khóa' })
}
