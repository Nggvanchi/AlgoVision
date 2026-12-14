import { fillSelect, writeFeedback } from '../dom-helpers.js'
import { bindCanvasDrag } from '../canvas-drag.js'
import { generateWeightedSteps, weightedCode } from '../algorithms/weightedGraph.js'
import { advancedGraphCode, floydPath, generateAdvancedGraphSteps, pathState } from '../algorithms/advancedGraph.js'
import { hasVertex, listVertices } from '../structures/graph.js'
import { buildWeightedGraph, editWeightedGraph, maxWeightedVertices, maxWeight, orientWeightedGraph, weightedEdgeId } from '../structures/weightedGraph.js'
import { renderR2Scene } from './scene.js'
import { weightedPosition } from './scene-weighted.js'

const codeByTopic = { ...weightedCode, ...advancedGraphCode }
export const isWeightedTopic = id => Object.hasOwn(codeByTopic, id)
const topological = 'topological-sort', bellman = 'bellman-ford', floyd = 'floyd-warshall'
const forest = id => id === 'prim' || id === 'kruskal'

const sampleEdges = [[0, 1, 4], [0, 2, 0], [1, 2, 2], [1, 3, 3], [2, 3, 3], [3, 4, 1]]
function presetGraph(kind, preset) {
  const advanced = Object.hasOwn(advancedGraphCode, kind)
  if (preset === 'empty') return buildWeightedGraph(advanced, 0, [])
  if (advanced && preset === 'cycle') return buildWeightedGraph(true, 5, [[0, 1, 2], [1, 2, -4], [2, 1, 1], [2, 3, 0]])
  if (preset === 'forest') return buildWeightedGraph(advanced, 6, [[0, 1, kind === 'dijkstra' ? 2 : -2], [1, 2, 0], [3, 4, 4]])
  return buildWeightedGraph(advanced, 5, advanced ? [[0, 1, 4], [0, 2, 0], [1, 3, 3], [2, 3, -2], [3, 4, 1]] : sampleEdges)
}

export function loadWeightedLesson(topic, knowledge, input) {
  const { id } = topic
  const advanced = Object.hasOwn(advancedGraphCode, id)
  const preset = input?.preset === 'cycle' && !advanced ? 'sample' : input?.preset ?? 'sample'
  const graph = input?.graph ?? presetGraph(id, preset)
  const vertices = listVertices(graph)
  const source = id === 'kruskal' || id === topological ? null : input?.source ?? vertices[0]?.id ?? null
  const hasTarget = id === 'dijkstra' || id === bellman || id === floyd
  const target = hasTarget ? input?.target ?? (input ? null : vertices.at(-1)?.id ?? null) : null
  const steps = (advanced ? generateAdvancedGraphSteps : generateWeightedSteps)(id, graph, source, target)
  return Object.freeze({ topic, knowledge, code: codeByTopic[id], weighted: true, graph, source, target, preset,
    custom: Boolean(input?.custom), steps })
}

const counterLabels = {
  edgeScans: 'Cạnh đã xét', relaxations: 'Phép thử nới lỏng', updates: 'Cập nhật', pushes: 'Đưa vào heap',
  pops: 'Lấy khỏi heap', heapComparisons: 'So sánh heap', stale: 'Mục lỗi thời', accepted: 'Cạnh nhận',
  rejected: 'Cạnh bỏ', sortComparisons: 'So sánh khi xếp', finds: 'Find', parentLinks: 'Liên kết cha đã đi',
  compressions: 'Nén cha', unions: 'Union',
  processed: 'Đỉnh đã lấy', passes: 'Vòng đã bắt đầu', cycleScans: 'Cạnh kiểm chu trình',
  propagationScans: 'Cạnh lan ảnh hưởng', pairChecks: 'Ô đã xét', affectedPairs: 'Cặp bị ảnh hưởng',
}
const displayDistance = value => value === -Infinity ? '−∞' : value === Infinity ? '∞' : String(value)

export function mountWeightedWorkspace(form, controller, scene, onTopicChange) {
  const fields = form.elements
  const { weightedKind: kind, weightedPreset: preset, weightedDirection: direction, weightedSource: source,
    weightedTarget: target, weightedFrom: from, weightedTo: to, weightedWeight: weight,
    weightedEdit: op, weightedReset: reset, weightedApply: apply, weightedMatrix: matrixButton } = fields
  const feedback = form.querySelector('[role=status]')
  const inspection = form.querySelector('[data-weighted-selection]')
  const metrics = scene.closest('#r2-run-panel').querySelector('[data-weighted-metrics]')
  const doc = form.ownerDocument
  const layouts = new WeakMap()
  let lesson, step, selected, pair

  function selectionText() {
    const { graph } = lesson
    const label = id => graph.vertices[id].label
    if (pair) {
      const [row, col] = pair
      const { matrixIds, distances, nextHops } = step
      const distance = distances[row][col]
      const path = floydPath(step, row, col)
      const next = nextHops[row][col]
      const result = distance === -Infinity ? 'bị ảnh hưởng bởi chu trình âm' : distance === Infinity ? 'chưa có đường đi'
        : path.length ? path.map(label).join(' → ') : `đỉnh kế tiếp ${next === null ? '∅' : label(matrixIds[next])}`
      return `${label(matrixIds[row])} → ${label(matrixIds[col])}: ${displayDistance(distance)} · ${result}`
    }
    if (!selected) return ''
    const id = selected.slice(2)
    if (selected.startsWith('v:') && hasVertex(graph, id)) return `Đỉnh ${label(id)}`
    if (selected.startsWith('e:') && graph.edges[id]) {
      const edge = graph.edges[id]
      return `Cạnh ${label(edge.from)} ${graph.directed ? '→' : '–'} ${label(edge.to)}, trọng số ${edge.weight}`
    }
    return ''
  }
  function repaintSelection() {
    const pairIds = pair?.map(i => step.matrixIds[i])
    for (const node of scene.querySelectorAll('[data-weighted-key]')) {
      const pairMatch = pairIds?.includes(node.dataset.weightedVertex)
      node.toggleAttribute('data-weighted-selected', Boolean(pairMatch || (!pair && node.dataset.weightedKey === selected)))
    }
    const description = selectionText()
    if (inspection.textContent !== description) inspection.textContent = description
  }
  const announce = (message, state) => writeFeedback(feedback, state, message)
  function readWeight() {
    const value = weight.value.trim() ? Number(weight.value) : NaN
    const valid = Number.isInteger(value) && Math.abs(value) <= maxWeight && (kind.value !== 'dijkstra' || value >= 0)
    if (valid) weight.removeAttribute('aria-invalid')
    if (!valid) {
      weight.setAttribute('aria-invalid', 'true')
      throw new RangeError(kind.value === 'dijkstra' ? 'Dijkstra cần trọng số nguyên không âm từ 0 đến 999.'
        : 'Nhập trọng số nguyên từ −999 đến 999.')
    }
    return value
  }
  function syncEdit() {
    const action = op.value
    const count = Object.keys(lesson.graph.vertices).length
    from.closest('label').hidden = action === 'add-vertex'
    to.closest('label').hidden = ['add-vertex', 'remove-vertex'].includes(action)
    const needsWeight = action === 'add-edge' || action === 'weight'
    weight.closest('label').hidden = !needsWeight
    const ids = [from.value, to.value]
    const edge = ids.every(id => hasVertex(lesson.graph, id))
      ? lesson.graph.edges[weightedEdgeId(lesson.graph, ...ids)] : null
    if (action === 'weight' && edge) weight.value = String(edge.weight)
    apply.disabled = action === 'add-vertex' ? count >= maxWeightedVertices : count < (action === 'remove-vertex' ? 1 : 2)
  }
  function execute(input, message, field, id = lesson.topic.id) {
    const before = lesson
    cancelDrag()
    controller().pause()
    try {
      if (input.graph && input.preserveLayout !== false && !layouts.has(input.graph)) {
        layouts.set(input.graph, new Map(layouts.get(before.graph)))
      }
      controller().open(id, { input })
      if (id !== before.topic.id) {
        onTopicChange?.(lesson.topic)
        kind.focus({ preventScroll: true })
      }
      announce(message, 'success')
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      kind.value = before.topic.id
      direction.value = String(before.graph.directed)
      preset.value = before.preset
      field?.setAttribute('aria-invalid', 'true')
      field?.focus()
      announce(error.message, 'error')
    }
  }
  function applyPreset() {
    const graph = presetGraph(lesson.topic.id, preset.value)
    layouts.set(graph, new Map())
    const vertices = listVertices(graph)
    execute({ graph, preset: preset.value, target: vertices.at(-1)?.id }, 'Đã nạp đồ thị mẫu.', preset)
  }
  function selectItem(key) {
    const hadPair = Boolean(pair)
    pair = null
    selected = key
    const id = key.slice(2), edge = lesson.graph.edges[id]
    if (edge) {
      from.value = edge.from
      to.value = edge.to
      weight.value = String(edge.weight)
      op.value = 'weight'
    } else {
      from.value = id
      if (from.value === to.value) to.value = [...to.options].find(option => option.value && option.value !== id)?.value ?? ''
    }
    weight.removeAttribute('aria-invalid')
    announce('')
    syncEdit()
    if (hadPair) draw(step)
    else repaintSelection()
  }
  function selectPair(row, col) {
    pair = [row, col]
    selected = null
    draw(step)
    scene.focus({ preventScroll: true })
    scene.querySelector('[data-weighted-cell-selected]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
  }
  matrixButton.onclick = () => {
    if (!step?.matrixIds?.length) return
    const ids = step.matrixIds
    selectPair(Math.max(0, ids.indexOf(lesson.source)), Math.max(0, ids.indexOf(lesson.target)))
  }
  function move(id, x, y) {
    const positions = layouts.get(lesson.graph)
    const point = [Math.min(606, Math.max(40, x)), Math.min(274, Math.max(36, y))]
    if (Object.values(lesson.graph.vertices).some(vertex => {
      if (vertex.id === id) return false
      const [vx, vy] = weightedPosition(vertex, positions)
      return Math.max(Math.abs(vx - point[0]), Math.abs(vy - point[1])) < 52
    })) return
    positions.set(id, point)
    draw(step)
  }
  const enabled = () => !form.closest('[hidden]')
  const cancelDrag = bindCanvasDrag(scene, '[data-weighted-vertex]', item => {
    if (!enabled()) return
    const id = item.dataset.weightedVertex
    selectItem(item.dataset.weightedKey)
    scene.focus({ preventScroll: true })
    controller().pause()
    return [id, ...weightedPosition(lesson.graph.vertices[id], layouts.get(lesson.graph))]
  }, (id, x, y) => { if (enabled()) move(id, x, y) }, () => scene.firstElementChild)
  scene.addEventListener('click', event => {
    if (!enabled()) return
    const cell = event.target.closest('[data-weighted-cell]')
    if (cell) {
      selectPair(...cell.dataset.weightedCell.split(':').map(Number))
      return
    }
    const item = event.target.closest('[data-weighted-key]')
    if (!item) return
    selectItem(item.dataset.weightedKey)
    scene.focus({ preventScroll: true })
  })
  scene.addEventListener('keydown', event => {
    const key = event.key
    if (!enabled()) return
    if (pair && key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      pair = null
      draw(step)
      matrixButton.focus()
      return
    }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) return
    if (pair) {
      event.preventDefault()
      const last = step.matrixIds.length - 1
      const [row, col] = pair
      const clamp = value => Math.min(last, Math.max(0, value))
      selectPair(clamp(row + (key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0)),
        key === 'Home' ? 0 : key === 'End' ? last : clamp(col + (key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0)))
      return
    }
    if (event.shiftKey && key.startsWith('Arrow') && selected?.startsWith('v:')) {
      cancelDrag()
      event.preventDefault()
      controller().pause()
      const id = selected.slice(2), [x, y] = weightedPosition(lesson.graph.vertices[id], layouts.get(lesson.graph))
      move(id, x + (key === 'ArrowLeft' ? -8 : key === 'ArrowRight' ? 8 : 0),
        y + (key === 'ArrowUp' ? -8 : key === 'ArrowDown' ? 8 : 0))
      return
    }
    const keys = [...Object.keys(lesson.graph.vertices).map(id => 'v:' + id), ...Object.keys(lesson.graph.edges).map(id => 'e:' + id)]
    if (!keys.length) return
    event.preventDefault()
    const i = keys.indexOf(selected)
    const next = key === 'Home' ? 0 : key === 'End' ? keys.length - 1 : i < 0 ? 0 : i + (['ArrowLeft', 'ArrowUp'].includes(key) ? -1 : 1)
    selectItem(keys[(next + keys.length) % keys.length])
    for (const item of scene.querySelectorAll('[data-weighted-selected]')) item.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
  })

  form.oninput = event => {
    event.target.removeAttribute('aria-invalid')
    announce('')
    if (event.target === weight) {
      try { readWeight() } catch (error) { announce(error.message, 'error') }
    }
  }
  op.onchange = from.onchange = to.onchange = () => { cancelDrag(); announce(''); syncEdit() }
  preset.onchange = applyPreset
  reset.onclick = applyPreset
  direction.onchange = () => {
    try {
      const graph = orientWeightedGraph(lesson.graph, direction.value === 'true')
      execute({ ...lesson, graph, custom: true }, 'Đã đổi hướng của cạnh.', direction)
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      direction.value = String(lesson.graph.directed)
      direction.setAttribute('aria-invalid', 'true')
      announce(error.message, 'error')
    }
  }
  kind.onchange = () => {
    const id = kind.value
    try {
      const graph = forest(id) || id === topological ? orientWeightedGraph(lesson.graph, id === topological) : lesson.graph
      execute({ ...lesson, graph }, 'Đã tạo trace cho thuật toán đã chọn.', kind, id)
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      kind.value = lesson.topic.id
      kind.setAttribute('aria-invalid', 'true')
      announce(error.message, 'error')
    }
  }
  source.onchange = target.onchange = () => {
    execute({ ...lesson, source: source.value || null, target: target.value || null },
      'Đã cập nhật đầu vào. Chọn Phát hoặc tua để xem các bước.', null)
  }
  form.onsubmit = event => {
    event.preventDefault()
    cancelDrag()
    controller().pause()
    const action = op.value
    const needsWeight = action === 'add-edge' || action === 'weight'
    try {
      const graph = editWeightedGraph(lesson.graph, action, from.value, to.value, needsWeight ? readWeight() : null)
      execute({ ...lesson, graph, source: hasVertex(graph, lesson.source) ? lesson.source : null,
        target: hasVertex(graph, lesson.target) ? lesson.target : null, custom: true },
      'Đã sửa đồ thị và tạo trace mới.', null)
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      if (weight.hasAttribute('aria-invalid')) weight.focus()
      announce(error.message, 'error')
    }
  }

  function draw(next, advance) {
    step = next
    const frame = pair ? {
      ...next, ...pathState(lesson.graph, floydPath(next, ...pair)), matrixSelection: pair,
      source: next.matrixIds[pair[0]], target: next.matrixIds[pair[1]],
    } : next
    renderR2Scene(scene, frame, layouts.get(lesson.graph), advance && !scene.hasAttribute('data-dragging'))
    repaintSelection()
  }
  return {
    cancelDrag,
    sync(next) {
      cancelDrag()
      form.hidden = !next.weighted
      metrics.hidden = !next.weighted
      pair = null
      if (!next.weighted) { lesson = next; selected = null; return }
      const previous = lesson
      lesson = next
      if (previous?.graph !== next.graph) selected = null
      if (!layouts.has(next.graph)) layouts.set(next.graph, new Map())
      scene.setAttribute('aria-label', 'Đồ thị. Dùng phím mũi tên chọn đỉnh hoặc cạnh; Shift và phím mũi tên di chuyển đỉnh.')
      kind.value = next.topic.id
      preset.value = next.preset
      direction.value = String(next.graph.directed)
      direction.disabled = forest(next.topic.id) || next.topic.id === topological
      weight.min = next.topic.id === 'dijkstra' ? '0' : String(-maxWeight)
      source.closest('label').hidden = next.topic.id === 'kruskal' || next.topic.id === topological
      target.closest('label').hidden = !['dijkstra', bellman, floyd].includes(next.topic.id)
      preset.querySelector('[value=cycle]').hidden = !Object.hasOwn(advancedGraphCode, next.topic.id)
      const vertices = listVertices(next.graph)
      matrixButton.hidden = next.topic.id !== floyd || !vertices.length
      const prevFrom = from.value, prevTo = to.value
      for (const [select, value] of [[source, next.source], [target, next.target], [from, prevFrom], [to, prevTo]]) {
        const entries = select === target || !vertices.length ? [{ id: '', label: select === target ? 'Tất cả đỉnh' : 'Chưa có đỉnh' }, ...vertices] : vertices
        fillSelect(select, entries.map(({ id, label }) => [id, label]))
        if (entries.some(entry => entry.id === value)) select.value = value
        else if (select === to && vertices.length > 1) select.value = vertices[1].id
        select.disabled = !vertices.length
      }
      syncEdit()
      for (const node of form.querySelectorAll('[aria-invalid]')) node.removeAttribute('aria-invalid')
      announce('')
    },
    render(next, advance) {
      draw(next, advance)
      const name = id => lesson.graph.vertices[id].label
      const edgeName = id => {
        const edge = lesson.graph.edges[id]
        return `${name(edge.from)}${lesson.graph.directed ? '→' : '–'}${name(edge.to)} (${edge.weight})`
      }
      const data = Object.entries(next.counters).map(([key, count]) => `${counterLabels[key]}: ${count}`)
      if (next.degree) {
        data.push('Bậc vào: ' + Object.entries(next.degree).map(([id, value]) => `${name(id)} ${value}`).join(', '),
          'Hàng đợi bậc vào 0: ' + (next.queue.map(name).join(', ') || '∅'),
          'Thứ tự: ' + (next.order.map(name).join(' → ') || '∅'))
        if (next.blocked?.length) data.push('Còn lại: ' + next.blocked.map(name).join(', '))
      } else if (next.distances) {
        if (next.k !== undefined) data.push(`Trung gian k: ${name(next.matrixIds[next.k])}`)
        if (next.i !== undefined) data.push(`Hàng i: ${name(next.matrixIds[next.i])}`, `Cột j: ${name(next.matrixIds[next.j])}`)
        if (next.negative?.length) data.push('Đường chéo âm: ' + next.negative.map(name).join(', '))
      } else if (next.distance) {
        data.push(...Object.entries(next.distance).map(([id, distance]) =>
          `${name(id)}: ${displayDistance(distance)}${next.predecessor[id] ? ` (trước: ${name(next.predecessor[id])})` : ''}`))
        if (next.settled) data.push(`Đã chốt: ${next.settled.map(name).join(', ') || '∅'}`)
        if (next.negative?.length) data.push('Không xác định do chu trình âm: ' + next.negative.map(name).join(', '))
        if (next.unreachable?.length) data.push('Không thể tới: ' + next.unreachable.map(name).join(', '))
      } else data.push(`Tổng trọng số: ${next.total}`, `Thành phần: ${next.components}`,
        'Cạnh đã nhận: ' + (next.selectedEdges.map(edgeName).join(', ') || '∅'))
      if (next.frontier) data.push('Heap: ' + (next.frontier.map(entry => entry.id ? edgeName(entry.id)
        : `${name(entry.vertex)} (${entry.distance})`).join(', ') || '∅'))
      if (next.parents) data.push('Cha DSU: ' + Object.entries(next.parents).map(([id, parent]) => `${name(id)}→${name(parent)}`).join(', '),
        'Cỡ tập: ' + Object.entries(next.sizes).map(([id, size]) => `${name(id)}: ${size}`).join(', '),
        'Thứ tự cạnh: ' + (next.order.map(edgeName).join(', ') || '∅'))
      metrics.textContent = data.join(' · ')
    },
  }
}
