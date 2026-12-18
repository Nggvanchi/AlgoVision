import { refreshFeedback } from '../motion.js'
import { comparisonGroups, learningTopic } from './traces.js'

export const learningPaths = [
  ['Nền tảng', 'array static-array dynamic-array matrix linear-search'],
  ['Cấu trúc tuyến tính', 'array stack queue circular-queue deque linked-list doubly-linked-list circular-linked-list binary-heap priority-queue'],
  ['Sắp xếp và tìm kiếm', 'array linear-search bubble-sort selection-sort insertion-sort binary-search jump-search interpolation-search exponential-search merge-sort quick-sort shell-sort binary-heap heap-sort counting-sort radix-sort'],
  ['Cây và bảng băm', 'array linked-list bst avl-tree red-black-tree trie hash-table hash-table-expansion'],
  ['Thuật toán đồ thị', 'array queue stack graph bfs dfs topological-sort binary-heap priority-queue dijkstra prim kruskal bellman-ford floyd-warshall'],
].map(([title, ids]) => [title, ids.split(' ')])

const arrayFirst = ['array']
const binaryFirst = ['binary-search']
const treeFirst = ['bst']
const heapGraphFirst = ['graph', 'priority-queue']
const dependencies = {
  'static-array': arrayFirst, 'dynamic-array': ['static-array'], matrix: arrayFirst, stack: arrayFirst, queue: arrayFirst,
  'circular-queue': ['queue'], deque: ['circular-queue'], 'binary-heap': arrayFirst, 'priority-queue': ['binary-heap'],
  'linked-list': arrayFirst, 'doubly-linked-list': ['linked-list'], 'circular-linked-list': ['linked-list'],
  bst: ['linked-list'], 'avl-tree': treeFirst, 'red-black-tree': treeFirst, trie: treeFirst, 'hash-table': arrayFirst,
  'hash-table-expansion': ['hash-table'], graph: arrayFirst, bfs: ['graph', 'queue'], dfs: ['graph', 'stack'],
  'topological-sort': ['bfs'], dijkstra: heapGraphFirst, prim: heapGraphFirst,
  kruskal: ['graph'], 'bellman-ford': ['dijkstra'], 'floyd-warshall': ['bellman-ford'],
  'linear-search': arrayFirst, 'binary-search': ['linear-search'], 'jump-search': binaryFirst,
  'interpolation-search': binaryFirst, 'exponential-search': binaryFirst,
  'bubble-sort': arrayFirst, 'selection-sort': arrayFirst, 'insertion-sort': arrayFirst, 'merge-sort': arrayFirst,
  'quick-sort': arrayFirst, 'heap-sort': ['binary-heap'], 'counting-sort': arrayFirst, 'radix-sort': ['counting-sort'],
  'shell-sort': ['insertion-sort'],
}

export function knowledgeLinks(id) {
  const prerequisites = dependencies[id] ?? []
  const related = Object.keys(dependencies).filter(other => other !== id && (dependencies[other].includes(id) ||
    prerequisites.some(parent => parent !== 'array' && dependencies[other].includes(parent)))).slice(0, 4)
  const compatible = [...new Set(Object.values(comparisonGroups).flatMap(group => group.ids.includes(id) ? group.ids : []))].filter(other => other !== id)
  const next = [...new Set(learningPaths.flatMap(([, ids]) => {
    const index = ids.indexOf(id)
    return index >= 0 ? ids.slice(index + 1, index + 2) : []
  }))]
  return [[...prerequisites], related, compatible, next]
}

function topicList(root, ids, ordered = false) {
  const doc = root.ownerDocument, list = doc.createElement(ordered ? 'ol' : 'ul')
  for (const id of ids) {
    const topic = learningTopic(id), item = doc.createElement('li'), link = doc.createElement('a')
    link.href = '#' + topic.route
    link.textContent = topic.name
    item.append(link); list.append(item)
  }
  root.append(list)
}

export function renderLearningPaths(root) {
  const doc = root.ownerDocument
  for (const [title, ids] of learningPaths) {
    const details = doc.createElement('details'), summary = doc.createElement('summary')
    summary.textContent = title
    details.append(summary)
    topicList(details, ids, true)
    root.append(details)
  }
}

export function mountKnowledge(root) {
  const details = root.querySelector('details'), language = root.querySelector('select')
  const copy = root.querySelector('button'), status = root.querySelector('[role=status]')
  const code = root.querySelector('code'), scope = root.querySelector('[data-le-scope]')
  const links = root.querySelectorAll('[data-le-links]')
  const browser = root.ownerDocument.defaultView
  let current, request

  function stop() {
    request?.abort()
    request = null
  }

  async function load() {
    stop()
    delete status.dataset.fxFeedback
    code.textContent = scope.textContent = status.textContent = ''
    copy.disabled = true
    if (!details.open || !current) return
    const signal = (request = new AbortController()).signal
    status.textContent = 'Đang tải mã tham khảo…'
    try {
      const response = await browser.fetch('/learning/reference/' + current + '.json', { signal, redirect: 'error', mode: 'same-origin' })
      if (!response.ok) throw new Error('Unavailable reference')
      const data = await response.json()
      if (signal.aborted) return
      const source = data?.[language.value]
      if (data?.id !== current || typeof data.scope !== 'string' || !data.scope || typeof source !== 'string' || !source || source.length > 12000) throw new Error('Invalid reference')
      scope.textContent = data.scope
      code.textContent = source
      copy.disabled = false
      status.textContent = 'Đã tải mã tham khảo.'
    } catch {
      if (!signal.aborted) status.textContent = 'Không tải được mã. Hãy đóng rồi mở lại hoặc chọn ngôn ngữ khác.'
    }
  }

  details.addEventListener('toggle', load)
  language.addEventListener('change', load)
  copy.addEventListener('click', async () => {
    const active = request
    let message = 'Đã sao chép mã.'
    try {
      await browser.navigator.clipboard.writeText(code.textContent)
    } catch {
      message = 'Không sao chép được. Bạn có thể chọn và sao chép mã trực tiếp.'
    }
    if (active === request) {
      status.textContent = message
      refreshFeedback(status)
    }
  })

  return id => {
    if (id === current) return
    stop()
    current = learningTopic(id)?.id
    details.open = false
    delete status.dataset.fxFeedback
    code.textContent = scope.textContent = status.textContent = ''
    copy.disabled = true
    if (!current) return
    knowledgeLinks(current).forEach((ids, index) => {
      const group = links[index]
      group.querySelector('ul')?.remove()
      group.hidden = !ids.length
      if (ids.length) topicList(group, ids)
    })
  }
}
