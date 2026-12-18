// Thanh bước dùng chung cho các visualizer có controller: nhãn "Bước x/y", thanh trượt bước và nhóm tốc độ.
// Markup nằm trong template (khối [data-step-tools]); module chỉ gọi sync(snapshot) trong hàm vẽ và dùng getDelay.

export const BASE_DELAY = 650

const stepText = (index, count) => `Bước ${count === 0 ? 0 : index + 1}/${count}`

export function getRunLabel(runMode, startLabel = 'Chạy minh họa') {
  if (runMode === 'resume') return 'Tiếp tục'
  if (runMode === 'restart') return 'Chạy lại'
  return startLabel
}

export function syncPlaybackLabel(button, state) {
  button.lastChild.data = state === 'running' ? 'Tạm dừng' : state === 'completed' ? 'Chạy lại' : 'Phát'
}

// Một điểm focus cho phát và tạm dừng. Hai command cũ giữ handler, trạng thái
// disabled và nhãn theo controller. Nút chung chuyển tiếp vào command hiện hành.
export function createPlaybackToggle(runButton, pauseButton, nextButton) {
  const toggle = runButton.ownerDocument.createElement('button')
  toggle.type = 'button'
  toggle.className = 'primary-button playback-toggle'
  toggle.dataset.playbackToggle = ''
  nextButton.before(toggle)
  runButton.hidden = true
  pauseButton.hidden = true

  toggle.addEventListener('click', () => {
    const command = pauseButton.disabled ? runButton : pauseButton
    command.click()
  })

  return () => {
    const playing = !pauseButton.disabled
    toggle.textContent = playing ? 'Tạm dừng' : runButton.textContent
    toggle.disabled = !playing && runButton.disabled
    toggle.dataset.playing = String(playing)
  }
}

export function bindPlaybackControls(nextButton, previousButton, runButton, pauseButton, simulation, lockedInputs) {
  nextButton.addEventListener('click', simulation.next)
  previousButton.addEventListener('click', simulation.previous)
  runButton.addEventListener('click', simulation.run)
  pauseButton.addEventListener('click', simulation.pause)

  const syncToggle = createPlaybackToggle(runButton, pauseButton, nextButton)

  return function renderPlaybackControls(stepCount, controls) {
    const hasSteps = stepCount > 0

    runButton.textContent = getRunLabel(controls.runMode)
    runButton.disabled = !hasSteps || !controls.run
    pauseButton.disabled = !controls.pause
    nextButton.disabled = !hasSteps || !controls.next
    previousButton.disabled = !controls.previous
    syncToggle()
    for (const input of lockedInputs) if (input) input.disabled = controls.pause
  }
}

// Rời màn hình mô phỏng thì tạm dừng và giữ nguyên bước hiện tại.
export function bindPauseOnViewChange(document, element, simulation, cancelInteraction) {
  document.addEventListener('algovision:viewchange', () => {
    cancelInteraction?.()
    if (element.closest('[hidden]')) simulation.pause()
  })
}

export function previewTimeline(slider, pause) {
  const { value } = slider
  pause?.()
  slider.value = value
  return Number(value)
}

export function createStepTools(root, { seek, pause }) {
  const slider = root.querySelector('[data-step-slider]')
  const label = root.querySelector('[data-step-label]')
  const radios = [...root.querySelectorAll('input[type="radio"]')]

  function show(index, count) {
    const text = stepText(index, count)

    label.textContent = text
    slider.setAttribute('aria-valuetext', text)
  }

  // Stop ticking before previewing so a timer cannot overwrite the user's thumb.
  // Commit and announce the new snapshot only when the native input changes.
  slider.addEventListener('input', () => show(previewTimeline(slider, pause), Number(slider.max) + 1))
  slider.addEventListener('change', () => seek(Number(slider.value)))

  return {
    sync({ stepIndex, stepCount }) {
      slider.max = String(Math.max(stepCount - 1, 0))
      slider.value = String(stepIndex)
      slider.disabled = stepCount === 0
      show(stepIndex, stepCount)
    },

    getDelay() {
      const factor = Number(radios.find((radio) => radio.checked)?.value) || 1

      return BASE_DELAY / factor
    },
  }
}
