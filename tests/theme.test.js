import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setImmediate as nextTurn } from 'node:timers/promises'
import { Window } from 'happy-dom'
import { bootApp } from '../src/bootstrap.js'
import { initTheme } from '../src/theme.js'
import { withFullApp, SCREENS } from './helpers/app-dom.js'
import { BASE_DELAY } from '../src/step-tools.js'

const template = readFileSync(new URL('../public/templates/app.html', import.meta.url), 'utf8')
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8')

function choose(document, value) {
  const button = document.querySelector('#theme-toggle')
  const theme = () => document.documentElement.getAttribute('data-theme') ?? 'system'
  for (let attempts = 0; attempts < 3 && theme() !== value; attempts++) button.click()
  assert.equal(theme(), value)
}

test('retry nạp template thật rồi mới gắn một listener, reload trở về System', async () => {
  const window = new Window()
  const { document } = window
  const reload = new Window()
  try {
    document.write(index)
    reload.document.write(index)
    let attempts = 0
    let starts = 0
    const boot = (target, fetchImpl, start) => bootApp(target.querySelector('#app'), { fetchImpl, start })
    const ok = () => ({ ok: true, text: async () => template })

    await boot(document, async () => ++attempts < 3 ? { ok: false, status: 503 } : ok(), () => {
      starts++
      initTheme(document)
    })

    const retry = document.querySelector('.load-error-retry')
    assert.ok(retry)
    assert.equal(starts, 0)
    retry.click()
    await nextTurn()
    assert.equal(starts, 0)
    retry.click()
    await nextTurn()
    assert.equal(starts, 1)
    assert.equal(attempts, 3)

    const root = document.documentElement
    const select = document.querySelector('#theme-toggle')
    assert.ok(select)
    assert.equal(select.getAttribute('aria-label'), 'Giao diện: Hệ thống. Chuyển sang Sáng')
    assert.equal(root.getAttribute('data-theme'), null)

    const writes = []
    const set = root.setAttribute.bind(root)
    root.setAttribute = (name, value) => {
      if (name === 'data-theme') writes.push(value)
      set(name, value)
    }
    choose(document, 'light')
    assert.equal(root.getAttribute('data-theme'), 'light')
    choose(document, 'dark')
    assert.equal(root.getAttribute('data-theme'), 'dark')
    choose(document, 'system')
    assert.equal(root.getAttribute('data-theme'), null)
    assert.deepEqual(writes, ['light', 'dark'])
    choose(document, 'dark')

    await boot(reload.document, ok, () => initTheme(reload.document))
    assert.match(reload.document.querySelector('#theme-toggle').getAttribute('aria-label'), /Hệ thống/)
    assert.equal(reload.document.documentElement.getAttribute('data-theme'), null)
  } finally {
    await window.happyDOM.close()
    await reload.happyDOM.close()
  }
})

test('đổi theme và thu gọn/mở rộng sidebar khi Bubble Sort đang chạy hoặc tạm dừng giữ trạng thái và focus', async () => {
  await withFullApp(({ document, scheduler }) => {
    initTheme(document)
    SCREENS.find(({ name }) => name === 'sorting-detail').open(document)

    const find = (selector) => document.querySelector(selector)
    const select = find('#theme-toggle')
    const motion = find('#motion-toggle')
    const size = find('#array-size')
    const speed = find('input[name="sort-speed"][value="2"]')
    const slider = find('#sort-step-slider')
    const bars = find('#array-bars')
    const picker = find('#sorting-section [data-learning-select]')
    const collapse = find('#sidebar-collapse')
    const layout = find('.app-layout')
    size.value = '8'
    find('#start-button').click()
    picker.value = 'complexity'
    picker.dispatchEvent(new document.defaultView.Event('change', { bubbles: true }))
    speed.click()
    assert.equal(bars.children.length, 8)
    assert.ok(speed.checked)

    const snapshot = () => ({
      size: size.value,
      speed: speed.checked,
      slider: [slider.value, slider.max, slider.getAttribute('aria-valuetext')],
      bars: bars.innerHTML,
      trace: find('#learning-pseudocode').innerHTML,
      learning: [picker.value, picker.closest('.visualizer-panel').innerHTML],
      counters: ['#comparison-count', '#swap-count', '#shift-count', '#step-count', '#simulation-message']
        .map((id) => find(id).textContent),
      timer: [scheduler.pendingCount, scheduler.cancelCount, [...scheduler.scheduledDelays]],
      title: document.title,
      breadcrumb: find('.topbar .breadcrumb').textContent,
      active: [...document.querySelectorAll('#sidebar [aria-current]')]
        .map((item) => [item.dataset.page, item.getAttribute('aria-current')]),
    })

    const elements = () => [
      find('#theme-toggle'), motion, find('#array-size'), find('input[name="sort-speed"][value="2"]'),
      find('#sort-step-slider'), find('#array-bars'), find('#sorting-section [data-learning-select]'),
      find('#sidebar-collapse'), find('#sidebar .nav-item[aria-current="page"]'), ...bars.children,
    ]

    function assertPreserved(control, action) {
      control.focus()
      const before = snapshot()
      const previous = elements()
      action()
      assert.deepEqual(snapshot(), before)
      const current = elements()
      assert.ok(previous.length === current.length && previous.every((element, index) => element === current[index]),
        'DOM giữ nguyên định danh')
      assert.ok(document.activeElement === control, `focus vẫn ở #${control.id}`)
    }

    function assertSidebarToggle() {
      const expanded = collapse.getAttribute('aria-expanded')
      assert.ok(expanded === 'true' || expanded === 'false')
      const theme = document.documentElement.getAttribute('data-theme')
      const choice = select.getAttribute('aria-label')
      assertPreserved(collapse, () => collapse.click())
      assert.equal(collapse.getAttribute('aria-expanded'), expanded === 'true' ? 'false' : 'true')
      assert.equal(layout.classList.contains('is-sidebar-collapsed'), expanded === 'true')
      assert.equal(document.documentElement.getAttribute('data-theme'), theme)
      assert.equal(select.getAttribute('aria-label'), choice)
    }

    assert.deepEqual(snapshot().active, [['sorting', 'page']])
    find('#run-sort').click()
    assert.equal(scheduler.pendingCount, 1)
    assertPreserved(select, () => choose(document, 'dark'))
    assertPreserved(motion, () => motion.click())
    assert.equal(motion.getAttribute('aria-pressed'), 'true')
    assertSidebarToggle()
    assertSidebarToggle()
    const step = slider.value
    scheduler.advance(BASE_DELAY / 2)
    assert.notEqual(slider.value, step, 'timer tiếp tục từ bước đang chạy')
    find('#pause-sort').click()
    assert.equal(scheduler.pendingCount, 0)
    assertPreserved(select, () => choose(document, 'light'))
    assertPreserved(motion, () => motion.click())
    assert.equal(motion.getAttribute('aria-pressed'), 'false')
    assertSidebarToggle()
    assertSidebarToggle()
    assertPreserved(select, () => choose(document, 'system'))
    find('#run-sort').click()
    assert.equal(scheduler.pendingCount, 1)
  })
})

test('Motion tôn trọng OS reduce, giữ lựa chọn riêng trong phiên và phản ánh trạng thái hiệu lực', async () => {
  await withFullApp(({ document, window }) => {
    const media = new window.EventTarget()
    media.matches = true
    window.matchMedia = (query) => {
      assert.equal(query, '(prefers-reduced-motion: reduce)')
      return media
    }
    initTheme(document)
    const motion = document.querySelector('#motion-toggle')
    const root = document.documentElement
    motion.focus()
    assert.equal(motion.getAttribute('aria-pressed'), 'true')
    assert.match(motion.getAttribute('aria-label'), /theo hệ thống/)
    motion.click()
    assert.equal(root.hasAttribute('data-motion'), false)
    assert.ok(document.activeElement === motion)
    media.matches = false
    media.dispatchEvent(new window.Event('change'))
    assert.equal(motion.getAttribute('aria-pressed'), 'false')
    motion.click()
    assert.equal(root.hasAttribute('data-motion'), true)
    media.matches = true
    media.dispatchEvent(new window.Event('change'))
    motion.click()
    assert.equal(root.hasAttribute('data-motion'), true)
    media.matches = false
    media.dispatchEvent(new window.Event('change'))
    assert.equal(motion.getAttribute('aria-pressed'), 'true')
    motion.click()
    assert.equal(motion.getAttribute('aria-pressed'), 'false')
  })
})
