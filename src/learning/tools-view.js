import { fillSelect, splitInput } from '../dom-helpers.js'
import { isBackdropClick } from '../motion.js'
import { renderLearningPaths } from './knowledge.js'
import { comparisonGroups, complexitySample, complexityTopics, createComparison, learningTopic } from './traces.js'
import { createComparisonPlayer } from './comparison-player.js'
import { formatExecutionValue } from './inspector.js'
import { readLessonKnowledge } from '../lessons/knowledge.js'
import { renderR2Scene } from '../lessons/scene.js'
import { createSvgElement } from '../svg-dom.js'
import { BASE_DELAY } from '../step-tools.js'
import { learningPresets } from './presets.js'
import { recursionTopics } from './recursion.js'
import { mountPractice } from './practice.js'

const make = (doc, tag, text) => Object.assign(doc.createElement(tag), { textContent: text })
const topicEntries = ids => ids.map(id => [id, learningTopic(id).name])
export const cloneTemplate = (doc, id) => doc.importNode(doc.getElementById(id).content.firstElementChild, true)
const setText = (node, value) => { if (node.textContent !== value) node.textContent = value }

function bindPlayback(root, controller, label) {
  const slider = root.querySelector('input')
  const position = root.querySelector('output')
  slider.setAttribute('aria-label', `Tua đến bước · ${label}`)
  const buttons = Object.fromEntries([...root.querySelectorAll('button')].map(button => {
    const action = button.dataset.leCommand
    button.addEventListener('click', () => {
      if (action === 'toggle') controller.getSnapshot().state === 'running' ? controller.pause() : controller.run()
      else controller[action]()
    })
    return [action, button]
  }))
  slider.addEventListener('input', () => controller.seek(slider.value))
  slider.addEventListener('change', () => controller.seek(slider.value))
  return () => {
    const { state, stepIndex, stepCount, controls } = controller.getSnapshot()
    const text = stepCount ? `Bước ${stepIndex + 1} / ${stepCount}` : 'Chưa có trace'
    setText(position, text)
    slider.max = String(Math.max(0, stepCount - 1))
    slider.value = String(stepIndex)
    slider.disabled = stepCount <= 1
    slider.setAttribute('aria-valuetext', text)
    buttons.previous.disabled = !controls.previous
    buttons.next.disabled = !controls.next || stepIndex + 1 >= stepCount
    buttons.reset.disabled = !stepCount
    buttons.toggle.disabled = stepCount <= 1
    buttons.toggle.dataset.playing = String(controls.pause)
    setText(buttons.toggle, state === 'running' ? 'Tạm dừng' : state === 'completed' ? 'Chạy lại' : 'Phát')
    for (const button of Object.values(buttons)) button.setAttribute('aria-label', `${button.textContent} · ${label}`)
  }
}

function resultText(trace, group) {
  const { result, steps } = trace
  const graph = steps.at(-1).weightedGraph
  if (group === 'searching') return result < 0 ? 'Không tìm thấy.' : `Tìm thấy ở chỉ số gốc ${result} (từ 0).`
  if (group === 'paths') return 'Khoảng cách cuối: ' + (Object.entries(result).map(([id, distance]) =>
    `${graph.vertices[id].label} = ${formatExecutionValue(distance)}`).join(', ') || 'đồ thị rỗng.')
  if (group === 'forest') return result.components === 0 ? 'Đồ thị rỗng.'
    : `${result.components === 1 ? 'Cây khung' : 'Rừng khung'}: ${result.components} thành phần, tổng ${result.total}.`
  return 'Mảng kết quả: ' + formatExecutionValue(result)
}

function mountResult(card, controller, side) {
  const doc = card.ownerDocument, $ = selector => card.querySelector(selector)
  const playback = cloneTemplate(doc, 'le-playback-template')
  $('[data-le-independent]').append(playback)
  const updatePlayback = bindPlayback(playback, controller, side)
  let lastTrace, lastStep
  return (trace, index, group, independent) => {
    playback.hidden = !independent
    if (independent) updatePlayback()
    if (!trace) return
    const step = trace.steps[index], scene = $('.le-scene')
    if (step === lastStep && trace === lastTrace) return
    if (trace !== lastTrace) {
      const name = trace.topic.name
      $('[data-le-title]').textContent = `${side} · ${name}`
      scene.setAttribute('aria-label', `Mô phỏng ${name}`)
      const { time, space, idea } = readLessonKnowledge(doc, trace.topic.id)
      $('[data-le-big-o]').textContent = `Thời gian: ${time} · Bộ nhớ phụ: ${space}`
      $('[data-le-approach]').textContent = idea
      lastTrace = trace
    }
    lastStep = step
    renderR2Scene(scene, step)
    $('[data-le-position]').textContent = `Bước ${index + 1} / ${trace.steps.length}`
    $('[data-le-message]').textContent = step.message ?? ''
    const code = trace.code[step.pseudocodeLine - 1]
    $('[data-le-line]').textContent = code ? `${step.pseudocodeLine} · ${code.trim()}` : ''
    $('[data-le-counters]').replaceChildren(...trace.counters(step)
      .flatMap(({ label, value }) => [make(doc, 'dt', label), make(doc, 'dd', String(value))]))
    $('[data-le-outcome]').textContent = index === trace.steps.length - 1 ? resultText(trace, group) : 'Kết quả xuất hiện ở bước cuối.'
  }
}

function dataFor(group, preset) {
  if (group === 'paths' || group === 'forest') {
    return preset === 'empty' ? ['0', '', '', ''] : preset === 'edge'
      ? ['5', group === 'paths' ? 'A-B:0; C-D:3' : 'A-B:-3; C-D:0', 'A', 'E']
      : ['5', 'A-B:4; A-C:0; B-C:2; B-D:3; C-D:3; D-E:1', 'A', 'E']
  }
  return [preset === 'empty' ? '' : group === 'sorting' ? preset === 'edge' ? '4, 3, 1, 1, 0, -1' : '5, 2, -1, 4, 2'
    : preset === 'edge' ? '-5, -5, 0, 0, 3' : '-5, 0, 2, 4, 4, 7, 9', preset === 'edge' ? '-5' : '4']
}

function mountComparison(root, scheduler) {
  const doc = root.ownerDocument, $ = selector => root.querySelector(selector)
  const form = $('[data-le-inputs]'), feedback = $('#le-feedback')
  const { leGroup: group, leLeft: left, leRight: right, lePreset: preset, leArray: array, leSearchTarget: searchTarget,
    leVertices: size, leEdges: edges, leSource: source, leGraphTarget: target, leDirected: directed } = form.elements
  const results = $('[data-le-results]'), mode = $('[data-le-mode]'), speed = $('[data-le-speed]')
  const sharedRoot = cloneTemplate(doc, 'le-playback-template')
  $('[data-le-shared]').append(sharedRoot)
  let pair = null, selectedGroup
  const player = createComparisonPlayer({ scheduler, getDelay: () => BASE_DELAY / Number(speed.value), onChange: render })
  const updateShared = bindPlayback(sharedRoot, player.shared, 'Cả hai thuật toán')
  const renderPanels = player.panels.map((panel, i) => {
    const card = cloneTemplate(doc, 'le-result-template')
    $('[data-le-panels]').append(card)
    return mountResult(card, panel, i === 0 ? 'A' : 'B')
  })
  function render() {
    const independent = player.getMode() === 'independent'
    sharedRoot.hidden = independent
    $('[data-le-sync-note]').hidden = independent
    if (!independent) updateShared()
    const indices = player.positions()
    if (pair) renderPanels.forEach((draw, i) => draw(pair[i], indices[i], selectedGroup, independent))
  }
  const showingGraph = () => ['forest', 'paths'].includes(group.value)
  function announce(value, error = false) {
    feedback.dataset.state = error ? 'error' : 'info'
    setText(feedback, value)
  }
  function apply(chosen = '') {
    player.pause()
    for (const field of form.querySelectorAll('[aria-invalid]')) field.removeAttribute('aria-invalid')
    let field = left
    const fail = message => { throw new RangeError(message) }
    const integer = (input, limit) => {
      field = input
      if (!/^[+-]?\d{1,3}$/.test(input.value.trim()) || Math.abs(Number(input.value)) > limit) fail(`Nhập số nguyên trong khoảng −${limit} đến ${limit}.`)
      return Number(input.value)
    }
    try {
      let input
      const id = group.value
      if (showingGraph()) {
        const vertices = integer(size, 8)
        if (vertices < 0) fail('Số đỉnh phải từ 0 đến 8.')
        field = edges
        const tokens = edges.value.trim() ? edges.value.trim().toUpperCase().split(/[\s,;]+/) : []
        if (tokens.length > 56) fail('Đồ thị tối đa 56 cạnh có hướng.')
        const triples = tokens.map(token => {
          const match = /^([A-H])-([A-H]):([+-]?\d{1,3})$/.exec(token)
          if (!match) fail('Ghi cạnh theo dạng A-B:4; A-C:0.')
          return [match[1].charCodeAt(0) - 65, match[2].charCodeAt(0) - 65, Number(match[3])]
        })
        function vertex(input) {
          field = input
          const value = input.value.trim().toUpperCase()
          if (!value) return null
          if (!/^[A-H]$/.test(value) || value.charCodeAt(0) >= 65 + vertices) fail('Chọn tên đỉnh có trong đồ thị.')
          return 'v' + (value.charCodeAt(0) - 64)
        }
        input = { size: vertices, edges: triples, directed: id === 'paths' && directed.checked,
          source: vertex(source), target: id === 'paths' ? vertex(target) : null }
        field = edges
      } else {
        field = array
        const tokens = splitInput(array.value)
        if (tokens.some(token => !/^[+-]?\d{1,3}$/.test(token)) || tokens.length > 12) fail('Nhập tối đa 12 số nguyên, cách nhau bằng dấu phẩy hoặc khoảng trắng.')
        input = { values: tokens.map(Number), target: id === 'searching' ? integer(searchTarget, 999) : null }
        field = array
      }
      if (left.value === right.value) {
        field = right
        fail('Hãy chọn hai thuật toán khác nhau.')
      }
      pair = createComparison(id, [left.value, right.value], input)
      selectedGroup = id
      results.hidden = false
      player.load(pair.map(trace => trace.steps))
      announce(`Đã nạp cùng dữ liệu cho ${pair[0].topic.name} và ${pair[1].topic.name}.`)
      return true
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      results.hidden = true
      field.setAttribute('aria-invalid', 'true')
      if (!chosen) field.focus()
      announce(error.message, true)
      return false
    }
  }
  function loadPreset(name) {
    preset.value = name
    if (showingGraph()) {
      const values = dataFor(group.value, name)
      ;[size, edges, source, target].forEach((input, i) => { input.value = values[i] })
      directed.checked = false
    } else [array.value, searchTarget.value] = dataFor(group.value, name)
    apply('preset')
  }
  function changeGroup(id, preferred) {
    group.value = id
    const config = comparisonGroups[id]
    for (const node of [left, right]) fillSelect(node, topicEntries(config.ids))
    left.value = preferred ?? config.ids[0]
    right.value = config.ids.find(id => id !== left.value)
    $('[data-le-group-note]').textContent = config.note
    $('[data-le-array]').hidden = showingGraph()
    $('[data-le-graph]').hidden = !showingGraph()
    $('[data-le-graph-target]').hidden = id !== 'paths'
    $('[data-le-directed]').hidden = id !== 'paths'
    $('[data-le-search-target]').hidden = id !== 'searching'
    loadPreset('sample')
  }
  fillSelect(group, Object.entries(comparisonGroups).map(([key, value]) => [key, value.label]))
  group.addEventListener('change', () => changeGroup(group.value))
  preset.addEventListener('change', () => {
    if (preset.value) loadPreset(preset.value)
    else (showingGraph() ? edges : array).focus()
  })
  for (const field of [left, right]) field.addEventListener('change', () => apply('algorithm'))
  form.addEventListener('input', event => {
    const field = event.target
    if ([group, preset, left, right].includes(field)) return
    player.pause()
    preset.value = ''
    field.removeAttribute('aria-invalid')
    results.hidden = true
    announce('Chọn Nạp dữ liệu so sánh để cập nhật hai trace.')
  })
  form.addEventListener('submit', event => { event.preventDefault(); apply() })
  mode.addEventListener('change', () => player.setMode(mode.value))
  changeGroup('sorting')
  return {
    pause: player.pause,
    showTopic(id) {
      const match = Object.entries(comparisonGroups).find(([, config]) => config.ids.includes(id))
      if (match) changeGroup(match[0], id)
    },
  }
}

function drawChart(doc, title, unit, sizes, series) {
  const block = doc.createElement('section')
  block.className = 'le-chart'
  block.append(make(doc, 'h4', title))
  const width = 340, height = 190, originX = 37, originY = 154, lastX = 321
  const scale = Math.max(1, ...series.flatMap(line => line.values))
  const x = i => sizes.length === 1 ? originX + 8 : originX + (lastX - originX) * i / (sizes.length - 1)
  const y = value => originY - 121 * value / scale
  const svg = createSvgElement(doc, 'svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': `${title}. Giá trị theo cỡ dữ liệu n; xem bảng để đọc số.` })
  const add = (tag, attrs, label) => {
    const node = createSvgElement(doc, tag, attrs)
    if (label != null) node.textContent = label
    svg.append(node)
  }
  add('path', { d: `M${originX} 29 V${originY} H${lastX + 6}`, fill: 'none', stroke: 'currentColor' })
  add('text', { x: originX - 7, y: originY + 4, 'text-anchor': 'end' }, '0')
  add('text', { x: originX - 7, y: 36, 'text-anchor': 'end' }, Number(scale.toFixed(2)))
  add('text', { x: x(0), y: 176, 'text-anchor': 'middle' }, '1')
  if (sizes.length > 1) add('text', { x: lastX, y: 176, 'text-anchor': 'middle' }, sizes.at(-1))
  add('text', { x: 173, y: 176, 'text-anchor': 'middle' }, 'n')
  series.forEach(({ values }, index) => {
    const stroke = index ? 'var(--r2-text)' : 'var(--r2-primary)'
    if (values.length > 1) add('polyline', { points: values.map((value, i) => `${x(i)},${y(value)}`).join(' '),
      fill: 'none', stroke, 'stroke-width': 2, 'stroke-dasharray': index ? '5 3' : 'none' })
    else if (index) add('rect', { x: x(0) - 4, y: y(values[0]) - 4, width: 8, height: 8, fill: 'none', stroke })
    else add('circle', { cx: x(0), cy: y(values[0]), r: 3, fill: stroke })
  })
  block.append(svg, make(doc, 'p', series.map((line, i) => `${i ? 'Nét đứt / ô vuông' : 'Nét liền / chấm tròn'}: ${line.label}`).join(' · ')))
  const table = doc.createElement('table')
  const caption = make(doc, 'caption', unit)
  const headings = doc.createElement('tr')
  const top = doc.createElement('thead')
  headings.replaceChildren(...['n', ...series.map(line => line.label)].map(label => Object.assign(make(doc, 'th', label), { scope: 'col' })))
  top.append(headings)
  const body = doc.createElement('tbody')
  body.replaceChildren(...sizes.map((n, i) => {
    const row = doc.createElement('tr')
    row.append(Object.assign(make(doc, 'th', n), { scope: 'row' }),
      ...series.map(line => make(doc, 'td', Number(line.values[i].toFixed(2)))))
    return row
  }))
  table.append(caption, top, body)
  block.append(table)
  return block
}

function mountComplexity(root) {
  const doc = root.ownerDocument, $ = selector => root.querySelector(selector)
  const topic = $('[data-le-complexity-topic]'), size = $('[data-le-size]')
  fillSelect(topic, topicEntries(complexityTopics))
  function render() {
    const sample = complexitySample(topic.value, Number(size.value))
    const text = size.value + ' phần tử'
    size.setAttribute('aria-valuetext', text)
    $('[data-le-size-result]').textContent = text
    $('[data-le-complexity-time]').textContent = sample.time
    $('[data-le-complexity-space]').textContent = 'Bộ nhớ phụ mô hình: ' + sample.space
    $('[data-le-charts]').replaceChildren(
      drawChart(doc, 'Đường tăng trưởng lý thuyết', 'Giá trị biểu thức minh họa', sample.sizes, sample.theory),
      drawChart(doc, 'Thao tác thực từ trace', sample.unit, sample.sizes, sample.measured),
    )
  }
  size.addEventListener('input', render)
  topic.addEventListener('change', render)
  return id => {
    if (complexityTopics.includes(id)) topic.value = id
    render()
  }
}

export function connectLearningTools(document, { scheduler, onOpen, getLesson, onStudy } = {}) {
  let dialog, opener, comparison, complexity, show
  function pause() { comparison?.pause() }
  function close(returnFocus) {
    pause()
    if (!dialog?.open) return
    const trigger = opener
    opener = null
    dialog.close()
    if (returnFocus && trigger?.isConnected && !trigger.closest('[hidden]')) trigger.focus({ preventScroll: true })
  }
  function onRoute() { close(false) }
  function onVisibility() { if (document.hidden) pause() }
  function onClick(event) {
    const trigger = event.target.closest?.('[data-le-open]')
    if (!trigger || document.querySelector('dialog[open]')) return
    if (!dialog) {
      dialog = cloneTemplate(document, 'le-tools-template')
      const closeButton = dialog.querySelector('[data-le-close]'), picker = dialog.querySelector('[data-le-view]')
      comparison = mountComparison(dialog.querySelector('[data-le-comparison]'), scheduler)
      complexity = mountComplexity(dialog.querySelector('[data-le-complexity]'))
      const $ = selector => dialog.querySelector(selector)
      const practice = mountPractice($('[data-le-panel=practice]'))
      const preset = $('[data-le-preset]'), recursion = $('[data-le-recursion-topic]')
      const back = $('[data-le-preset-restore]')
      renderLearningPaths($('[data-le-panel=paths]'))
      let context
      fillSelect(recursion, [['merge-sort','Merge Sort'],['quick-sort','Quick Sort'],['dfs','DFS đệ quy'],['bst','Chiều cao BST']])
      function presetDetails() {
        const chosen = preset.options[Number(preset.value)]
        $('[data-le-preset-goal]').textContent = chosen.dataset.goal
        $('[data-le-preset-condition]').textContent = chosen.dataset.condition
      }
      preset.addEventListener('change', presetDetails)
      function start(kind, value, label) { close(false); onStudy?.(kind, value, label) }
      $('[data-le-preset-start]').addEventListener('click', () => start('preset', Number(preset.value), preset.options[Number(preset.value)].textContent.trim()))
      back.addEventListener('click', () => start('default', context))
      $('[data-le-recursion-start]').addEventListener('click', () => start('recursion', recursion.value))
      show = (mode, id = context, opening = false) => {
        context = id
        picker.value = mode
        for (const panel of dialog.querySelectorAll('[data-le-panel]')) panel.hidden = panel.dataset.lePanel !== mode
        if (mode !== 'comparison') pause()
        if (mode === 'comparison' && context && opening) comparison.showTopic(context)
        if (mode === 'complexity') complexity(opening ? context : null)
        if (mode === 'practice') practice(context ? getLesson?.() : null)
        if (mode === 'presets') {
          const index = learningPresets.findIndex(entry => entry[0] === context)
          if (index >= 0) preset.value = String(index)
          presetDetails()
          back.hidden = !(context && getLesson?.().lesson.study)
        }
        if (mode === 'recursion' && recursionTopics.includes(context)) recursion.value = context
      }
      picker.addEventListener('change', () => show(picker.value))
      dialog.addEventListener('click', event => {
        if (isBackdropClick(event)) return close(true)
        const link = event.target.closest('[data-le-panel=paths] a')
        if (link && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
          close(link.hash === document.defaultView.location.hash)
        }
      })
      dialog.addEventListener('cancel', event => { event.preventDefault(); close(true) })
      dialog.addEventListener('close', pause)
      closeButton.addEventListener('click', () => close(true))
      document.body.append(dialog)
    }
    opener = trigger
    onOpen?.()
    show(trigger.dataset.leOpen, trigger.dataset.leTopic ?? null, true)
    dialog.showModal()
    dialog.querySelector('[data-le-close]').focus()
  }
  document.addEventListener('click', onClick)
  document.addEventListener('visibilitychange', onVisibility)
  document.addEventListener('algovision:viewchange', onRoute)
  return () => {
    close(false)
    dialog?.remove()
    document.removeEventListener('click', onClick)
    document.removeEventListener('visibilitychange', onVisibility)
    document.removeEventListener('algovision:viewchange', onRoute)
  }
}
