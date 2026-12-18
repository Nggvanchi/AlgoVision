import test from 'node:test'
import assert from 'node:assert/strict'
import { withFullApp } from './helpers/app-dom.js'
import { connectR2Shell } from '../src/lessons/shell.js'
import { learningPresets } from '../src/learning/presets.js'

// Ui.
{
  const withLearning = run => withFullApp(({ document, window, scheduler }) => {
    const bridge = connectR2Shell(document, { scheduler })
    const $ = selector => document.querySelector(selector)
    const click = selector => $(selector).click()
    const set = (selector, value, type = 'change') => {
      const field = $(selector)
      field.value = value
      field.dispatchEvent(new window.Event(type, { bubbles: true }))
    }
    const submit = () => click('[data-le-inputs] button[type=submit]')
    const route = id => {
      window.location.hash = id
      window.dispatchEvent(new window.Event('hashchange'))
    }
    try { run({ $, click, set, submit, route, window, document, scheduler }) }
    finally { bridge.unmount() }
  }, { url: 'https://example.test/#/' })

  const modal = 'dialog.le-tools'
  const shared = '[data-le-shared]'
  const positions = document => [...document.querySelectorAll('[data-le-position]')].map(node => Number(node.textContent.match(/\d+/)[0]))

  test('LE-A comparison from Dashboard pans out on the same input, holds short traces and restores opener focus', () => withLearning(({ $, click, set, submit, document, scheduler }) => {
    const launcher = '#dashboard-section [data-le-open]'
    click(launcher)
    assert.equal($(modal).open, true)
    assert(document.activeElement === $('[data-le-close]'))
    set('[name=leArray]', '1, 2, 3, 4', 'input')
    submit()
    const paneA = '[data-le-panels] article:first-child'
    const paneB = '[data-le-panels] article:last-child'
    assert.match($(paneA + ' h4').textContent, /Bubble Sort/)
    assert.match($(paneB + ' h4').textContent, /Selection Sort/)
    assert.match($(paneA + ' [data-le-big-o]').textContent, /O\(/)
    set('[data-le-speed]', '4')
    click(shared + ' [data-le-command=toggle]')
    assert.equal(scheduler.pendingCount, 1)
    assert.equal(scheduler.scheduledDelays.at(-1), 162.5)
    scheduler.advance(162.5)
    assert.deepEqual(positions(document), [2, 2])
    click(shared + ' [data-le-command=toggle]')
    assert.equal(scheduler.pendingCount, 0)
    click(shared + ' [data-le-command=previous]')
    assert.deepEqual(positions(document), [1, 1])
    const max = $(shared + ' input').max
    set(shared + ' input', max, 'input')
    const last = positions(document)
    assert(last[0] < last[1], 'Bài ngắn phải dừng ở bước cuối riêng')
    assert.match($(paneA + ' [data-le-outcome]').textContent, /1, 2, 3, 4/)
    assert.match($(paneB + ' [data-le-outcome]').textContent, /1, 2, 3, 4/)
    assert.equal($(paneA + ' [data-le-counters] dd').textContent, '3')
    assert.equal($(paneB + ' [data-le-counters] dd').textContent, '6')
    set('[data-le-mode]', 'independent')
    assert.equal($(shared + ' .le-playback').hidden, true)
    click(paneA + ' [data-le-command=previous]')
    assert.deepEqual(positions(document), [last[0] - 1, last[1]])
    set('[data-le-mode]', 'shared')
    assert.deepEqual(positions(document), last)
    click(shared + ' [data-le-command=reset]')
    assert.deepEqual(positions(document), [1, 1])
    click('[data-le-close]')
    assert.equal($(modal).open, false)
    assert(document.activeElement === $(launcher))
  }))

  test('LE-A Library launcher validates a common sorted input and cancels playback on editing and route change', () => withLearning(({ $, click, set, submit, route, document, scheduler }) => {
    route('#/algorithms')
    click('.library-filters [data-le-open]')
    set('[name=leGroup]', 'searching')
    set('[name=lePreset]', 'edge')
    assert.match($('#le-feedback').textContent, /Linear Search và Binary Search/)
    scheduler.advance(275) // Flush the existing library filter announcement.
    click(shared + ' [data-le-command=toggle]')
    assert.equal(scheduler.pendingCount, 1)
    set('[name=leArray]', '3, 0, 2', 'input')
    assert.equal(scheduler.pendingCount, 0)
    submit()
    assert.match($('#le-feedback').textContent, /không giảm/)
    assert.equal($('[name=leArray]').getAttribute('aria-invalid'), 'true')
    assert(document.activeElement === $('[name=leArray]'))
    assert.equal($('[data-le-results]').hidden, true)
    set('[name=leGroup]', 'paths')
    set('[name=leEdges]', 'A-B:-1', 'input')
    submit()
    assert.match($('#le-feedback').textContent, /không âm/)
    assert.equal($('[name=leEdges]').getAttribute('aria-invalid'), 'true')
    set('[name=lePreset]', 'edge')
    assert.equal($('[data-le-results]').hidden, false)
    click(shared + ' [data-le-command=toggle]')
    assert.equal(scheduler.pendingCount, 1)
    route('#/algorithms/merge-sort')
    assert.equal(scheduler.pendingCount, 0)
    assert.equal($(modal).open, false)
    assert.match($('.r2-title').textContent, /Merge Sort/)
  }))

  test('LE-A Knowledge Panel opens the inspector at the current step and keeps it aligned with seek and reset', () => withLearning(({ $, click, set, route, document, window }) => {
    route('#/algorithms/merge-sort')
    click('#r2-know-tab')
    click('[data-le-inspect]')
    const inspector = '[data-le-inspector]'
    assert.equal($(inspector).open, true)
    assert(document.activeElement === $(inspector + ' summary'))
    set('.r2-slider', '5', 'input')
    assert.match($('[data-le-inspector-body]').textContent, /sort\(lo|Khung đệ quy/)
    assert.equal($('.r2-step-count').textContent, 'Bước 6 / ' + (Number($('.r2-slider').max) + 1))
    click('.r2-reset')
    assert.match($('[data-le-inspector-body]').textContent, /Đây là bước đầu tiên/)
    route('#/algorithms/binary-search')
    assert.match($('[data-le-inspector-body]').textContent, /A\[3\] == target/)
    set('.r2-slider','0')
    assert.match($('[data-le-inspector-body]').textContent, /Bước này không tô dòng/)
    click('#r2-know-tab')
    click('#r2-know-panel [data-le-open=complexity]')
    assert.equal($('[data-le-complexity-topic]').value, 'binary-search')
    set('[data-le-size]', '8', 'input')
    assert.equal($('[data-le-size]').getAttribute('aria-valuetext'), '8 phần tử')
    const charts = [...document.querySelectorAll('.le-chart')]
    assert.equal(charts.length, 2)
    assert.match(charts[0].textContent, /Đường tăng trưởng lý thuyết/)
    assert.match(charts[1].textContent, /Thao tác thực từ trace/)
    assert.deepEqual([...charts[1].querySelectorAll('tbody tr:last-child td')].map(cell => cell.textContent), ['1', '4'])
    set('[data-le-size]', '1', 'input')
    assert.equal(document.querySelectorAll('.le-chart tbody tr').length, 2)
    $(modal).dispatchEvent(new window.Event('cancel', { cancelable: true }))
    assert.equal($(modal).open, false)
    assert(document.activeElement === $('#r2-know-panel [data-le-open=complexity]'))
  }))

  test('LE-A independent playback is canceled when changing tools or closing the dialog', () => withLearning(({ $, click, set, document, scheduler }) => {
    click('#dashboard-section [data-le-open]')
    set('[data-le-mode]', 'independent')
    for (const button of document.querySelectorAll('[data-le-independent] [data-le-command=toggle]')) button.click()
    assert.equal(scheduler.pendingCount, 2)
    set('[data-le-view]', 'complexity')
    assert.equal(scheduler.pendingCount, 0)
    assert.equal($('[data-le-complexity]').hidden, false)
    set('[data-le-view]', 'comparison')
    assert.deepEqual(positions(document), [1, 1])
    click('[data-le-independent] [data-le-command=toggle]')
    assert.equal(scheduler.pendingCount, 1)
    click('[data-le-close]')
    assert.equal(scheduler.pendingCount, 0)
  }))
}

// Ui.
{
  const withLearning = run => withFullApp(({ document, window, scheduler }) => {
    const bridge = connectR2Shell(document, { scheduler })
    const $ = selector => document.querySelector(selector)
    const click = selector => $(selector).click()
    const set = (selector, value, type = 'change') => {
      const field = $(selector)
      field.value = value
      field.dispatchEvent(new window.Event(type, { bubbles: true }))
    }
    const route = hash => {
      window.location.hash = hash
      window.dispatchEvent(new window.Event('hashchange'))
    }
    const read = bridge.controller.getSnapshot
    try { run({ $, click, set, route, read, document, window, scheduler }) }
    finally { bridge.unmount() }
  }, { url: 'https://example.test/' })

  test('LE-B practice pauses current playback and supports native choices, hint, feedback, retry and next question', () => withLearning(({ $, click, set, route, read, document, window, scheduler }) => {
    route('#/algorithms/bubble-sort')
    set('.r2-slider', '1')
    click('.r2-play')
    assert.equal(scheduler.pendingCount, 1)
    click('#r2-know-tab')
    click('#r2-know-panel [data-le-open=practice]')
    assert.equal(scheduler.pendingCount, 0)
    assert.equal(read().stepIndex, 1)
    assert.match($('[data-le-answers] legend').textContent, /dòng mã giả/i)
    const first = $('[data-le-answers] legend').textContent
    click('[data-le-hint]')
    assert.match($('[data-le-practice-feedback]').textContent, /dòng đang tô/)
    const options = [...document.querySelectorAll('[data-le-answers] input')]
    assert(options.every(option => option.type === 'radio' && option.name === 'leAnswer'))
    options.find(option => !option.value.startsWith('5.')).click()
    click('[data-le-check]')
    assert.equal($('[data-le-practice-feedback]').dataset.state, 'error')
    assert(document.activeElement === $('[data-le-retry]'))
    click('[data-le-retry]')
    assert(options.every(option => !option.checked && !option.disabled))
    options.find(option => option.value.startsWith('5.')).click()
    click('[data-le-check]')
    assert.equal($('[data-le-practice-feedback]').dataset.state, 'success')
    click('[data-le-question-next]')
    assert.notEqual($('[data-le-answers] legend').textContent, first)
    set('[data-le-practice-topic]', 'structure')
    assert.match($('[data-le-practice-scene] svg').getAttribute('aria-label'), /mảng|ô/i)
    $('dialog.le-tools').dispatchEvent(new window.Event('cancel', { cancelable: true }))
    assert.equal($('dialog.le-tools').open, false)
    assert(document.activeElement === $('#r2-know-panel [data-le-open=practice]'))
    click('#r2-know-panel [data-le-open=comparison]')
    set('[name=leArray]', '5, 0, -1', 'input')
    click('[data-le-inputs] button[type=submit]')
    set('[data-le-view]', 'practice')
    set('[data-le-view]', 'comparison')
    assert.equal($('[name=leArray]').value, '5, 0, -1', 'Đổi công cụ phải giữ mảng so sánh do người dùng nhập')
    route('#/')
    assert.equal(scheduler.pendingCount, 0)
  }))

  test('LE-B all preset options have educational metadata and open actual traces through the existing router', () => withLearning(({ $, click, set, route, read, document, window, scheduler }) => {
    click('#dashboard-section [data-le-open]')
    set('[data-le-view]', 'presets')
    const entries = [...$('[data-le-preset]').options]
    assert.equal(entries.length, learningPresets.length)
    assert(entries.every((option, index) => option.value === String(index) && option.dataset.goal.length > 16 && option.dataset.condition.trim().length > 0))
    assert.match(entries[6].dataset.condition, /Mảng không giảm/)
    assert.match(entries[18].dataset.condition, /chu trình âm/)
    set('[data-le-preset]', '11')
    assert.match($('[data-le-preset-goal]').textContent, /4 → 0/)
    click('[data-le-preset-start]')
    route(window.location.hash)
    assert.equal($('dialog.le-tools').open, false)
    assert.equal(read().lesson.topic.id, 'hash-table')
    assert.equal(read().lesson.study, true)
    assert.match($('.r2-example-number').textContent, /bảng đầy/)
    assert.equal(read().stepIndex, 0)
    set('.r2-slider', $('.r2-slider').max, 'input')
    assert.equal(read().step.result, 'full')
    assert(document.activeElement === $('#r2-main-content'))
    click('#r2-know-tab')
    click('#r2-know-panel [data-le-open=presets]')
    click('[data-le-preset-restore]')
    assert.equal(read().lesson.study, undefined)
    assert.match($('.r2-example-number').textContent, /Ví dụ .*17/)
    assert.equal(scheduler.pendingCount, 0)
  }))

  test('LE-B launches real recursive DFS, tracks call tree, seek, reset and cancels on route change', () => withLearning(({ $, click, set, route, read, document, window, scheduler }) => {
    click('#dashboard-section [data-le-open]')
    set('[data-le-view]', 'recursion')
    set('[data-le-recursion-topic]', 'dfs')
    click('[data-le-recursion-start]')
    route(window.location.hash)
    const details = $('[data-le-recursion]')
    assert.equal(details.hidden, false)
    assert.equal(details.open, true)
    assert.match($('.r2-example-number').textContent, /đệ quy/)
    assert.equal(read().lesson.recursion.frames[0].parameter, 'A')
    set('.r2-slider','5','input')
    assert($('[data-le-call-tree] ol button'), 'Node con phải nằm trong danh sách con của node cha')
    const root = $('[data-le-call-tree] button')
    root.focus()
    root.click()
    assert(document.activeElement === $('[data-le-call-tree] button'))
    assert.match($('[data-le-frame-info]').textContent, /Độ sâu 0/)
    assert.match($('[data-le-call-stack]').textContent, /DFS\(A\)/)
    set('.r2-slider',$('.r2-slider').max,'input')
    assert.match($('[data-le-frame-info]').textContent, /Đỉnh mới thăm.*A/)
    click('.r2-reset')
    assert.equal($('[data-le-call-stack]').textContent, '∅')
    assert.equal(document.querySelectorAll('[data-le-call-tree] button').length, 0)
    click('.r2-play')
    assert.equal(scheduler.pendingCount, 1)
    route('#/')
    assert.equal(scheduler.pendingCount, 0)
  }))
}
