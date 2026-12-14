import { refreshFeedback } from '../motion.js'
import { createR2Lesson, freezeLessonValue } from '../lessons/lesson-traces.js'
import { renderR2Scene } from '../lessons/scene.js'
import { executionBranch, describeBranch, formatExecutionValue } from './inspector.js'

const verdict = value => value ? 'Đúng' : 'Sai'
const topicByGroup = { sorting: 'bubble-sort', searching: 'binary-search', structure: 'dynamic-array', graph: 'bfs' }
const scalarOptions = number => [number - 1, number + 1, number + 2]

export function practiceQuestions(lesson, index) {
  const { steps, code, topic } = lesson
  const step = steps[index], next = steps[index + 1], final = steps.at(-1), questions = []
  const add = (prompt, answer, alternatives, hint, explanation) => {
    const expected = formatExecutionValue(answer)
    const options = [...new Set(alternatives.map(formatExecutionValue))].filter(item => item !== expected).slice(0,3)
    if (!options.length) return
    options.splice((index + questions.length + 1) % (options.length + 1), 0, expected)
    questions.push({ prompt, answer: expected, options, hint, explanation })
  }
  if (next && next.pseudocodeLine && code[next.pseudocodeLine - 1]) {
    const answer = next.pseudocodeLine
    const display = line => `${line}. ${code[line - 1].trim()}`
    add('Dòng mã giả nào được thực thi ở bước kế tiếp?', display(answer),
      code.map((_, i) => display(i + 1)), 'Đọc dòng đang tô và điều kiện trên dữ liệu hiện tại.',
      `Trace chuyển sang dòng ${answer}. ${next.message}`)
  }
  const branch = executionBranch(topic.id, step, steps[index - 1])
  if (branch) add(`Điều kiện ${branch.expression} đúng hay sai ở bước đang xem?`, verdict(branch.passed),
    ['Đúng','Sai'], 'Đối chiếu các toán hạng với trạng thái được ghi tại bước này.', describeBranch(branch))
  if (topic.id.endsWith('-search')) {
    const found = final.foundIndex >= 0
    add('Thuật toán có tìm được giá trị đích không?', found ? 'Có' : 'Không', ['Có','Không'],
      `Tìm ${step.target} trên mảng đầu vào.`, found ? `Trace kết thúc tại chỉ số gốc ${final.foundIndex} (đếm từ 0).` : final.message)
  } else if (topic.id.endsWith('-sort')) {
    const values = final.array ?? final.values ?? final.items?.map(item => item.value)
    if (values?.length) add('Giá trị ở ô đầu tiên sau khi hoàn tất là bao nhiêu?', values[0], scalarOptions(values[0]),
      'Cả mảng kết thúc theo thứ tự tăng dần.', final.message + ' Mảng cuối: ' + formatExecutionValue(values))
  } else if (Number.isFinite(final.total)) {
    add('Tổng trọng số của cây hoặc rừng sau cùng là bao nhiêu?', final.total, scalarOptions(final.total),
      'Cộng trọng số những cạnh được nhận, kể cả 0 hoặc số âm.', final.message)
  } else if (step.distance && Number.isFinite(final.distance?.[step.target])) {
    const answer = final.distance[step.target]
    add('Khoảng cách từ nguồn đến đích sau khi hoàn tất là bao nhiêu?', answer, scalarOptions(answer),
      'Cộng trọng số cạnh trên đường ngắn nhất.', final.message)
  } else if (Array.isArray(final.visitedIds)) {
    add('Từ đỉnh nguồn, có bao nhiêu đỉnh được thăm?', final.visitedIds.length, scalarOptions(final.visitedIds.length).filter(n => n >= 0),
      'Đếm đỉnh nguồn và các đỉnh tới được theo các cạnh.', final.message)
  } else {
    const capacity = step.queue?.capacity ?? step.expansion?.capacity ?? step.table?.capacity ?? step.capacity
    const size = step.queue?.size ?? step.expansion?.size ?? step.size
    const value = capacity ?? size ?? step.values?.length ?? (step.tree ? Object.keys(step.tree.nodes).length : null)
    if (Number.isInteger(value)) add(capacity != null ? 'Cấu trúc hiện có sức chứa bao nhiêu ô?' :
      step.tree ? 'Cây hiện có bao nhiêu nút?' : 'Cấu trúc đang giữ bao nhiêu phần tử?', value,
      scalarOptions(value).filter(n => n >= 0), 'Đọc trạng thái của bước hiện tại.',
      capacity != null ? `Snapshot ghi sức chứa ${capacity} ô.` : `Snapshot đang biểu diễn ${value} phần tử/nút.`)
  }
  return freezeLessonValue(questions)
}

export function mountPractice(root) {
  const doc = root.ownerDocument, $ = selector => root.querySelector(selector)
  const topic = $('[data-le-practice-topic]'), scene = $('[data-le-practice-scene]'), field = $('[data-le-answers]')
  const title = field.querySelector('legend'), feedback = $('[data-le-practice-feedback]')
  const check = $('[data-le-check]'), retry = $('[data-le-retry]'), next = $('[data-le-question-next]'), hint = $('[data-le-hint]')
  let questions = [], position = 0, context
  function clearAnswer() {
    for (const option of field.querySelectorAll('input')) { option.checked = false; option.disabled = false }
    delete feedback.dataset.fxFeedback
    feedback.textContent = ''
    delete feedback.dataset.state
    check.disabled = !questions.length
  }
  function drawQuestion() {
    const question = questions[position]
    title.textContent = question ? `${position + 1}/${questions.length} · ${question.prompt}` : 'Bước này chưa có câu hỏi. Hãy chọn nhóm bài tập.'
    field.replaceChildren(title, ...(question?.options ?? []).map(value => {
      const label = doc.createElement('label'), option = doc.createElement('input')
      option.type = 'radio'; option.name = 'leAnswer'; option.value = value
      label.append(option, doc.createTextNode(value))
      return label
    }))
    hint.disabled = retry.disabled = !question
    next.disabled = questions.length < 2
    clearAnswer()
  }
  function draw(lesson, index) {
    questions = practiceQuestions(lesson, index)
    position = 0
    renderR2Scene(scene, lesson.steps[index])
    drawQuestion()
  }
  function group() {
    if (!topic.value && context) { draw(context.lesson, context.stepIndex); return }
    const lesson = createR2Lesson(topicByGroup[topic.value] ?? topicByGroup.sorting)
    draw(lesson, Math.min(1, lesson.steps.length - 1))
  }
  topic.addEventListener('change', group)
  hint.addEventListener('click', () => { feedback.textContent = questions[position].hint; delete feedback.dataset.state; refreshFeedback(feedback) })
  retry.addEventListener('click', () => { clearAnswer(); field.querySelector('input')?.focus() })
  next.addEventListener('click', () => { position = (position + 1) % questions.length; drawQuestion(); field.querySelector('input')?.focus() })
  check.addEventListener('click', () => {
    const picked = field.querySelector('input:checked')
    if (!picked) { feedback.textContent = 'Hãy chọn một đáp án.'; field.querySelector('input')?.focus(); return }
    const question = questions[position], correct = picked.value === question.answer
    feedback.dataset.state = correct ? 'success' : 'error'
    feedback.textContent = `${correct ? 'Đúng.' : 'Chưa đúng.'} Đáp án ${question.answer}. ${question.explanation}`
    refreshFeedback(feedback)
    for (const option of field.querySelectorAll('input')) option.disabled = true
    check.disabled = true
    retry.focus({ preventScroll: true })
  })
  return snapshot => {
    context = snapshot
    topic.options[0].disabled = !context
    if (snapshot?.lesson) { topic.value = ''; draw(snapshot.lesson, snapshot.stepIndex) }
    else { topic.value = 'sorting'; group() }
  }
}
