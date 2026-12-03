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
  const select = document.querySelector('#theme-select')
  select.value = value
  select.dispatchEvent(new document.defaultView.Event('change', { bubbles: true }))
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
    const select = document.querySelector('#theme-select')
    assert.ok(select)
    assert.equal(select.value, 'system')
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
    assert.equal(reload.document.querySelector('#theme-select').value, 'system')
    assert.equal(reload.document.documentElement.getAttribute('data-theme'), null)
  } finally {
    await window.happyDOM.close()
    await reload.happyDOM.close()
  }
})

test('đổi theme khi Bubble Sort đang chạy hoặc tạm dừng giữ nguyên trạng thái và focus', async () => {
  await withFullApp(({ document, scheduler }) => {
    initTheme(document)
    SCREENS.find(({ name }) => name === 'sorting-detail').open(document)

    const find = (selector) => document.querySelector(selector)
    const select = find('#theme-select')
    const size = find('#array-size')
    const speed = find('input[name="sort-speed"][value="2"]')
    const slider = find('#sort-step-slider')
    const bars = find('#array-bars')
    const picker = find('#sorting-section [data-learning-select]')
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
    })

    function assertPreserved(value) {
      select.focus()
      const before = snapshot()
      const elements = [select, size, speed, slider, bars, picker, ...bars.children]
      choose(document, value)
      assert.deepEqual(snapshot(), before)
      const current = [find('#theme-select'), find('#array-size'), find('input[name="sort-speed"][value="2"]'),
        find('#sort-step-slider'), find('#array-bars'), find('#sorting-section [data-learning-select]'), ...bars.children]
      assert.ok(elements.every((element, index) => element === current[index]), 'DOM giữ nguyên định danh')
      assert.ok(document.activeElement === select, 'focus vẫn ở bộ chọn')
    }

    find('#run-sort').click()
    assert.equal(scheduler.pendingCount, 1)
    assertPreserved('dark')
    const step = slider.value
    scheduler.advance(BASE_DELAY / 2)
    assert.notEqual(slider.value, step, 'timer tiếp tục từ bước đang chạy')
    find('#pause-sort').click()
    assert.equal(scheduler.pendingCount, 0)
    assertPreserved('light')
    assertPreserved('system')
    find('#run-sort').click()
    assert.equal(scheduler.pendingCount, 1)
  })
})
