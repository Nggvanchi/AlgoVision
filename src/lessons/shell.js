import { clearInputFeedback, writeFeedback } from '../dom-helpers.js'
import { clearFrameMotion, createRouteMotion, syncIndicator, watchIndicators } from '../motion.js'
// Mount one R2 shell on a dedicated host.
// Existing custom-operation controllers remain independent.
import { extensionTopics, topics } from './catalog.js'
import { divideSortLessons, maxSortItems } from '../algorithms/divideSort.js'
import { advancedSortLessons, maxCountingRange } from '../algorithms/advancedSort.js'
import { advancedSearchLessons, generateAdvancedSearchSteps } from '../algorithms/advancedSearch.js'
import { mountSceneSelection } from './scene-selection.js'
import { createList, generateListSteps, listCode, maxListItems } from '../algorithms/linkedListOperations.js'
import { createR2Lesson, supportedLessonIds, englishPseudocodeLine } from './lesson-traces.js'
import { createR2LessonController } from './lesson-controller.js'
import { updateLessonView } from './lesson-view.js'
import { BASE_DELAY, previewTimeline } from '../step-tools.js'
import { isQueueTopic, loadQueueLesson, mountQueueWorkspace } from './queue-workspace.js'
import { isOrderedTopic, loadOrderedLesson, mountOrderedWorkspace } from './ordered-workspace.js'
import { loadProbeLesson, mountProbeWorkspace, probeTopic } from './probe-workspace.js'
import { isWeightedTopic, loadWeightedLesson, mountWeightedWorkspace } from './weighted-workspace.js'
import { fitStatusChips } from './scene.js'
import { readLessonKnowledge } from './knowledge.js'
import { mountExecutionInspector } from '../learning/inspector.js'
import { cloneTemplate, connectLearningTools } from '../learning/tools-view.js'
import { arrayPresets, learningPresets, loadLearningPreset } from '../learning/presets.js'
import { buildRecursiveLesson, mountRecursion } from '../learning/recursion.js'
import { mountKnowledge } from '../learning/knowledge.js'
import { learningTopic } from '../learning/traces.js'

export function mountR2Shell(host, { initialTopic = 'array', ids = supportedLessonIds, loadLesson = (id, input) => createR2Lesson(id, input ?? null), renderScene, scheduler, getDelay, onTopicChange, onCustom, onNavigate, onTheme } = {}) {
  const doc = host.ownerDocument
  const allowed = [...topics, ...extensionTopics].filter(topic => ids.includes(topic.id))
  if (initialTopic !== null && !allowed.some(topic => topic.id === initialTopic)) throw new RangeError('Chủ đề khởi tạo không có adapter.')
  const el = (tag, cls, text) => {
    const node = doc.createElement(tag)
    node.className = cls
    node.textContent = text
    return node
  }
  const button = (label, cls = '') => { const node = el('button', cls, label); node.type = 'button'; return node }
  const root = cloneTemplate(doc, 'lesson-shell')
  const $ = selector => root.querySelector(selector)
  const picker = $('.r2-topic-picker'), summary = $('summary'), menu = $('.r2-topic-menu')
  const speed = $('.r2-speed')
  const topicButtons = new Map()
  for (const [category, label] of [['structures', 'Cấu trúc dữ liệu'], ['algorithms', 'Giải thuật']]) {
    const group = allowed.filter(topic => topic.category === category)
    if (!group.length) continue
    menu.append(el('p', 'r2-topic-group', label))
    for (const topic of group) {
      const b = button(topic.name); topicButtons.set(topic.id, b); menu.append(b)
      b.addEventListener('click', () => { controller.open(topic.id); picker.open = false; summary.focus(); onTopicChange?.(topic) })
    }
  }
  const menuAction = (label, action, focus = true, cls = '') => {
    const b = button(label, cls); menu.append(b)
    b.addEventListener('click', () => { picker.open = false; controller.pause(); if (focus) summary.focus(); action() })
    return b
  }
  if (onNavigate) {
    for (const [label, route] of [['Trang chủ', '/home'], ['Tổng quan', '/'], ['Thư viện cấu trúc', '/structures'], ['Thư viện giải thuật', '/algorithms']]) {
      menuAction(label, () => onNavigate(route), false)
    }
  }
  if (onTheme) menuAction('Giao diện Sáng / Tối / Hệ thống', onTheme)
  const run = $('#r2-run-panel'), know = $('#r2-know-panel'), scene = $('.r2-scene'), slider = $('.r2-slider')
  const tabs = { run: $('#r2-run-tab'), know: $('#r2-know-tab') }
  const buttons = { reset: $('.r2-reset'), previous: $('.r2-prev'), toggle: $('.r2-play'), next: $('.r2-next') }
  const knowledge = Object.fromEntries(Array.from(root.querySelectorAll('[data-field]'), node => [node.dataset.field, node]))
  const customAction = onCustom && menuAction('Thao tác tùy chỉnh', () => onCustom(controller.getSnapshot().lesson.topic.id), false, 'r2-custom')
  const inspector = mountExecutionInspector($('[data-le-inspector]'))
  const knowledgeTools = [...know.querySelectorAll('[data-le-open]')]
  const recursion = mountRecursion($('[data-le-recursion]'))
  const updateKnowledge = mountKnowledge($('[data-le-knowledge]'))
  const ui = {
    title: $('.r2-title'), subtitle: $('.r2-subtitle'), breadcrumb: $('.r2-breadcrumb'),
    exampleNumber: $('.r2-example-number'), line: $('.r2-line-label'), code: $('.r2-code-lines'),
    message: $('.r2-narration'), stepCount: $('.r2-step-count'), tabs, run, know, scene, buttons, slider, knowledge, topicButtons, inspector, knowledgeTools, recursion, updateKnowledge,
  }
  ui.topicLabel = summary.querySelector('span')
  let liveSeek = () => false
  if (allowed.some(topic => !topic.pdfPages || topic.id === 'binary-search')) {
    const form = doc.getElementById('av2-sort-form').content.cloneNode(true)
    const inputForm = form.firstElementChild
    const input = form.querySelector('input')
    const inputLabel = form.querySelector('[data-input-label]')
    const feedback = form.querySelector('[role=status]')
    const sortPreset = inputForm.elements.sortPreset
    const sortSelection = inputForm.querySelector('[data-sort-selection]')
    const searchTarget = inputForm.elements.searchTarget
    const defaultSceneLabel = scene.getAttribute('aria-label')
    const presets = arrayPresets
    const advancedActive = () => !inputForm.hidden && !sortSelection.hidden && !run.hidden
    ui.sortSelection = mountSceneSelection(scene, sortSelection, advancedActive)
    const source = form.querySelector('a')
    $('[data-le-knowledge]').before(source)
    Object.assign(ui, { root, inputForm, input, customAction, source })
    run.prepend(form)
    const operation = inputForm.elements.operation
    const value = inputForm.elements.value
    const index = inputForm.elements.index
    const syncOperation = () => {
      value.closest('label').hidden = !/^(insert|search)/.test(operation.value)
      const byIndex = operation.value.endsWith('-at')
      index.closest('label').hidden = !byIndex
      scene.toggleAttribute('data-pick', byIndex)
    }
    const clearFeedback = () => clearInputFeedback(inputForm, feedback)
    const announce = writeFeedback.bind(null, feedback)
    ui.syncInput = lesson => {
      clearFeedback()
      const isList = !!lesson.list
      const { advancedSearch, advancedSort } = lesson
      const binary = lesson.editableReference
      const inspect = advancedSort || advancedSearch && !binary
      sortSelection.hidden = !inspect
      sortPreset.closest('label').hidden = !inspect
      sortPreset.querySelector('[value=reversed]').hidden = !!advancedSearch
      sortPreset.querySelector('[value=reversed]').disabled = !!advancedSearch
      searchTarget.closest('label').hidden = !advancedSearch
      ui.sortSelection.reset()
      if (inspect) {
        sortPreset.value = Object.entries(presets).find(([, values]) => values.join(',') === lesson.values.join(','))?.[0] ?? ''
        scene.setAttribute('aria-label', 'Dùng mũi tên trái/phải, Home hoặc End để chọn ô trong vùng mô phỏng.')
      } else scene.setAttribute('aria-label', defaultSceneLabel)
      if (advancedSearch) searchTarget.value = String(lesson.target)
      operation.closest('fieldset').hidden = !isList
      operation.options[1].hidden = isList && !lesson.list.doubly
      if (operation.value === 'backward' && !lesson.list?.doubly) operation.value = 'forward'
      const label = isList ? 'list' : binary ? 'binary' : advancedSearch ? 'search' : advancedSort ? 'sort' : 'array'
      inputLabel.textContent = inputLabel.dataset[label] +
        (lesson.topic.id === 'counting-sort' ? ` · Miền tối đa ${maxCountingRange} ô` : '')
      inputForm.querySelector('button[type=submit]').textContent = binary ? 'Nạp dữ liệu' : advancedSearch ? 'Nạp mảng và đích' : isList ? 'Nạp danh sách' : 'Nạp mảng'
      syncOperation()
    }
    operation.onchange = () => { clearFeedback(); syncOperation() }
    sortPreset.onchange = () => {
      const { lesson } = controller.getSnapshot()
      if (lesson.editableReference || !(lesson.advancedSort || lesson.advancedSearch) || !Object.hasOwn(presets, sortPreset.value) ||
          lesson.advancedSearch && sortPreset.value === 'reversed') return
      const values = presets[sortPreset.value]
      controller.open(lesson.topic.id, { input: lesson.advancedSearch ? { values, target: lesson.target } : values })
      announce('success', 'Đã nạp mảng mẫu.')
    }
    inputForm.oninput = () => {
      clearFeedback()
      if (controller.getSnapshot().lesson.advancedSearch) controller.pause()
    }
    scene.onclick = event => {
      const node = event.target.closest('[data-node-id]')
      if (!node || index.closest('label').hidden || !controller.getSnapshot().lesson.list) return
      index.value = node.dataset.index
      scene.querySelector('[data-selected]')?.removeAttribute('data-selected')
      node.setAttribute('data-selected', '')
      index.focus({ preventScroll: true })
    }
    inputForm.onsubmit = event => {
      event.preventDefault()
      clearFeedback()
      const { lesson, step } = controller.getSnapshot()
      const advanced = lesson.advancedSort || lesson.advancedSearch
      const binary = lesson.editableReference
      let field = input
      try {
        if (event.submitter?.value === 'operation') {
          const number = node => node.value.trim() ? Number(node.value) : NaN
          const argument = number(value)
          field = operation.value.endsWith('-at') && (value.closest('label').hidden || Number.isInteger(argument) && Math.abs(argument) <= 999) ? index : value
          controller.open(lesson.topic.id, { input: { list: step.list, values: lesson.values, operation: operation.value, value: argument, index: number(index) } })
          feedback.textContent = 'Đã tạo các bước. Chọn Phát hoặc tua để xem kết quả.'
        } else {
          if (advanced) controller.pause()
          const raw = input.value.trim()
          const values = (lesson.list || advanced) && raw === '' ? [] : raw.split(/\s*,\s*|\s+/)
          if (!values.every(value => /^[+-]?\d{1,3}$/.test(value)) || values.length > (lesson.list ? maxListItems : maxSortItems)) {
            const quantity = lesson.list ? `tối đa ${maxListItems}` : advanced ? `tối đa ${maxSortItems}` : `từ 1 đến ${maxSortItems}`
            throw new RangeError(`Nhập ${quantity} số nguyên (−999 đến 999), cách nhau bằng dấu phẩy hoặc khoảng trắng.`)
          }
          const numbers = values.map(Number)
          if (lesson.advancedSearch && !/^[+-]?\d{1,3}$/.test(searchTarget.value.trim())) {
            field = searchTarget
            throw new RangeError('Nhập đích là số nguyên từ −999 đến 999.')
          }
          controller.open(lesson.topic.id, { input: lesson.advancedSearch ? { values: numbers, target: Number(searchTarget.value) } : numbers, reference: !binary })
          if (!binary) announce(advanced && 'success', lesson.advancedSearch ? 'Đã nạp mảng và đích.' : lesson.list ? 'Đã nạp danh sách.' : 'Đã nạp mảng.')
        }
      } catch (error) {
        if (!(error instanceof RangeError)) throw error
        if (!field.closest('[hidden]')) {
          field.setAttribute('aria-invalid', 'true')
          field.focus()
        }
        announce(advanced && 'error', error.message)
      }
    }
    inputForm.elements.resetList.onclick = () => {
      const { lesson } = controller.getSnapshot()
      controller.open(lesson.topic.id, { input: lesson.custom ? lesson.values : null })
      feedback.textContent = 'Đã khôi phục danh sách ban đầu.'
    }
    inputForm.querySelector('button[type=button]').onclick = () => {
      const { lesson } = controller.getSnapshot()
      controller.open(lesson.topic.id, { input: null })
      if (!lesson.editableReference) announce((lesson.advancedSort || lesson.advancedSearch) && 'success', 'Đã nạp ví dụ mẫu.')
    }
    let previousForm = inputForm
    const forms = [['queue', mountQueueWorkspace], ['ordered', mountOrderedWorkspace],
      ['probe', mountProbeWorkspace], ['weighted', mountWeightedWorkspace]].map(([kind, mount]) => {
      const form = cloneTemplate(doc, `av2-${kind}-form`)
      previousForm.after(form)
      previousForm = form
      ui[kind + 'Workspace'] = mount(form, () => controller, scene, onTopicChange)
      return form
    })
    liveSeek = () => !inputForm.hidden || forms.some(form => !form.hidden) || controller.getSnapshot().lesson.study
  }
  const tabGroup = $('.r2-tabs')
  let activeTab
  const refreshGeometry = () => { fitStatusChips(scene); syncIndicator(tabGroup, 'aria-selected') }
  let interrupt = false
  const controller = createR2LessonController({ loadLesson, getDelay: getDelay ?? (() => BASE_DELAY / Number(speed.value)), scheduler, onChange(snapshot) { updateLessonView(ui, snapshot, { renderScene, interrupt })
    if (activeTab !== snapshot.tab) { clearFrameMotion(scene); activeTab = snapshot.tab; syncIndicator(tabGroup, 'aria-selected') } } })
  picker.addEventListener('keydown', event => { if (event.key === 'Escape' && picker.open) { picker.open = false; summary.focus(); event.stopPropagation() } })
  for (const [id, tab] of Object.entries(tabs)) tab.addEventListener('click', () => controller.selectTab(id))
  tabGroup.addEventListener('keydown', event => {
    if (event.target.getAttribute('role') !== 'tab' || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const next = event.key === 'Home' ? 'run' : event.key === 'End' ? 'know' : controller.getSnapshot().tab === 'run' ? 'know' : 'run'
    controller.selectTab(next); tabs[next].focus()
  })
  $('[data-le-inspect]').addEventListener('click', () => { controller.selectTab('run'); inspector.open() })
  $('.r2-example button').addEventListener('click', () => { controller.selectTab('run'); tabs.run.focus() })
  function command(name, value) {
    interrupt = name !== 'next'
    if (interrupt) clearFrameMotion(scene)
    try { controller.command(name, value) } finally { interrupt = false }
  }
  for (const [name, b] of Object.entries(buttons)) b.addEventListener('click', () => command(name))
  slider.oninput = () => {
    clearFrameMotion(scene)
    if (liveSeek()) return command('seek', slider.value)
    const index = previewTimeline(slider, controller.pause)
    const text = `Bước ${index + 1} / ${Number(slider.max) + 1}`
    ui.stepCount.textContent = text
    slider.setAttribute('aria-valuetext', text)
  }
  slider.addEventListener('change', () => command('seek', slider.value))
  const onVisibility = () => { if (doc.hidden) pause() }
  const pause = () => { clearFrameMotion(root); ui.weightedWorkspace?.cancelDrag(); controller.pause() }
  if (initialTopic !== null) controller.open(initialTopic)
  host.append(root)
  const tabResize = watchIndicators([tabGroup], 'aria-selected')
  refreshGeometry()
  const closeOutside = event => { if (picker.open && !picker.contains(event.target)) picker.open = false }
  doc.addEventListener('pointerdown', closeOutside)
  doc.fonts?.addEventListener?.('loadingdone', refreshGeometry)
  doc.addEventListener('visibilitychange', onVisibility)
  return Object.freeze({ controller, pause, updateKnowledge, openRecursion: recursion.open, refreshGeometry, unmount() { updateKnowledge(null); ui.weightedWorkspace?.cancelDrag(); controller.dispose(); tabResize?.disconnect(); doc.removeEventListener('pointerdown', closeOutside); doc.fonts?.removeEventListener?.('loadingdone', refreshGeometry); doc.removeEventListener('visibilitychange', onVisibility); root.remove() } })
}

// Resolve the existing navigation event, not the label of a visible card.
export function resolveLessonId(spec, graphOperation) {
  if (typeof spec !== 'string') return null
  const [kind, name] = spec.split(':')
  if (kind === 'weighted' && isWeightedTopic(name)) return name
  const id = kind === 'sorting' ? name + '-sort'
    : kind === 'searching' ? name + '-search'
      : kind === 'structure' ? (name === 'graph' && ['bfs', 'dfs'].includes(graphOperation) ? graphOperation : name) : null
  return supportedLessonIds.includes(id) || extensionTopics.some(topic => topic.id === id) ? id : null
}

// Keep custom-operation controllers mounted; expose only the active mode.
// Navigation remains the sole owner of hash/history and viewchange events.
export function connectR2Shell(document, { scheduler, deferMount = false } = {}) {
  const legacy = document.getElementById('main-content')
  const topbar = document.querySelector('.topbar')
  const toolbar = topbar.querySelector('.topbar-actions')
  const sidebarOpener = document.getElementById('sidebar-open')
  const motion = createRouteMotion(document)
  let initialRoute = true
  document.documentElement.classList.add('r2-enabled')
  const host = document.createElement('div')
  host.className = 'r2-host'
  host.hidden = true
  legacy.after(host)
  const browser = document.defaultView
  const dialog = document.querySelector('#global-search')
  const dialogParent = dialog.parentNode
  const returnButton = document.createElement('button')
  returnButton.type = 'button'
  returnButton.className = 'dashboard-chip r2-return-sample'
  returnButton.textContent = 'Ví dụ mẫu'
  returnButton.hidden = true
  legacy.prepend(returnButton)
  const skipLink = document.querySelector('.skip-link')
  const originalSkipHref = skipLink.getAttribute('href')
  const graphOperation = document.getElementById('graph-operation')
  const searchAlgorithm = document.getElementById('search-algorithm')
  const navigate = route => { if (browser.location.hash !== '#' + route) browser.location.hash = route }
  const pauseLegacy = () => {
    for (const id of ['pause-sort', 'search-pause', 'bst-pause', 'hash-table-pause', 'graph-pause']) document.getElementById(id)?.click()
  }
  let activeId = null
  let shell
  const getShell = () => shell ??= mountR2Shell(host, {
    scheduler,
    initialTopic: deferMount ? null : 'array',
    ids: [...supportedLessonIds, ...extensionTopics.map(topic => topic.id)],
    loadLesson(id, input) {
      if (input?.learningKind) {
        const topic = learningTopic(id), knowledge = readLessonKnowledge(document, id)
        if (input.learningKind === 'preset') return Object.freeze({
          ...loadLearningPreset(topic, knowledge, learningPresets[input.value]), studyName: input.label,
        })
        return Object.freeze({ ...buildRecursiveLesson(topic, knowledge), study: true, studyName: 'Trace đệ quy' })
      }
      const topic = extensionTopics.find(topic => topic.id === id)
      if (!topic) return createR2Lesson(id, input ?? null)
      const knowledge = readLessonKnowledge(document, id)
      if (isWeightedTopic(id)) return loadWeightedLesson(topic, knowledge, input)
      if (id === probeTopic) return loadProbeLesson(topic, knowledge, input)
      if (isOrderedTopic(id)) return loadOrderedLesson(topic, knowledge, input)
      if (isQueueTopic(id)) return loadQueueLesson(topic, knowledge, input)
      if (Object.hasOwn(advancedSearchLessons, id)) {
        const { code, sample } = advancedSearchLessons[id]
        const { values, target } = input ?? sample
        const steps = generateAdvancedSearchSteps(id, values, target)
        return Object.freeze({ topic, code, knowledge, steps, values: steps[0].values, target, advancedSearch: true, custom: input != null })
      }
      if (Object.hasOwn(divideSortLessons, id)) return Object.freeze(buildRecursiveLesson(topic, knowledge, input))
      const sort = advancedSortLessons[id]
      const advancedSort = Boolean(sort)
      const values = Object.freeze([...((input?.list ? input.values : input) ?? sort?.sample ?? [10, 20, 30])])
      const list = sort ? null : input?.list ?? createList(values, id === 'doubly-linked-list')
      const steps = sort ? sort.generate(values) : generateListSteps(list, input?.operation, input?.value, input?.index)
      return Object.freeze({ topic, code: sort?.code ?? listCode, values, list, advancedSort, custom: input != null, knowledge, steps })
    },
    onTopicChange: topic => navigate(topic.route),
    onNavigate: navigate,
    onCustom() { showCustom() },
  })
  if (!deferMount) getShell()
  const disconnectLearning = connectLearningTools(document, {
    scheduler,
    onOpen() { shell?.pause(); if (!legacy.hidden) pauseLegacy() },
    getLesson: () => shell?.controller.getSnapshot(),
    onStudy(kind, value, label) {
      const id = kind === 'preset' ? learningPresets[value][0] : value
      const { route } = learningTopic(id)
      const shell = getShell()
      shell.controller.open(id, { input: kind === 'default' ? null : { learningKind: kind, value, label }, reference: kind === 'default' })
      if (kind === 'recursion' || shell.controller.getSnapshot().lesson.recursion && kind === 'preset') shell.openRecursion()
      if (browser.location.hash === '#' + route) {
        activeId = id
        showLesson(id)
        host.querySelector('main').focus({ preventScroll: true })
      } else navigate(route)
    },
  })
  const switchHeader = showSample => {
    topbar.hidden = showSample
    if (showSample) {
      const sampleHeader = host.querySelector('.r2-topbar-inner')
      if (toolbar.parentNode === sampleHeader) return
      sampleHeader.prepend(sidebarOpener)
      sampleHeader.querySelector('.r2-topic-picker').before(toolbar)
    } else if (toolbar.parentNode !== topbar) {
      topbar.prepend(sidebarOpener)
      topbar.append(toolbar)
    }
  }
  const moveDialog = parent => {
    if (dialog.parentNode === parent) return
    if (dialog.open) dialog.close()
    parent.append(dialog)
  }
  function showLesson(id) {
    motion.cancel()
    const shell = getShell()
    const sampleMain = host.querySelector('main')
    const retainedFocus = !host.hidden && isWeightedTopic(id) && shell.controller.getSnapshot().lesson.topic.id === id
    pauseLegacy()
    shell.controller.open(id)
    if (shell.controller.getSnapshot().tab === 'know') shell.updateKnowledge(id)
    moveDialog(host)
    switchHeader(true)
    legacy.hidden = true; host.hidden = false
    shell.refreshGeometry()
    skipLink.setAttribute('href', '#' + sampleMain.id)
    returnButton.hidden = true
    if (!retainedFocus) {
      host.scrollIntoView()
      sampleMain.focus({ preventScroll: true })
    }
  }
  function showCustom() {
    motion.cancel()
    const wasSample = !host.hidden
    shell?.pause()
    moveDialog(dialogParent)
    switchHeader(false)
    shell?.updateKnowledge(null)
    host.hidden = true; legacy.hidden = false
    skipLink.setAttribute('href', originalSkipHref)
    returnButton.hidden = !activeId
    if (wasSample) legacy.focus({ preventScroll: true })
  }
  function onReturn() { if (activeId) showLesson(activeId) }
  function onSkip(event) {
    if (host.hidden) return
    event.preventDefault(); host.querySelector('main').focus()
  }
  function onViewChange(event) {
    clearFrameMotion(host)
    const id = resolveLessonId(event.detail.topic, graphOperation.value)
    // Reopening a topic in custom mode does not discard its current state.
    if (id && activeId === id && host.hidden) return
    activeId = id
    if (id) showLesson(id)
    else showCustom()
    if (!initialRoute) motion.activate(id ? host.querySelector('main') : legacy)
    initialRoute = false
  }
  // These two controls change route without emitting viewchange in BASE.
  function onGraphOperation() {
    if (host.hidden && ['graph', 'bfs', 'dfs'].includes(activeId)) {
      activeId = resolveLessonId('structure:graph', graphOperation.value)
    }
  }
  function onSearchAlgorithm() {
    if (host.hidden && ['linear-search', 'binary-search'].includes(activeId)) {
      activeId = resolveLessonId('searching:' + searchAlgorithm.value)
    }
  }
  function onDialogFocus() { if (!host.hidden && dialog.open) shell.pause() }
  function onDialogClose() {
    // The shared opener stays visible. Recover only focus lost to the hidden workspace.
    const active = document.activeElement
    if (!host.hidden && (active === document.body || legacy.contains(active))) {
      host.querySelector('.r2-topic-picker summary').focus({ preventScroll: true })
    }
  }
  returnButton.addEventListener('click', onReturn)
  skipLink.addEventListener('click', onSkip)
  document.addEventListener('algovision:viewchange', onViewChange)
  graphOperation.addEventListener('change', onGraphOperation)
  searchAlgorithm.addEventListener('change', onSearchAlgorithm)
  dialog.addEventListener('focusin', onDialogFocus)
  dialog.addEventListener('close', onDialogClose)
  // Translate only displayed pseudocode, never snapshots or generator line indices.
  const translate = () => {
    for (const line of legacy.querySelectorAll('.pseudocode-line')) {
      const english = englishPseudocodeLine(line.textContent)
      if (english !== line.textContent) line.textContent = english
    }
  }
  const observer = new browser.MutationObserver(translate)
  for (const code of legacy.querySelectorAll('[data-learning-pane="pseudocode"] code')) observer.observe(code, { childList: true, subtree: true })
  translate()
  return Object.freeze({ get controller() { return shell?.controller }, unmount() {
    disconnectLearning()
    motion.dispose()
    observer.disconnect()
    document.removeEventListener('algovision:viewchange', onViewChange)
    skipLink.removeEventListener('click', onSkip)
    graphOperation.removeEventListener('change', onGraphOperation)
    searchAlgorithm.removeEventListener('change', onSearchAlgorithm)
    dialog.removeEventListener('focusin', onDialogFocus)
    dialog.removeEventListener('close', onDialogClose)
    showCustom(); shell?.unmount(); host.remove(); returnButton.remove()
    document.documentElement.classList.remove('r2-enabled')
  } })
}
