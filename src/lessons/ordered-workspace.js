import { clearInputFeedback, fillSelect, writeFeedback, splitInput } from '../dom-helpers.js'
import { mountSceneSelection } from './scene-selection.js'
import { generateAvlSteps, avlCode } from '../algorithms/avlLessons.js'
import { generateHeapSteps, heapCode, validateTreeValues } from '../algorithms/heapLessons.js'
import { buildTrie, generateTrieSteps, trieCode, trieSuggestions } from '../algorithms/trieLessons.js'
import { buildRedBlack, generateRedBlackSteps, redBlackCode } from '../algorithms/redBlackLessons.js'

export const isOrderedTopic = id => Object.hasOwn(presets, id)
const presets = {
  'binary-heap': '8, 21, 13, 42, 33, 17',
  'heap-sort': '14, -3, 8, 14, 0, 5',
  'avl-tree': '30, 10, 20, 50, 40, 60',
  trie: 'an, ant, ante, ask, as, bat',
  'red-black-tree': '30, 10, 20, 50, 40, 60',
}
const bstOperations = [['insert', 'Insert'], ['delete', 'Delete'], ['search', 'Search'], ['traverse', 'Traversal (Inorder)']]
const operations = {
  'binary-heap': [['build', 'Build Heap'], ['insert', 'Insert'], ['extract', 'Extract Root'], ['peek', 'Peek']],
  'avl-tree': bstOperations,
  'red-black-tree': bstOperations,
  trie: [['insert', 'Insert'], ['search', 'Search'], ['starts-with', 'Starts With'], ['delete', 'Delete'], ['autocomplete', 'Autocomplete']],
}
const parse = seed => {
  const tokens = splitInput(seed)
  if (tokens.some(token => !/^[+-]?\d{1,3}$/.test(token))) {
    throw new RangeError('Dùng số nguyên, cách nhau bằng dấu phẩy hoặc khoảng trắng.')
  }
  const values = tokens.map(Number)
  validateTreeValues(values)
  return values
}

export function loadOrderedLesson(topic, knowledge, input) {
  const seed = input?.seed ?? presets[topic.id]
  const sort = topic.id === 'heap-sort', avl = topic.id === 'avl-tree'
  const trie = topic.id === 'trie', redBlack = topic.id === 'red-black-tree'
  const mode = input?.mode ?? 'min'
  const operation = sort ? 'sort' : input?.operation ?? 'build'
  const values = trie ? splitInput(seed) : parse(seed)
  let steps, code
  if (trie) {
    steps = generateTrieSteps(input?.tree ?? buildTrie(values), operation, input?.value)
    code = trieCode
  } else if (redBlack) {
    steps = generateRedBlackSteps(input?.tree ?? buildRedBlack(values), operation, input?.value)
    code = redBlackCode
  } else if (avl) {
    steps = generateAvlSteps(values, { ...input, operation })
    code = avlCode
  } else {
    steps = generateHeapSteps(input?.values ?? values, { ...input, mode, operation })
    code = heapCode
  }
  return Object.freeze({
    topic, code, knowledge, steps, ordered: true, sort, avl, trie, redBlack, seed, mode,
    custom: input?.custom ?? input != null,
  })
}

export function mountOrderedWorkspace(form, controller, scene) {
  const { orderedSeed: seed, orderedMode: mode, orderedOperation: operation,
    orderedValue: value, orderedPreset: sample, orderedReset: reset } = form.elements
  const feedback = form.querySelector('[role=status]')
  const selection = form.querySelector('[data-ordered-selection]')
  const hints = form.querySelector('[data-ordered-hints]')
  const seedLabel = form.querySelector('label[for=av2-ordered-seed]')
  const numberCaption = seedLabel.textContent
  const modeLabel = mode.closest('label')
  const operationLabel = operation.closest('label')
  const valueLabel = value.closest('label')
  const run = form.querySelector('[value=ordered-run]')
  let lessonId
  const inspect = mountSceneSelection(scene, selection, () => !form.hidden)
  const clearFeedback = () => clearInputFeedback(form, feedback)
  const announce = writeFeedback.bind(null, feedback)
  function execute(input, field, success) {
    const { lesson } = controller().getSnapshot()
    clearFeedback()
    try {
      controller().open(lesson.topic.id, { input })
      announce('success', success)
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      if (field) {
        field.setAttribute('aria-invalid', 'true')
        field.focus()
      }
      announce('error', error.message)
    }
  }
  const updateOperation = () => {
    valueLabel.hidden = !['insert', 'delete', 'search', 'starts-with', 'autocomplete'].includes(operation.value)
  }
  const showHints = suggestions => {
    const message = suggestions.length ? `Gợi ý: ${suggestions.join(', ')}` : ''
    if (hints.textContent !== message) hints.textContent = message
  }
  function updateHints() {
    if (lessonId !== 'trie') return
    const { step } = controller().getSnapshot()
    let suggestions = []
    try {
      suggestions = trieSuggestions(step.committed, value.value)
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
    }
    showHints(suggestions)
  }
  value.oninput = updateHints
  value.onkeydown = event => {
    if (!['trie', 'red-black-tree'].includes(lessonId) || event.key !== 'Enter' || event.isComposing) return
    event.preventDefault()
    form.requestSubmit(run)
  }
  form.oninput = clearFeedback
  operation.onchange = () => {
    clearFeedback()
    updateOperation()
    updateHints()
  }
  mode.onchange = () => {
    const { lesson, step } = controller().getSnapshot()
    execute({ seed: lesson.seed, mode: mode.value, values: step.values, custom: lesson.custom }, mode,
      `Đã chọn ${mode.value === 'min' ? 'Min Heap' : 'Max Heap'}. Phát để theo dõi vun đống.`)
  }
  form.onsubmit = event => {
    event.preventDefault()
    const { lesson, step } = controller().getSnapshot()
    if (event.submitter?.value === 'ordered-run') {
      if (!lesson.trie && !lesson.redBlack && !step.settled && operation.value !== 'build') {
        announce('error', 'Hãy hoàn tất hoặc tua tới một bước ổn định trước khi thực hiện thao tác mới.')
        return
      }
      execute({ seed: lesson.seed, mode: lesson.mode, custom: lesson.custom, operation: operation.value,
        values: step.values, tree: step.committed ?? step.avl,
        value: lesson.trie ? value.value : value.value.trim() ? Number(value.value) : NaN },
      valueLabel.hidden ? null : value, 'Đã tạo các bước. Chọn Phát hoặc tua để xem kết quả.')
    } else execute({ seed: seed.value, mode: mode.value }, seed, 'Đã nạp đầu vào. Chọn Phát để theo dõi.')
  }
  sample.onclick = () => execute(null, seed, 'Đã nạp ví dụ mẫu.')
  reset.onclick = () => {
    const { lesson } = controller().getSnapshot()
    if (lesson.trie || lesson.redBlack) value.value = ''
    execute({ seed: lesson.seed, mode: lesson.mode, custom: lesson.custom }, seed, 'Đã khôi phục dữ liệu ban đầu.')
  }

  return Object.freeze({
    sync(lesson) {
      form.hidden = !lesson.ordered
      inspect.reset()
      if (!lesson.ordered) return
      scene.setAttribute('aria-label', 'Vùng mô phỏng; dùng phím mũi tên, Home hoặc End để chọn nút hay ô.')
      seed.value = lesson.seed
      mode.value = lesson.mode
      modeLabel.hidden = lesson.topic.id !== 'binary-heap'
      operationLabel.hidden = lesson.sort
      run.hidden = lesson.sort
      if (lessonId !== lesson.topic.id) {
        lessonId = lesson.topic.id
        seedLabel.textContent = lesson.trie ? 'Dữ liệu ban đầu (tối đa 10 từ, mỗi từ 1–8 chữ cái A–Z)' : numberCaption
        valueLabel.firstChild.textContent = lesson.trie ? 'Từ hoặc tiền tố ' : 'Giá trị '
        value.type = lesson.trie ? 'text' : 'number'
        value.inputMode = lesson.trie ? 'text' : 'numeric'
        value.value = ''
        hints.hidden = !lesson.trie
        showHints([])
        fillSelect(operation, operations[lessonId] ?? [])
      }
      updateOperation()
      clearFeedback()
    },
    render(step) {
      inspect.render()
      if (step?.trie) showHints(step.suggestions)
    },
  })
}
