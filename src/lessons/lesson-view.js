import { renderR2Scene } from './scene.js'

export function updateLessonView(ui, snapshot, { renderScene = renderR2Scene } = {}) {
  const { lesson, tab, step, stepIndex, stepCount, state, controls } = snapshot
  if (!lesson || !step) return
  const { topic, code, knowledge } = lesson
  const isRun = tab === 'run'
  for (const [id, button] of Object.entries(ui.tabs)) {
    button.setAttribute('aria-selected', String(tab === id))
    button.tabIndex = tab === id ? 0 : -1
  }
  ui.run.hidden = !isRun; ui.know.hidden = isRun
  if (ui.currentLesson !== lesson) {
    ui.currentLesson = lesson
    ui.title.textContent = topic.name
    ui.subtitle.textContent = topic.subtitle
    ui.breadcrumb.textContent = `Thư viện / ${topic.category === 'structures' ? 'Cấu trúc dữ liệu' : 'Giải thuật'}`
    ui.exampleNumber.textContent = `Ví dụ ${String((topic.pdfPages[0] + 1) / 2).padStart(2, '0')} / 17`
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
    renderScene(ui.scene, step)
    ui.currentStep = step
  }
  if (ui.message.textContent !== step.message) ui.message.textContent = step.message
  ui.stepCount.textContent = `Bước ${stepIndex + 1} / ${stepCount}`
  ui.slider.max = String(stepCount - 1); ui.slider.value = String(stepIndex)
  ui.slider.disabled = stepCount <= 1; ui.slider.setAttribute('aria-valuetext', ui.stepCount.textContent)
  ui.buttons.previous.disabled = !controls.previous
  ui.buttons.next.disabled = !controls.next || stepIndex >= stepCount - 1
  ui.buttons.toggle.textContent = state === 'running' ? 'Tạm dừng' : state === 'completed' ? 'Chạy lại' : 'Phát'
  ui.buttons.toggle.disabled = stepCount < 2
}
