// Mount one R2 shell on a dedicated host.
// Existing custom-operation controllers remain independent.
import { topics, topicById } from './catalog.js'
import { supportedLessonIds, englishPseudocodeLine } from './lesson-traces.js'
import { createR2LessonController } from './lesson-controller.js'
import { updateLessonView } from './lesson-view.js'
import { BASE_DELAY } from '../step-tools.js'
import { fitStatusChips } from './scene.js'

export function mountR2Shell(host, { initialTopic = 'array', ids = supportedLessonIds, loadLesson, renderScene, scheduler, getDelay, onTopicChange, onCustom, onNavigate, onTheme, onMotion, onSearch } = {}) {
  const doc = host.ownerDocument
  const allowed = topics.filter(topic => ids.includes(topic.id))
  if (!allowed.length || !allowed.some(topic => topic.id === initialTopic)) throw new RangeError('Chủ đề khởi tạo không có adapter.')
  const el = (tag, cls = '', text = '') => { const node = doc.createElement(tag); if (cls) node.className = cls; if (text) node.textContent = text; return node }
  const button = (label, cls = '') => { const node = el('button', cls, label); node.type = 'button'; return node }
  const root = el('div', 'r2-shell')
  const top = el('header', 'r2-topbar'), inner = el('div', 'r2-topbar-inner')
  const brand = el('div', 'r2-brand'); brand.append(el('span', 'r2-brand-mark', 'A'), el('span', '', 'AlgoVision Lab'))
  const breadcrumb = el('div', 'r2-breadcrumb')
  const picker = el('details', 'r2-topic-picker'), summary = el('summary', '', 'Chọn chủ đề ▾'), menu = el('div', 'r2-topic-menu')
  const topicButtons = new Map()
  for (const [category, label] of [['structures', 'Cấu trúc dữ liệu'], ['algorithms', 'Giải thuật']]) {
    const group = allowed.filter(topic => topic.category === category)
    if (!group.length) continue
    menu.append(el('p', 'r2-topic-group', label))
    for (const topic of group) { const b = button(topic.name); topicButtons.set(topic.id, b); menu.append(b) }
  }
  if (onNavigate) {
    for (const [label, route] of [['Tổng quan', '/'], ['Thư viện cấu trúc', '/structures'], ['Thư viện giải thuật', '/algorithms']]) {
      const b = button(label); menu.append(b)
      b.addEventListener('click', () => { picker.open = false; controller.pause(); onNavigate(route) })
    }
  }
  if (onTheme || onMotion || onSearch) {
    for (const [label, action] of [['Giao diện Sáng / Tối / Hệ thống', onTheme], ['Giảm chuyển động', onMotion], ['Tìm chủ đề', onSearch]]) {
      if (!action) continue
      const b = button(label); menu.append(b)
      b.addEventListener('click', () => { picker.open = false; controller.pause(); summary.focus(); action() })
    }
  }
  const speedLabel = el('label', 'r2-speed-label', 'Tốc độ phát')
  const speed = el('select', 'r2-speed')
  for (const value of [0.5, 1, 2, 4]) {
    const option = el('option', '', `${String(value).replace('.', ',')}×`)
    option.value = String(value); speed.append(option)
  }
  speed.value = '1'; speedLabel.append(speed); menu.append(speedLabel)
  picker.append(summary, menu); inner.append(brand, breadcrumb, picker); top.append(inner)
  const page = el('main', 'r2-page'); page.id = 'r2-main-content'; page.tabIndex = -1
  const title = el('h1', 'r2-title'), subtitle = el('p', 'r2-subtitle')
  const tabsBar = el('div', 'r2-tabs-bar'), tabList = el('div', 'r2-tabs'), exampleNumber = el('span', 'r2-example-number')
  tabList.setAttribute('role', 'tablist'); tabList.setAttribute('aria-label', 'Nội dung bài')
  const tabs = { run: button('Thực thi'), know: button('Kiến thức') }
  const run = el('section', 'r2-tab-panel'), know = el('section', 'r2-tab-panel')
  // IDs are unique to a single mounted shell.
  for (const [id, panel] of [['run', run], ['know', know]]) {
    panel.id = `r2-${id}-panel`; panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', `r2-${id}-tab`)
    tabs[id].id = `r2-${id}-tab`; tabs[id].setAttribute('role', 'tab'); tabs[id].setAttribute('aria-controls', panel.id)
    tabList.append(tabs[id])
  }
  tabsBar.append(tabList, exampleNumber)
  const execution = el('div', 'r2-execution-grid'), simulation = el('section', 'r2-panel r2-simulation'), pseudocode = el('section', 'r2-panel r2-code-panel')
  const panelHeading = (label, id) => { const wrap = el('div', 'r2-panel-heading'); const h = el('h2', '', label); h.id = id; wrap.append(h); return wrap }
  const simHeader = panelHeading('Mô phỏng', 'r2-simulation-heading'), codeHeader = panelHeading('Mã giả', 'r2-code-heading')
  simulation.setAttribute('aria-labelledby', 'r2-simulation-heading'); pseudocode.setAttribute('aria-labelledby', 'r2-code-heading')
  const scene = el('div', 'r2-scene'), line = el('span', 'r2-line-label'), code = el('ol', 'r2-code-lines')
  scene.tabIndex = 0; scene.setAttribute('role', 'region'); scene.setAttribute('aria-label', 'Vùng mô phỏng có thể cuộn')
  code.tabIndex = 0; code.setAttribute('aria-label', 'Mã giả theo từng dòng')
  codeHeader.append(line); simulation.append(simHeader, scene); pseudocode.append(codeHeader, code); execution.append(simulation, pseudocode)
  const message = el('p', 'r2-narration'); message.setAttribute('role', 'status'); message.setAttribute('aria-live', 'polite'); message.setAttribute('aria-atomic', 'true')
  const playback = el('div', 'r2-playback'), controls = el('div', 'r2-buttons')
  const buttons = { reset: button('Đặt lại', 'r2-reset'), previous: button('Bước trước', 'r2-prev'), toggle: button('Phát', 'r2-play'), next: button('Bước tiếp', 'r2-next') }
  controls.append(...Object.values(buttons)); const stepCount = el('span', 'r2-step-count')
  const slider = el('input', 'r2-slider'); slider.type = 'range'; slider.min = '0'; slider.step = '1'; slider.setAttribute('aria-label', 'Tua đến bước')
  playback.append(controls, stepCount, slider); run.append(execution, message, playback)
  const grid = el('div', 'r2-knowledge-grid'), left = el('div', 'r2-knowledge-left')
  const definition = el('section', 'r2-panel r2-definition'), idea = el('div', 'r2-idea'), example = el('section', 'r2-panel r2-example'), complexity = el('section', 'r2-panel r2-complexity')
  const knowledge = Object.fromEntries(['definition', 'idea', 'example', 'condition'].map(k => [k, el('p')]))
  knowledge.time = el('dd'); knowledge.space = el('dd')
  definition.append(el('h2', '', 'Kiến thức'), knowledge.definition); idea.append(el('h3', '', 'Ý tưởng thực hiện'), knowledge.idea); definition.append(idea)
  const back = button('Quay lại bước đang xem'); example.append(el('h2', '', 'Ví dụ trong mô phỏng'), knowledge.example, back)
  const metrics = el('dl'); for (const [key, label] of [['time', 'Thời gian'], ['space', 'Bộ nhớ phụ']]) { const row = el('div'); row.append(el('dt', '', label), knowledge[key]); metrics.append(row) }
  complexity.append(el('h2', '', 'Độ phức tạp'), metrics, el('h3', '', 'Điều kiện áp dụng'), knowledge.condition)
  left.append(definition, example); grid.append(left, complexity); know.append(grid, el('p', 'r2-footnote', 'Chi phí thuật toán được tách khỏi chi phí lưu các bước mô phỏng.'))
  page.append(title, subtitle, tabsBar, run, know); root.append(top, page)
  let currentTopic = null
  if (onCustom) { const custom = button('Thao tác tùy chỉnh', 'r2-custom'); menu.append(custom); custom.addEventListener('click', () => { controller.pause(); picker.open = false; onCustom(currentTopic) }) }
  const ui = { title, subtitle, breadcrumb, exampleNumber, tabs, run, know, scene, code, line, message, buttons, stepCount, slider, knowledge, topicButtons }
  const refreshGeometry = () => fitStatusChips(scene)
  const controller = createR2LessonController({ loadLesson, getDelay: getDelay ?? (() => BASE_DELAY / Number(speed.value)), scheduler, onChange(snapshot) { currentTopic = snapshot.lesson.topic.id; updateLessonView(ui, snapshot, { renderScene }); refreshGeometry(); slider.style.setProperty('--r2-progress', `${snapshot.stepIndex / Math.max(1, snapshot.stepCount - 1) * 100}%`) } })
  for (const [id, b] of topicButtons) b.addEventListener('click', () => { controller.open(id); picker.open = false; summary.focus(); onTopicChange?.(topicById(id)) })
  picker.addEventListener('keydown', event => { if (event.key === 'Escape' && picker.open) { picker.open = false; summary.focus(); event.stopPropagation() } })
  for (const [id, tab] of Object.entries(tabs)) tab.addEventListener('click', () => controller.selectTab(id))
  tabList.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const next = event.key === 'Home' ? 'run' : event.key === 'End' ? 'know' : controller.getSnapshot().tab === 'run' ? 'know' : 'run'
    controller.selectTab(next); tabs[next].focus()
  })
  back.addEventListener('click', () => { controller.selectTab('run'); tabs.run.focus() })
  for (const [name, b] of Object.entries(buttons)) b.addEventListener('click', () => controller.command(name))
  slider.addEventListener('change', () => controller.command('seek', slider.value))
  const onVisibility = () => { if (doc.hidden) controller.pause() }
  controller.open(initialTopic)
  host.append(root)
  refreshGeometry()
  doc.fonts?.addEventListener?.('loadingdone', refreshGeometry)
  doc.addEventListener('visibilitychange', onVisibility)
  return Object.freeze({ controller, refreshGeometry, unmount() { controller.dispose(); doc.fonts?.removeEventListener?.('loadingdone', refreshGeometry); doc.removeEventListener('visibilitychange', onVisibility); root.remove() } })
}

// Resolve the existing navigation event, not the label of a visible card.
export function resolveLessonId(spec, graphOperation) {
  if (typeof spec !== 'string') return null
  const [kind, name] = spec.split(':')
  const id = kind === 'sorting' ? name + '-sort'
    : kind === 'searching' ? name + '-search'
      : kind === 'structure' ? (name === 'graph' && ['bfs', 'dfs'].includes(graphOperation) ? graphOperation : name) : null
  return supportedLessonIds.includes(id) ? id : null
}

// Keep custom-operation controllers mounted; expose only the active mode.
// Navigation remains the sole owner of hash/history and viewchange events.
export function connectR2Shell(document, { scheduler } = {}) {
  const legacy = document.querySelector('.app-layout')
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
  document.querySelector('.topbar').append(returnButton)
  const skipLink = document.querySelector('.skip-link')
  const originalSkipHref = skipLink.getAttribute('href')
  const graphOperation = document.getElementById('graph-operation')
  const searchAlgorithm = document.getElementById('search-algorithm')
  const navigate = route => { if (browser.location.hash !== '#' + route) browser.location.hash = route }
  const pauseLegacy = () => {
    for (const id of ['pause-sort', 'search-pause', 'bst-pause', 'hash-table-pause', 'graph-pause']) document.getElementById(id)?.click()
  }
  let activeId = null
  const shell = mountR2Shell(host, {
    scheduler,
    onTopicChange: topic => navigate(topic.route),
    onNavigate: navigate,
    onCustom() { showCustom() },
    onTheme: () => document.getElementById('theme-toggle').click(),
    onMotion: () => document.getElementById('motion-toggle').click(),
    onSearch: () => document.getElementById('global-search-open').click(),
  })
  const sampleMain = host.querySelector('main')
  const samplePicker = host.querySelector('.r2-topic-picker summary')
  const customMain = document.getElementById('main-content')
  const moveDialog = parent => {
    if (dialog.parentNode === parent) return
    if (dialog.open) dialog.close()
    parent.append(dialog)
  }
  function showLesson(id) {
    pauseLegacy()
    shell.controller.open(id)
    moveDialog(host)
    legacy.hidden = true; host.hidden = false
    shell.refreshGeometry()
    skipLink.setAttribute('href', '#' + sampleMain.id)
    returnButton.hidden = true
    sampleMain.focus({ preventScroll: true })
  }
  function showCustom() {
    const wasSample = !host.hidden
    shell.controller.pause()
    moveDialog(dialogParent)
    host.hidden = true; legacy.hidden = false
    skipLink.setAttribute('href', originalSkipHref)
    returnButton.hidden = !activeId
    if (wasSample) customMain.focus({ preventScroll: true })
  }
  function onReturn() { if (activeId) showLesson(activeId) }
  function onSkip(event) {
    if (host.hidden) return
    event.preventDefault(); sampleMain.focus()
  }
  function onViewChange(event) {
    const id = resolveLessonId(event.detail.topic, graphOperation.value)
    if (!id) { activeId = null; showCustom(); return }
    // Reopening a topic in custom mode does not discard its current state.
    if (activeId === id && host.hidden) return
    activeId = id; showLesson(id)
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
  function onDialogFocus() { if (!host.hidden && dialog.open) shell.controller.pause() }
  function onDialogClose() {
    // The native dialog may try to return focus to the hidden custom opener.
    const active = document.activeElement
    if (!host.hidden && (active === document.body || legacy.contains(active))) {
      samplePicker.focus({ preventScroll: true })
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
  return Object.freeze({ controller: shell.controller, unmount() {
    observer.disconnect()
    document.removeEventListener('algovision:viewchange', onViewChange)
    skipLink.removeEventListener('click', onSkip)
    graphOperation.removeEventListener('change', onGraphOperation)
    searchAlgorithm.removeEventListener('change', onSearchAlgorithm)
    dialog.removeEventListener('focusin', onDialogFocus)
    dialog.removeEventListener('close', onDialogClose)
    showCustom(); shell.unmount(); host.remove(); returnButton.remove()
    document.documentElement.classList.remove('r2-enabled')
  } })
}
