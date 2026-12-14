import test from 'node:test'
import assert from 'node:assert/strict'
import { isShown, template, withFullApp } from './helpers/app-dom.js'
import { connectR2Shell } from '../src/lessons/shell.js'
import { initNavigation } from '../src/navigation.js'
import { Window } from 'happy-dom'

test('AV2-A opens from Dashboard, Library, sidebar path and topic search', async () => {
  await withFullApp(({ document, scheduler }) => {
    const bridge = connectR2Shell(document, { scheduler })
    const $ = selector => document.querySelector(selector)
    try {
      $('[data-dashboard-open="sorting:merge"]').click()
      assert.equal($('.r2-host').hidden, false)
      assert.equal($('.r2-title').textContent, 'Merge Sort')
      assert.equal($('.r2-example-number').textContent, 'Ví dụ mẫu')
      assert.equal($('.r2-custom').hidden, true)
      $('#r2-know-tab').focus()
      $('#r2-know-tab').click()
      assert.match($('.r2-complexity').textContent, /Θ\(n log n\)/)
      assert.match($('#r2-know-panel a').href, /mitpress/)
      $('#r2-know-tab').dispatchEvent(new document.defaultView.KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
      assert(document.activeElement === $('#r2-run-tab'))

      $('.nav-item[data-page=sorting]').click()
      assert.equal($('.r2-host').hidden, true)
      $('[data-av2-sort=quick]').click()
      assert.equal($('.r2-title').textContent, 'Quick Sort')
      assert.match(document.title, /Quick Sort/)

      $('.nav-item[data-page=structures]').click()
      $('[data-library-tab=algorithms]').click()
      $('[data-av2-sort=merge]').click()
      assert.equal($('.r2-title').textContent, 'Merge Sort')

      $('#global-search-open').click()
      const search = $('#global-search input')
      search.value = 'quick sort'
      search.dispatchEvent(new document.defaultView.Event('input'))
      $('#global-search-results button').click()
      assert.equal($('.r2-title').textContent, 'Quick Sort')
      const visibleMains = [...document.querySelectorAll('main')].filter(isShown)
      assert.equal(visibleMains.length, 1)
      assert(visibleMains[0] === $('#r2-main-content'))
      assert.equal($('#main-content').hidden, true)
      assert.equal($('.app-layout').hidden, false)
    } finally {
      bridge.unmount()
    }
  })
})

test('AV2-A deep links resolve to the the new lessons', async () => {
  for (const name of ['merge', 'quick']) {
    const window = new Window({ url: `https://example.test/#/algorithms/${name}-sort` })
    const { document } = window
    document.body.innerHTML = template
    const startRoutes = initNavigation(document)
    const bridge = connectR2Shell(document)
    try {
      startRoutes()
      assert.equal(bridge.controller.getSnapshot().lesson.topic.id, `${name}-sort`)
      assert.equal(window.location.hash, `#/algorithms/${name}-sort`)
    } finally {
      bridge.unmount()
      await window.happyDOM.close()
    }
  }
})

test('Custom input, speed, seek, reset and preset share the same immutable trace', async () => {
  await withFullApp(({ document, window, scheduler }) => {
    const bridge = connectR2Shell(document, { scheduler })
    const current = () => bridge.controller.getSnapshot()
    const $ = selector => document.querySelector(selector)
    try {
      $('[data-dashboard-open="sorting:quick"]').click()
      const input = $('#av2-array')
      const submit = value => {
        input.value = value
        input.form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }))
      }
      const sample = current().lesson
      for (const invalid of ['', '2,,1', '2;1', '1000,-2', '0.2', Array(13).fill('1').join(' ')]) {
        submit(invalid)
        assert.equal(input.getAttribute('aria-invalid'), 'true')
        assert.equal(current().lesson, sample)
      }
      submit('1, -3 0, 1')
      assert.equal(input.getAttribute('aria-invalid'), null)
      assert.match($('#av2-input-feedback').textContent, /Đã nạp/)
      assert.deepEqual(current().step.array, [1, -3, 0, 1])
      assert.equal($('.r2-example-number').textContent, 'Dữ liệu tùy chỉnh')

      $('.r2-speed').value = '4'
      $('.r2-play').click()
      assert.deepEqual(scheduler.scheduledDelays.slice(-1), [162.5])
      scheduler.advance(162.5)
      assert.equal(current().stepIndex, 1)
      const slider = $('.r2-slider')
      slider.value = slider.max
      slider.dispatchEvent(new window.Event('input'))
      assert.equal(scheduler.pendingCount, 0)
      assert.equal(current().state, 'completed')
      assert.deepEqual(current().step.array, [-3, 0, 1, 1])
      assert.match($('.r2-scene svg').getAttribute('aria-label'), /Ghi mảng/)
      $('.r2-prev').click()
      assert.equal(current().stepIndex, current().stepCount - 2)
      $('.r2-reset').click()
      assert.deepEqual(current().step.array, [1, -3, 0, 1])
      assert.equal(current().stepIndex, 0)

      $('.r2-play').click()
      submit('3,2,1')
      assert.equal(scheduler.pendingCount, 0)
      assert.deepEqual(current().step.array, [3, 2, 1])
      $('.av2-input button[type=button]').click()
      assert.deepEqual(current().step.array, sample.values)
      assert.equal($('.r2-example-number').textContent, 'Ví dụ mẫu')
    } finally {
      bridge.unmount()
    }
  })
})

test('AV2-I navigation opens all advanced sorting topics with shared workspace and no PDF metadata', async () => {
  await withFullApp(({ document, window, scheduler }) => {
    const bridge = connectR2Shell(document, { scheduler })
    const $ = selector => document.querySelector(selector)
    const snapshot = bridge.controller.getSnapshot
    try {
      $('[data-dashboard-open="sorting:counting"]').click()
      assert.equal(snapshot().lesson.topic.id, 'counting-sort')
      assert.equal(window.location.hash, '#/algorithms/counting-sort')
      assert.equal(snapshot().lesson.topic.pdfPages, undefined)
      assert.equal($('[data-sort-nav=counting]').getAttribute('aria-current'), 'page')
      assert.equal($('.nav-item[data-page=sorting]').getAttribute('aria-current'), null)
      $('.nav-item[data-page=sorting]').click()
      assert.equal($('.nav-item[data-page=sorting]').getAttribute('aria-current'), 'page')
      $('[data-av2-sort=radix]').click()
      assert.equal(snapshot().lesson.topic.id, 'radix-sort')
      $('[data-sort-nav=shell]').click()
      assert.equal(snapshot().lesson.topic.id, 'shell-sort')
      $('#r2-know-tab').click()
      assert.match($('#r2-know-panel').textContent, /Θ\(n²\)/)
      $('#global-search-open').click()
      const search = $('#global-search input')
      search.value = 'radix sort'
      search.dispatchEvent(new window.Event('input'))
      $('#global-search-results button').click()
      assert.equal(snapshot().lesson.topic.id, 'radix-sort')
      window.location.hash = '#/algorithms/shell-sort'
      window.dispatchEvent(new window.Event('hashchange'))
      assert.equal(snapshot().lesson.topic.id, 'shell-sort')
    } finally { bridge.unmount() }
  }, { url: 'https://example.test/' })
})

test('AV2-I keyboard and pointer inspect buckets, digits and gaps; loading data interrupts playback', async () => {
  await withFullApp(({ document, window, scheduler }) => {
    const bridge = connectR2Shell(document, { scheduler })
    const $ = selector => document.querySelector(selector)
    const snapshot = bridge.controller.getSnapshot
    const choose = selector => $(selector).dispatchEvent(new window.Event('click', { bubbles: true }))
    const key = name => $('.r2-scene').dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
    try {
      $('[data-dashboard-open="sorting:counting"]').click()
      const input = $('#av2-array')
      const submit = value => {
        input.value = value
        input.form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }))
      }
      const preset = input.form.elements.sortPreset
      const selection = $('[data-sort-selection]')
      choose('[data-ordered-key="bucket:0"]')
      assert.match(selection.textContent, /Giá trị -2, tần suất 0/)
      assert(document.activeElement === $('.r2-scene'))
      key('Home')
      assert.match(selection.textContent, /Ô 0: 3, vị trí gốc 0/)
      $('.r2-speed').value = '4'
      $('.r2-play').click()
      assert.equal(scheduler.pendingCount, 1)
      assert.equal(scheduler.scheduledDelays.at(-1), 162.5)
      submit('-999,999')
      assert.equal(scheduler.pendingCount, 0)
      assert.equal(input.getAttribute('aria-invalid'), 'true')
      assert(document.activeElement === input)
      assert.match($('#av2-input-feedback').textContent, /64 ô/)
      submit('')
      assert.equal(snapshot().step.items.length, 0)
      assert.equal(preset.value, 'empty')
      preset.value = 'reversed'
      preset.dispatchEvent(new window.Event('change', { bubbles: true }))
      assert.deepEqual(snapshot().lesson.values, [7, 3, 0, 0, -2])
      $('.r2-play').click()
      const slider = $('.r2-slider')
      slider.value = slider.max
      slider.dispatchEvent(new window.Event('input'))
      assert.equal(scheduler.pendingCount, 0)
      assert.deepEqual(snapshot().step.items.map(item => item.value), [-2, 0, 0, 3, 7])
      $('.r2-reset').click()
      assert.equal(snapshot().stepIndex, 0)

      $('[data-sort-nav=radix]').click()
      choose('[data-ordered-key="digit:1"]')
      assert.match(selection.textContent, /khóa 45, chữ số hàng 1 là 5/)
      $('.r2-next').click()
      choose('[data-ordered-key="bucket:5"]')
      assert.match(selection.textContent, /Xô 5/)
      $('.r2-play').click()
      $('[data-sort-nav=shell]').click()
      assert.equal(scheduler.pendingCount, 0)
      choose('[data-ordered-key=gap]')
      assert.match(selection.textContent, /Khoảng cách 4/)
      assert.match($('.r2-scene svg').getAttribute('aria-label'), /Nhóm 3/)
      assert.equal(document.querySelectorAll('.r2-host [data-ordered-selected]').length, 1)
      slider.value = String(snapshot().lesson.steps.findIndex(step => step.phase === 'compare'))
      slider.dispatchEvent(new window.Event('input'))
      assert.equal($('.r2-scene [data-ordered-key="item:0"]').dataset.sortState, 'active')
    } finally { bridge.unmount() }
  }, { url: 'https://example.test/' })
})
