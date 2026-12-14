import { renderR2Scene } from './scene.js'

export function updateLessonView(ui, snapshot, { renderScene = renderR2Scene, interrupt } = {}) {
  const { lesson, tab, step, stepIndex, stepCount, state, controls } = snapshot
  if (!lesson || !step) return
  const { topic, code, knowledge } = lesson
  const isRun = tab === 'run'
  for (const [id, button] of Object.entries(ui.tabs)) {
    button.setAttribute('aria-selected', String(tab === id))
    button.tabIndex = tab === id ? 0 : -1
  }
  ui.run.hidden = !isRun; ui.know.hidden = isRun
  ui.updateKnowledge?.(isRun ? null : topic.id)
  if (!isRun) ui.weightedWorkspace?.cancelDrag()
  const advance = isRun && !interrupt && ui.currentLesson === lesson && stepIndex === ui.stepIndex + 1
  ui.stepIndex = stepIndex
  if (ui.currentLesson !== lesson) {
    ui.currentLesson = lesson
    ui.title.textContent = topic.name
    for (const button of ui.knowledgeTools ?? []) button.dataset.leTopic = topic.id
    ui.subtitle.textContent = topic.subtitle
    ui.breadcrumb.textContent = `Thư viện / ${topic.category === 'structures' ? 'Cấu trúc dữ liệu' : 'Giải thuật'}`
    ui.exampleNumber.textContent = lesson.studyName ?? (topic.pdfPages
      ? `Ví dụ ${String((topic.pdfPages[0] + 1) / 2).padStart(2, '0')} / 17`
      : lesson.custom ? 'Dữ liệu tùy chỉnh' : 'Ví dụ mẫu')
    if (ui.inputForm) {
      ui.inputForm.hidden = !!lesson.study || !!topic.pdfPages || !!lesson.queue || !!lesson.ordered || !!lesson.probe || !!lesson.weighted
      if (ui.customAction) ui.customAction.hidden = !topic.pdfPages
      ui.root.classList.toggle('av2', !!lesson.study || !topic.pdfPages)
      ui.input.value = lesson.values?.join(', ') ?? ''
      ui.syncInput(lesson)
      ui.source.hidden = !!lesson.study || !!topic.pdfPages || !!lesson.list || !!lesson.queue || !!lesson.ordered || !!lesson.probe || !!lesson.weighted || !!lesson.advancedSort || !!lesson.advancedSearch
      ui.root.classList.toggle('av2-list', !!lesson.list)
      ui.root.classList.toggle('av2-queue', !!lesson.queue)
      ui.queueWorkspace.sync(lesson)
      ui.orderedWorkspace.sync(lesson)
      ui.probeWorkspace.sync(lesson)
      ui.weightedWorkspace.sync(lesson)
    }
    for (const [id, button] of ui.topicButtons) {
      if (id === topic.id) button.setAttribute('aria-current', 'page')
      else button.removeAttribute('aria-current')
    }
    const doc = ui.code.ownerDocument
    ui.code.replaceChildren(...code.map((line, i) => {
      const row = doc.createElement('li'); row.className = 'r2-code-line'; row.dataset.line = String(i + 1)
      const number = doc.createElement('span'); number.className = 'r2-code-number'; number.textContent = String(i + 1).padStart(2, '0'); number.setAttribute('aria-hidden', 'true')
      const value = doc.createElement('span'); value.className = 'r2-code-text'; value.textContent = line
      row.append(number, value); return row
    }))
    for (const key of Object.keys(ui.knowledge)) ui.knowledge[key].textContent = knowledge[key]
  }
  for (const row of ui.code.children) {
    const active = Number(row.dataset.line) === step.pseudocodeLine
    row.classList.toggle('is-active', active)
    if (active) row.setAttribute('aria-current', 'step'); else row.removeAttribute('aria-current')
  }
  ui.line.textContent = step.pseudocodeLine === null ? 'Chưa có dòng thực thi' : `Dòng ${step.pseudocodeLine}`
  if (ui.currentStep !== step) {
    if (lesson.weighted) ui.weightedWorkspace.render(step, advance)
    else renderScene(ui.scene, step, undefined, advance)
    ui.queueWorkspace?.render(step)
    ui.orderedWorkspace?.render(step)
    ui.sortSelection?.render()
    ui.probeWorkspace?.render()
    ui.currentStep = step
  }
  if (ui.message.textContent !== step.message) ui.message.textContent = step.message
  ui.inspector?.update(lesson, stepIndex)
  ui.recursion?.update(lesson, stepIndex)
  ui.stepCount.textContent = `Bước ${stepIndex + 1} / ${stepCount}`
  ui.slider.max = String(stepCount - 1); ui.slider.value = String(stepIndex)
  ui.slider.disabled = stepCount <= 1; ui.slider.setAttribute('aria-valuetext', ui.stepCount.textContent)
  ui.buttons.previous.disabled = !controls.previous
  ui.buttons.next.disabled = !controls.next || stepIndex >= stepCount - 1
  ui.buttons.toggle.dataset.playing = String(controls.pause)
  ui.buttons.toggle.textContent = state === 'running' ? 'Tạm dừng' : state === 'completed' ? 'Chạy lại' : 'Phát'
  ui.buttons.toggle.disabled = stepCount < 2
}
