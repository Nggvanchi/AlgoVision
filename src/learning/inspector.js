// Project only the state recorded by the lesson. Never parse a narration string.
import { executionCounters } from './traces.js'

const scalarFields = [
  'phase', 'operation', 'index', 'size', 'capacity', 'head', 'tail', 'front', 'rear', 'rootId',
  'row', 'column', 'i', 'j', 'k', 'mid', 'left', 'right', 'low', 'high', 'bound', 'position',
  'currentIndex', 'currentValue', 'currentId', 'currentVertexId', 'vertex', 'edge', 'activeIndex',
  'currentBucket', 'bucket', 'source', 'target', 'sourceId', 'targetId', 'foundId', 'foundIndex',
  'key', 'value', 'pivot', 'pivotIndex', 'boundary', 'scan', 'written', 'destination', 'gap',
  'result', 'change', 'total', 'components', 'pass', 'place', 'digit', 'currentEdge', 'improved',
  'indices', 'sequence', 'sourceIndex', 'balanced', 'rotation', 'extraBlack', 'fixup', 'letter', 'path',
  'suggestions', 'degree', 'order', 'cycle', 'blocked',
  'prevId', 'insertedId', 'pendingNext', 'compared', 'comparing', 'active', 'swapped', 'settled',
  'distance', 'predecessor', 'parentIds', 'parents', 'sizes', 'visitedIds', 'nextHops', 'distances',
]
const maps = new Set(['distance', 'predecessor', 'parentIds', 'parents', 'sizes', 'distances', 'nextHops',
  'degree', 'list.links', 'queue.working', 'expansion.slots', 'output'])

function snapshotFields(step) {
  const fields = Object.fromEntries(scalarFields.filter(key => step[key] !== undefined)
    .map(key => [key, step[key]]))
  for (const [domain, keys] of [
    ['list', ['head', 'tail']], ['queue', ['front', 'size', 'capacity']],
    ['table', ['strategy', 'capacity']], ['expansion', ['strategy', 'size', 'capacity', 'tombstones', 'slots']],
    ['tree', ['rootId']], ['redBlack', ['rootId']], ['trie', ['size']],
  ]) {
    for (const key of keys) {
      if (step[domain]?.[key] !== undefined) fields[domain + '.' + key] = step[domain][key]
    }
  }
  if (step.list) fields['list.links'] = Object.fromEntries(step.list.nodes.map(({ id, next, prev }) =>
    [id, prev === undefined ? { next } : { next, prev }]))
  if (step.avl) fields['avl.root'] = step.avl.root?.id ?? null
  if (step.trie) fields['trie.root'] = step.trie.root.id
  if (step.working) fields['queue.working'] = step.working
  if (step.output) fields.output = step.output
  return fields
}

export function formatExecutionValue(value) {
  if (value == null) return '—'
  if (value === Infinity) return '∞'
  if (value === -Infinity) return '−∞'
  if (Array.isArray(value)) return '[' + value.map(formatExecutionValue).join(', ') + ']'
  if (typeof value === 'object') {
    return Object.entries(value).map(([key, item]) => `${key}: ${formatExecutionValue(item)}`).join(', ') || '∅'
  }
  return String(value)
}

function arrayOf(step) {
  if (step.array) return step.array
  if (step.items) return step.items.map(item => item?.value ?? null)
  return step.values
}

function changedEntries(key, before, after) {
  if (before == null || after == null || before === after) return []
  const changes = []
  for (const index of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const previous = formatExecutionValue(before[index]), next = formatExecutionValue(after[index])
    if (previous !== next) changes.push(`${key}[${index}]: ${previous} → ${next}`)
  }
  return changes
}

export function executionBranch(id, step, before) {
  const { array, comparing, currentIndex, currentValue, target, pseudocodeLine: line } = step
  const result = (expression, passed, also) => ({ expression, passed, also })
  if (id === 'bubble-sort') {
    if (line === 4) {
      const [j, next] = comparing
      return result(`A[${j}] > A[${next}]`, array[j] > array[next])
    }
    if (line === 7 || line === 8) return result('swapped == false', line === 8)
  }
  if (id === 'selection-sort' && line === 4) {
    const [min, j] = comparing
    return result(`A[${j}] < A[${min}]`, array[j] < array[min])
  }
  if (id === 'insertion-sort' && line === 4) {
    const [j] = comparing
    return result(`A[${j}] > key`, array[j] > step.key)
  }
  if (id === 'merge-sort' && line === 5 && step.stack.length) {
    const lo = step.stack.at(-1)[0]
    return result(`B[${step.left - lo}] <= B[${step.right - lo}]`, step.buffer[step.left - lo] <= step.buffer[step.right - lo])
  }
  if (id === 'quick-sort' && line === 3) return result(`A[${step.scan}] < pivot`, array[step.scan] < step.pivot)
  if (['linear-search', 'binary-search'].includes(id) && Number.isInteger(currentIndex)) {
    const equals = currentValue === target
    return result(`A[${currentIndex}] == target`, equals,
      !equals && id === 'binary-search' ? result('A[mid] < target', currentValue < target) : null)
  }
  if (id === 'jump-search' && step.phase === 'jump') return result('A[high] >= target', step.values[step.high] >= target)
  if (id === 'exponential-search' && step.phase === 'expand') return result('A[bound] >= target', step.values[currentIndex] >= target)
  if (id === 'interpolation-search' && line === 2) return result('A[low] <= target && target <= A[high]', step.first <= target && target <= step.last)
  if (id === 'dijkstra' && step.phase === 'inspect') {
    const { from, to, weight } = step.weightedGraph.edges[step.edge]
    const other = step.vertex === from ? to : from
    return result('distance[vertex] + weight < distance[neighbor]', step.distance[step.vertex] + weight < step.distance[other])
  }
  if (id === 'topological-sort' && line === 3) return result('inDegree[neighbor] == 0', step.degree[step.vertex] === 0)
  if (id === 'dijkstra' && step.phase === 'stale') return result('queuedDistance != distance[vertex]', true)
  if (id === 'kruskal' && ['union', 'reject'].includes(step.phase)) return result('root(u) == root(v)', step.phase === 'reject')
  if (id === 'prim' && ['candidate', 'reject'].includes(step.phase)) return result('both endpoints visited', step.phase === 'reject')
  if (id === 'bellman-ford' && before?.counters && step.edge && line === 3) {
    return result('candidate < previousDistance', step.counters.updates > before.counters.updates)
  }
  if (typeof step.improved === 'boolean') return result('candidate < currentDistance', step.improved)
  return null
}

export function describeBranch(branch) {
  if (!branch) return null
  return [branch, branch.also].filter(Boolean).map(({ expression, passed }) =>
    `${expression} → ${passed ? 'đúng' : 'sai'}`).join(' · ')
}

export function explainStep(lesson, index, inspection) {
  const step = lesson.steps[index]
  const parts = [step.message]
  if (inspection.decision) parts.push(`Điều kiện quyết định: ${inspection.decision}.`)
  if (inspection.changes.length) parts.push('Thay đổi: ' + inspection.changes.slice(0,3).join(' · ') + '.')
  if (step.finished || index === lesson.steps.length - 1) {
    parts.push(step.result == null ? 'Trace đã tới bước cuối.' : 'Kết quả đã ghi: ' + formatExecutionValue(step.result) + '.')
  }
  return parts.filter(Boolean).join(' ')
}

export function activeCallFrames(frames, index) {
  return frames.filter(frame => frame.entered <= index && frame.returned >= index)
}

export function inspectExecution(lesson, index) {
  const step = lesson.steps[index]
  const previous = lesson.steps[index - 1]
  const active = step.pseudocodeLine
  const line = Number.isInteger(active) && lesson.code[active - 1] != null ? { number: active, code: lesson.code[active - 1] } : null
  const fields = snapshotFields(step)
  const variables = Object.entries(fields).map(([key, value]) => ({ key, value: formatExecutionValue(value) }))
  const recorded = lesson.recursion?.frames
  const stackAt = (state, position) => recorded
    ? activeCallFrames(recorded, position).map(frame => frame.parameter) : state.callStackIds ?? state.stack
  const frames = stackAt(step, index)
  const stack = Array.isArray(frames) ? { frames, label: !recorded && step.callStackIds ? 'Ngăn xếp mô phỏng DFS' : 'Khung đệ quy' } : null
  const storage = []
  for (const [label, state] of [['Bộ đệm trộn', step.buffer], ['Khung đang mở', frames],
    ['Mục trong heap', ['dijkstra', 'prim'].includes(lesson.topic.id) ? step.frontier : null],
    ['Mục trong hàng đợi', lesson.topic.id === 'topological-sort' ? step.queue : step.frontierIds],
    ['Ô tần suất', step.frequency]]) {
    if (Array.isArray(state)) storage.push({ label, value: state.length })
  }
  const changes = previous ? changedEntries('A', arrayOf(previous), arrayOf(step)) : []
  if (previous) {
    const prior = snapshotFields(previous)
    for (const key of new Set([...Object.keys(prior), ...Object.keys(fields)])) {
      if (maps.has(key) && prior[key] && fields[key]) changes.push(...changedEntries(key, prior[key], fields[key]))
      else if (formatExecutionValue(prior[key]) !== formatExecutionValue(fields[key])) {
        changes.push(`${key}: ${formatExecutionValue(prior[key])} → ${formatExecutionValue(fields[key])}`)
      }
    }
    if (stack) {
      const oldFrames = formatExecutionValue(stackAt(previous, index - 1))
      const nextFrames = formatExecutionValue(frames)
      if (oldFrames !== nextFrames) changes.push(`stack: ${oldFrames} → ${nextFrames}`)
    }
    for (const { key, value } of executionCounters(step)) {
      const old = (previous.counters ?? previous)[key]
      if (old !== undefined && value !== old) changes.push(`${key}: ${old} → ${value}`)
    }
  }
  return { line, variables, stack, storage, changes, decision: describeBranch(executionBranch(lesson.topic.id, step, previous)) }
}

export function mountExecutionInspector(details) {
  let lesson, index
  const panel = details.querySelector('[data-le-inspector-body]')
  const doc = panel.ownerDocument
  const row = (tag, value) => Object.assign(doc.createElement(tag), { textContent: value })
  function write() {
    if (!details.open || !lesson) return
    const inspection = inspectExecution(lesson, index)
    const { line, variables, stack, storage, changes, decision } = inspection
    const sections = [
      ['Giải thích bước', [explainStep(lesson, index, inspection)]],
      ['Mã giả đang chạy', [line ? `${line.number} · ${line.code.trim()}` : 'Bước này không tô dòng mã giả.']],
      ['Điều kiện và nhánh', [decision ?? 'Snapshot này không ghi đủ dữ liệu để xác định nhánh.']],
      ['Biến và phần tử đang xét', variables.map(item => `${item.key} = ${item.value}`)],
      ['Ngăn xếp', stack ? [`${stack.label} (đáy → đỉnh): ${formatExecutionValue(stack.frames)}`] : []],
      ['Bộ nhớ logic', storage.map(item => `${item.label}: ${item.value}`)],
      ['Thay đổi so với bước liền trước', changes],
    ]
    panel.replaceChildren(...sections.map(([heading, lines]) => {
      const group = doc.createElement('div')
      group.append(row('strong', heading))
      if (lines.length) {
        const list = doc.createElement('ul')
        list.replaceChildren(...lines.map(line => row('li', line)))
        group.append(list)
      } else group.append(row('p', heading.startsWith('Thay đổi')
        ? index === 0 ? 'Đây là bước đầu tiên.' : 'Không có thay đổi trong các trường đang hiển thị.'
        : 'Snapshot này không có dữ liệu tương ứng.'))
      return group
    }))
  }
  details.addEventListener('toggle', write)
  return {
    update(next, position) {
      if (next === lesson && position === index) return
      lesson = next
      index = position
      write()
    },
    open() {
      details.open = true
      write()
      details.querySelector('summary').focus()
    },
  }
}
