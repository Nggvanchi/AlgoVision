import { divideSortLessons } from '../algorithms/divideSort.js'
import { generateBstHeightSteps, bstHeightPseudocode } from '../algorithms/bstHeight.js'
import { generateGraphDfsSteps, listDfsPseudocode } from '../algorithms/graphDfs.js'
import { buildTree } from '../structures/bst.js'
import { buildGraph } from '../structures/graph.js'
import { englishPseudocodeLine, freezeLessonValue } from '../lessons/lesson-traces.js'
import { activeCallFrames, formatExecutionValue } from './inspector.js'

export const recursionTopics = Object.freeze(['merge-sort', 'quick-sort', 'dfs', 'bst'])

export function withCallTrace(generate, resultsLabel) {
  const frames = [], stack = []
  const observe = (step, event, value) => {
    if (event === 'call') {
      const frame = { id: frames.length, parent: stack.at(-1)?.id ?? null, depth: stack.length,
        entered: step, base: null, returned: null, parameter: value }
      frames.push(frame)
      stack.push(frame)
      return
    }
    const current = stack.at(-1)
    if (event === 'base') current.base = step
    else {
      current.returned = step
      current.result = value
      stack.pop()
    }
  }
  const steps = generate(observe)
  if (stack.length || frames.some(frame => frame.returned == null || frame.returned >= steps.length)) {
    throw new Error('Unbalanced recursion trace.')
  }
  return { steps, recursion: freezeLessonValue({ frames, resultsLabel }) }
}

export function buildRecursiveLesson(topic, knowledge, values) {
  const { id } = topic
  if (Object.hasOwn(divideSortLessons, id)) {
    const { code, generate, sample } = divideSortLessons[id]
    const input = values ?? sample
    return { topic, knowledge, code, values: Object.freeze([...input]), custom: values != null,
      ...withCallTrace(observe => generate(input, observe), 'Đoạn đã sắp khi trả điều khiển') }
  }
  if (id === 'bst') {
    const tree = buildTree(values ?? [4, 2, 6, 1, 3, 5, 7])
    return { topic, knowledge: { ...knowledge, definition: 'Tính chiều cao theo số cạnh từ nút đến lá xa nhất.',
      idea: 'Đệ quy tính chiều cao hai cây con rồi lấy giá trị lớn hơn cộng một.', example: 'Nút rỗng trả −1; lá trả 0.',
      time: 'O(n)', space: 'O(h + 1) khung đệ quy.', condition: 'Cây hữu hạn; trace minh họa lưu bối cảnh của từng lời gọi.' },
    code: bstHeightPseudocode, study: true,
    ...withCallTrace(observe => freezeLessonValue(generateBstHeightSteps(tree, observe)
      .map(step => ({ ...step, kind: 'bst-height' }))), 'Chiều cao trả về') }
  }
  if (id === 'dfs') {
    const graph = buildGraph(false, 5, [[0,1],[0,2],[1,3],[2,3],[3,4]])
    return { topic, knowledge, code: listDfsPseudocode.map(englishPseudocodeLine), study: true,
      ...withCallTrace(observe => freezeLessonValue(generateGraphDfsSteps(graph, 'v1', 'list', observe)
        .map(step => ({ ...step, kind: 'dfs' }))), 'Đỉnh mới thăm khi trả điều khiển') }
  }
  throw new RangeError('Bài này chưa có trace đệ quy.')
}

export function callState(recursion, index) {
  const frames = recursion.frames.filter(frame => frame.entered <= index)
  const stack = activeCallFrames(frames, index)
  return { frames, stack, active: stack.at(-1)?.id ?? null }
}

export function mountRecursion(details) {
  const doc = details.ownerDocument
  const stackText = details.querySelector('[data-le-call-stack]')
  const action = details.querySelector('[data-le-call-action]')
  const tree = details.querySelector('[data-le-call-tree]')
  const info = details.querySelector('[data-le-frame-info]')
  let lesson, index, selected = null
  const name = frame => Array.isArray(frame.parameter) ? `sort(${frame.parameter.join(', ')})`
    : lesson.topic.id === 'dfs' ? `DFS(${frame.parameter})` : `height(${frame.parameter ?? 'null'})`
  function render() {
    if (!details.open || !lesson?.recursion) return
    const { frames, stack, active } = callState(lesson.recursion, index)
    const current = frames.find(frame => frame.id === active)
    if (!frames.some(frame => frame.id === selected)) selected = null
    stackText.textContent = stack.map(name).join(' → ') || '∅'
    action.textContent = lesson.steps[index].message
    const focused = tree.contains(doc.activeElement) ? Number(doc.activeElement.dataset.frame) : null
    const rows = new Map()
    tree.replaceChildren()
    for (const frame of frames) {
      const row = doc.createElement('li')
      row.dataset.depth = frame.depth
      const button = doc.createElement('button')
      button.type = 'button'
      button.dataset.frame = frame.id
      button.textContent = `#${frame.id + 1} ${name(frame)}${frame.id === active ? ' · Đang xét' : ''}`
      button.setAttribute('aria-pressed', String(frame.id === (selected ?? active)))
      if (frame.id === active) button.setAttribute('aria-current', 'step')
      row.append(button)
      const owner = rows.get(frame.parent)
      if (owner && !owner.lastElementChild.matches('ol')) owner.append(doc.createElement('ol'))
      ;(owner?.lastElementChild ?? tree).append(row)
      rows.set(frame.id, row)
    }
    const frame = frames.find(frame => frame.id === selected) ?? current
    if (frame) {
      const parts = [name(frame), `Độ sâu ${frame.depth}`, frame.parent === null ? 'Gốc' : `Lời gọi cha #${frame.parent + 1}`,
        `Gọi ở bước ${frame.entered + 1}`]
      if (frame.base !== null && frame.base <= index) parts.push('Đã gặp điều kiện dừng')
      if (frame.returned <= index) parts.push(`Về ở bước ${frame.returned + 1}`, lesson.recursion.resultsLabel + ' ' + formatExecutionValue(frame.result))
      info.textContent = parts.join(' · ')
    } else info.textContent = frames.length ? 'Ngăn xếp đã rỗng. Chọn một lời gọi để xem chi tiết.' : 'Chưa gọi hàm.'
    if (focused !== null) (tree.querySelector(`[data-frame="${focused}"]`) ??
      tree.querySelector('[aria-current=step]') ?? details.querySelector('summary')).focus({ preventScroll: true })
  }
  tree.addEventListener('click', event => {
    const button = event.target.closest('[data-frame]')
    if (!button) return
    selected = Number(button.dataset.frame)
    render()
  })
  details.addEventListener('toggle', render)
  return {
    update(next, position) {
      if (lesson === next && index === position) return
      if (lesson !== next) selected = null
      lesson = next
      index = position
      details.hidden = !lesson.recursion
      render()
    },
    open() { details.open = true; render() },
  }
}
