import { clearInputFeedback, writeFeedback, splitInput } from '../dom-helpers.js'
import { generateProbeSteps, maxProbeSeed, probeCode } from '../algorithms/hashExpansion.js'
import { mountSceneSelection } from './scene-selection.js'

export const probeTopic = 'hash-table-expansion'
const presets = {
  quadratic: { seed: '0, 5, 10', capacity: 5 },
  double: { seed: '-7, -2, 3, 8', capacity: 5 },
  rehashing: { seed: '0, 5, 10, 15', capacity: 5 },
}
const growthLabels = {
  quadratic: 'Quadratic Probing', double: 'Double Hashing', rehashing: 'Rehashing tự động',
}
const errors = new Set(['missing', 'duplicate', 'full', 'probe-exhausted', 'capacity-limit', 'build-skipped'])

export function loadProbeLesson(topic, knowledge, input) {
  const strategy = input?.strategy ?? 'quadratic'
  if (!Object.hasOwn(presets, strategy)) throw new RangeError('Chiến lược dò không hợp lệ.')
  const preset = presets[strategy]
  const seed = input?.seed ?? preset.seed
  const capacity = input?.capacity ?? preset.capacity
  const tokens = splitInput(seed)
  if (tokens.length > maxProbeSeed || tokens.some(token => !/^[+-]?\d{1,3}$/.test(token))) {
    throw new RangeError('Nhập tối đa 16 khóa nguyên (−999 đến 999), cách nhau bằng dấu phẩy hoặc khoảng trắng.')
  }
  const steps = generateProbeSteps({ ...input, strategy, capacity, seed: tokens.map(Number) })
  return Object.freeze({
    topic, knowledge, code: probeCode, probe: true, steps, strategy, seed, capacity,
    custom: input?.custom ?? input != null,
  })
}

export function mountProbeWorkspace(form, controller, scene) {
  const { probeSeed, probeStrategy, probeCapacity, probeOperation, probeKey, probePreset, probeReset } = form.elements
  const feedback = form.querySelector('[role=status]')
  const inspect = mountSceneSelection(scene, form.querySelector('[data-probe-selection]'), () => !form.hidden)
  const keyLabel = probeKey.closest('label')
  const rehashOption = [...probeOperation.options].find(option => option.value === 'rehash')
  const updateOperation = () => { keyLabel.hidden = probeOperation.value === 'rehash' }
  const announce = writeFeedback.bind(null, feedback)
  const clearFeedback = () => clearInputFeedback(form, feedback)
  function execute(input, onError, message) {
    clearFeedback()
    try {
      controller().open(probeTopic, { input })
      const final = controller().getSnapshot().lesson.steps.at(-1)
      announce(errors.has(final.result) ? 'error' : 'success', errors.has(final.result) ? final.message : message)
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      const { lesson } = controller().getSnapshot()
      probeStrategy.value = lesson.strategy
      probeCapacity.value = String(lesson.capacity)
      onError?.setAttribute('aria-invalid', 'true')
      onError?.focus()
      announce('error', error.message)
    }
  }
  const load = () => ({ seed: probeSeed.value, strategy: probeStrategy.value, capacity: Number(probeCapacity.value) })
  form.oninput = clearFeedback
  probeOperation.onchange = () => { clearFeedback(); updateOperation() }
  probeStrategy.onchange = () => execute(load(), probeSeed, `Đã chọn ${growthLabels[probeStrategy.value]}; phát để nạp lại dữ liệu.`)
  probeCapacity.onchange = () => execute(load(), probeSeed, 'Đã đổi sức chứa ban đầu; phát để nạp lại dữ liệu.')
  probePreset.onclick = () => execute({ strategy: probeStrategy.value, custom: false }, null, 'Đã nạp ví dụ mẫu.')
  probeReset.onclick = () => {
    const { lesson } = controller().getSnapshot()
    execute({ seed: lesson.seed, strategy: lesson.strategy, capacity: lesson.capacity, custom: lesson.custom }, null,
      'Đã khôi phục bảng từ đầu vào ban đầu.')
  }
  form.onsubmit = event => {
    event.preventDefault()
    const { lesson, step } = controller().getSnapshot()
    if (event.submitter?.value !== 'probe-run') {
      execute(load(), probeSeed, 'Đã tạo mô phỏng nạp bảng.')
      return
    }
    if (!step.settled) {
      announce('error', 'Hãy hoàn tất hoặc tua tới một bước ổn định trước khi thực hiện thao tác mới.')
      return
    }
    const key = probeKey.value.trim() ? Number(probeKey.value) : NaN
    execute({ seed: lesson.seed, capacity: lesson.capacity, strategy: lesson.strategy, custom: lesson.custom,
      table: step.expansion, operation: probeOperation.value, key },
    keyLabel.hidden ? null : probeKey, 'Đã tạo các bước. Chọn Phát hoặc tua để xem kết quả.')
  }
  return Object.freeze({
    sync(lesson) {
      form.hidden = !lesson.probe
      inspect.reset()
      if (!lesson.probe) return
      scene.setAttribute('aria-label', 'Bảng băm; dùng phím mũi tên, Home hoặc End để chọn ô bảng.')
      probeSeed.value = lesson.seed
      probeStrategy.value = lesson.strategy
      probeCapacity.value = String(lesson.capacity)
      rehashOption.hidden = lesson.strategy !== 'rehashing'
      rehashOption.disabled = rehashOption.hidden
      if (rehashOption.hidden && probeOperation.value === 'rehash') probeOperation.value = 'insert'
      updateOperation()
      clearFeedback()
    },
    render: inspect.render,
  })
}
