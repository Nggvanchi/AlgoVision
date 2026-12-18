import test from 'node:test'
import assert from 'node:assert/strict'
import { connectR2Shell } from '../src/lessons/shell.js'
import { withFullApp } from './helpers/app-dom.js'

const withSearch = run => withFullApp(({ document, window, scheduler }) => {
  const bridge = connectR2Shell(document, { scheduler })
  const $ = selector => document.querySelector(selector)
  const click = selector => $(selector).click()
  const snapshot = bridge.controller.getSnapshot
  const route = id => {
    window.location.hash = '#/algorithms/' + id
    window.dispatchEvent(new window.Event('hashchange'))
  }
  try { run({ $, click, document, window, scheduler, snapshot, route }) }
  finally { bridge.unmount() }
}, { url: 'https://example.test/' })

test('AV2-J opens from Dashboard, Library, Sidebar, Global Search and deep links beside R2 references', () => withSearch(({ $, click, route, window, snapshot }) => {
  click('#dashboard-section [data-dashboard-open="searching:jump"]')
  assert.equal(snapshot().lesson.topic.id, 'jump-search')
  assert.equal(window.location.hash, '#/algorithms/jump-search')
  assert.equal(snapshot().lesson.topic.pdfPages, undefined)
  assert.equal($('[data-search-nav=jump]').getAttribute('aria-current'), 'page')
  assert.equal($('.nav-item[data-page=searching]').getAttribute('aria-current'), null)
  click('.nav-item[data-page=searching]')
  assert.equal($('.nav-item[data-page=searching]').getAttribute('aria-current'), 'page')
  click('[data-av2-search=interpolation]')
  assert.equal(snapshot().lesson.topic.id, 'interpolation-search')
  click('#r2-know-tab')
  assert.match($('#r2-know-panel').textContent, /O\(log log n\)/)
  click('[data-search-nav=exponential]')
  assert.equal(snapshot().lesson.topic.id, 'exponential-search')
  click('#global-search-open')
  $('#global-search-query').value = 'jump search'
  $('#global-search-query').dispatchEvent(new window.Event('input', { bubbles: true }))
  click('#global-search-results button')
  assert.equal(snapshot().lesson.topic.id, 'jump-search')
  route('exponential-search')
  assert.equal(snapshot().lesson.topic.id, 'exponential-search')
  route('linear-search')
  assert.equal(snapshot().lesson.topic.id, 'linear-search')
  assert.equal(snapshot().lesson.topic.pdfPages.length, 2)
  assert.equal($('#av2-array').form.hidden, true)
  route('binary-search')
  assert.equal(snapshot().lesson.topic.id, 'binary-search')
  assert.equal(snapshot().lesson.topic.pdfPages.length, 2)
}))

test('AV2-J rejects index-changing input, preserves original indices, and cancels playback on target, preset and topic changes', () => withSearch(({ $, click, route, document, window, scheduler, snapshot }) => {
  route('jump-search')
  const array = $('#av2-array')
  const form = array.form
  const target = form.elements.searchTarget
  const preset = form.elements.sortPreset
  const seek = index => {
    const slider = $('.r2-slider')
    slider.value = index
    slider.dispatchEvent(new window.Event('input', { bubbles: true }))
  }
  const submit = (values, value) => {
    array.value = values
    target.value = value
    form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }))
  }
  const inspect = key => $('.r2-scene').dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  const before = snapshot().lesson
  submit('3, -4, 0', '3')
  assert.equal(snapshot().lesson, before)
  assert.equal(array.value, '3, -4, 0')
  assert.match($('#av2-input-feedback').textContent, /không giảm/)
  assert(document.activeElement === array)
  submit('-4, 0, 0, 3', '')
  assert.equal(target.getAttribute('aria-invalid'), 'true')
  assert(document.activeElement === target)
  submit('-4, 0, 0, 3', '0')
  assert.equal(target.getAttribute('aria-invalid'), null)
  assert.deepEqual(snapshot().lesson.values, [-4, 0, 0, 3])
  assert.equal(preset.querySelector('[value=reversed]').disabled, true)
  $('.r2-speed').value = '2'
  click('.r2-play')
  assert.equal(scheduler.pendingCount, 1)
  assert.equal(scheduler.scheduledDelays.at(-1), 325)
  target.value = '3'
  target.dispatchEvent(new window.Event('input', { bubbles: true }))
  assert.equal(scheduler.pendingCount, 0)
  submit(array.value, target.value)
  seek(snapshot().stepCount - 1)
  assert.equal(snapshot().step.foundIndex, 3)
  inspect('Home')
  assert.match($('[data-sort-selection]').textContent, /A\[0\] = -4/)
  inspect('End')
  assert.match($('[data-sort-selection]').textContent, /Khối \[2, 3\]/)
  click('.r2-reset')
  assert.equal(snapshot().stepIndex, 0)
  click('.r2-play')
  preset.value = 'empty'
  preset.dispatchEvent(new window.Event('change', { bubbles: true }))
  assert.equal(scheduler.pendingCount, 0)
  assert.deepEqual(snapshot().lesson.values, [])
  assert.equal(snapshot().lesson.target, 3)

  route('interpolation-search')
  const probe = snapshot().lesson.steps.findIndex(step => step.phase === 'probe')
  seek(probe)
  assert.equal(snapshot().step.position, 6)
  assert.match($('.r2-scene svg').getAttribute('aria-label'), /⌊/)
  $('[data-ordered-key="index:6"]').dispatchEvent(new window.Event('click', { bubbles: true }))
  assert.match($('[data-sort-selection]').textContent, /vị trí nội suy/)
  click('.r2-play')
  route('exponential-search')
  assert.equal(scheduler.pendingCount, 0)
  const binary = snapshot().lesson.steps.findIndex(step => step.phase === 'binary')
  seek(binary)
  assert.match($('.r2-scene svg').getAttribute('aria-label'), /Tìm nhị phân/)
  assert.equal($('.r2-speed').value, '2')
}))
