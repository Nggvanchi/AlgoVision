import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { syncIndicator, watchIndicators } from '../src/motion.js'
import { initLibraryFilter } from '../src/library-filter.js'
import { connectR2Shell } from '../src/lessons/shell.js'
import { withFullApp, SCREENS } from './helpers/app-dom.js'
import { Window } from 'happy-dom'
import { bindCanvasDrag } from '../src/canvas-drag.js'
import { BASE_DELAY } from '../src/step-tools.js'
import { createFakeMatchMedia } from './helpers/fake-media.js'
import { VISUALIZER_MODULES } from './helpers/visualizer-modules.js'
import { parseStylesheet, readStyle } from './helpers/css-tokens.js'

// Interaction.
{
  test('FX-B underline follows committed selection and clears the legacy underline only after layout is available', async () => {
    await withFullApp(({ document }) => {
      const group = document.querySelector('.library-tabs')
      const [first, second] = group.querySelectorAll('[role=tab]')
      Object.defineProperty(group, 'clientWidth', { configurable: true, value: 200 })
      Object.defineProperties(first, { offsetLeft: { value: 0 }, offsetWidth: { value: 80 }, offsetTop: { value: 0 }, offsetHeight: { value: 44 } })
      Object.defineProperties(second, { offsetLeft: { value: 0 }, offsetWidth: { value: 112 }, offsetTop: { value: 50 }, offsetHeight: { value: 44 } })
      document.querySelector('[data-page=structures]').click()
      assert.equal(group.style.getPropertyValue('--fx-tab-width'), '80px')
      second.click()
      assert.equal(second.getAttribute('aria-selected'), 'true')
      assert.equal(first.getAttribute('aria-selected'), 'false')
      assert.equal(group.style.getPropertyValue('--fx-tab-x'), '0px')
      assert.equal(group.style.getPropertyValue('--fx-tab-width'), '112px')
      assert.equal(group.style.getPropertyValue('--fx-tab-top'), '92px', 'chỉ dấu bám đúng hàng thứ hai')
      Object.defineProperty(group, 'clientWidth', { value: 0 })
      syncIndicator(group, 'aria-selected')
      assert.equal(group.style.getPropertyValue('--fx-tab-x'), '0px')
    })
  })

  test('FX-B rapid filtering commits results immediately and cancels stale announcements', async () => {
    await withFullApp(({ document, window, scheduler }) => {
      initLibraryFilter(document, { scheduler })
      const input = document.querySelector('.library-search-input')
      const panel = document.querySelector('#structure-panel')
      const count = document.querySelector('.library-count')
      document.querySelector('[data-page=structures]').click()
      const type = value => {
        input.value = value
        input.dispatchEvent(new window.Event('input', { bubbles: true }))
      }
      type('graph')
      const state = panel.dataset.fxFeedback
      assert.equal(count.textContent, 'Hiển thị 1 mục')
      type('stack')
      assert.notEqual(panel.dataset.fxFeedback, state)
      assert.deepEqual([...panel.querySelectorAll('[data-category]:not([hidden])')].map(card => card.dataset.structureTarget), ['stack'])
      type('khong co ket qua do dac')
      assert.equal(count.textContent, 'Hiển thị 0 mục')
      assert.equal(document.querySelector('.library-empty').hidden, false)
      assert.equal(scheduler.pendingCount, 1)
      scheduler.advance(275)
      assert.equal(document.querySelector('.library-announcement').textContent, 'Hiển thị 0 mục')
      document.querySelector('[data-page=dashboard]').click()
      assert.equal(scheduler.pendingCount, 0)
    })
  })

  test('FX-B topic disclosure closes on outside pointer and Escape while retaining the lesson selection', async () => {
    await withFullApp(({ document, window, scheduler }) => {
      const bridge = connectR2Shell(document, { scheduler })
      try {
        document.querySelector('[data-dashboard-open="sorting:merge"]').click()
        const picker = document.querySelector('.r2-topic-picker')
        const summary = picker.querySelector('summary')
        const lesson = bridge.controller.getSnapshot().lesson
        picker.open = true
        document.querySelector('.r2-page').dispatchEvent(new window.PointerEvent('pointerdown', { bubbles: true }))
        assert.equal(picker.open, false)
        picker.open = true
        picker.querySelector('button').focus()
        picker.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
        assert.equal(picker.open, false)
        assert.ok(document.activeElement === summary)
        assert.ok(bridge.controller.getSnapshot().lesson === lesson)
      } finally {
        bridge.unmount()
      }
    })
  })

  test('FX-B CSS declares paint-only feedback, a keyboard-visible state and reduced-motion fallbacks', () => {
    const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8')
    assert.match(css, /--fx-lift: -1px/)
    assert.match(css, /:is\(\.app-layout, \.le-tools\) :is\(button, summary\) \{\s*transition: var\(--fx-button-transition\)/)
    assert.match(css, /--fx-button-transition: scale var\(--fx-press-time\)/)
    assert.match(css, /@media \(hover: hover\) and \(pointer: fine\)[\s\S]+:not\(:disabled, \[aria-disabled=true\]\):hover/)
    assert.match(css, /:focus-visible\s*\{\s*outline:/)
    assert.match(css, /\[data-fx-feedback=a\][\s\S]+fx-feedback-b/)
    assert.match(css, /--fx-theme: var\(--motion-slow\)/)
    assert.match(css, /--motion-slow: 220ms/)
    assert.match(css, /\.theme-picker button,[\s\S]+?transition:var\(--fx-button-transition\)/)
    assert.match(css, /:root\[data-motion\] dialog::backdrop \{ animation: none !important \}/)
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{[^}]+--fx-press: 1/)
  })
}

// Workspace.
{
  for (const visualizer of VISUALIZER_MODULES) {
    test(`FX-07 ${visualizer.name}: tua khi đang chạy giữ vị trí ngón tay và chốt một lần`, () => withFullApp(({ document, window, scheduler }) => {
      visualizer.start(document)
      const section = document.querySelector(visualizer.section)
      const range = section.querySelector('[data-step-slider]')
      const label = section.querySelector('[data-step-label]')
      const toggle = section.querySelector('[data-playback-toggle]')
      const send = type => range.dispatchEvent(new window.Event(type, { bubbles: true }))
      const live = () => [...section.querySelectorAll('[aria-live]')].map(node => node.textContent)
      document.querySelector(visualizer.run).click()
      assert.equal(scheduler.pendingCount, 1)
      assert.equal(toggle.dataset.playing, 'true')
      const before = live()
      for (let i = 0; i < 5; i++) {
        range.value = String(i % 2)
        send('input')
        assert.equal(range.value, String(i % 2))
      }
      range.value = range.max
      send('input')
      assert.equal(scheduler.pendingCount, 0)
      assert.equal(toggle.dataset.playing, 'false')
      assert.equal(range.getAttribute('aria-valuetext'), label.textContent)
      scheduler.advance(BASE_DELAY * 5)
      assert.equal(range.value, range.max)
      assert.deepEqual(live(), before)
      send('change')
      assert.notDeepEqual(live(), before)
      assert.equal(scheduler.pendingCount, 0)
      assert.match(toggle.textContent, /Chạy lại/)
    }))
  }

  test('FX-07 bài mẫu R2 dừng đồng hồ khi preview, giữ snapshot và dùng change để commit', () =>
    withFullApp(({ document, window, scheduler }) => {
      const bridge = connectR2Shell(document, { scheduler })
      try {
        document.querySelector('[data-dashboard-open="sorting:bubble"]').click()
        const range = document.querySelector('.r2-slider')
        const narration = document.querySelector('.r2-narration')
        document.querySelector('.r2-play').click()
        assert.equal(scheduler.pendingCount, 1)
        const before = narration.textContent
        const previous = bridge.controller.getSnapshot().step
        range.value = range.max
        range.dispatchEvent(new window.Event('input'))
        assert.equal(range.value, range.max)
        assert.equal(range.getAttribute('aria-valuetext'), `Bước ${Number(range.max) + 1} / ${Number(range.max) + 1}`)
        assert.equal(scheduler.pendingCount, 0)
        assert.equal(narration.textContent, before)
        assert.equal(bridge.controller.getSnapshot().step, previous)
        range.dispatchEvent(new window.Event('change'))
        assert.equal(bridge.controller.getSnapshot().stepIndex, Number(range.max))
        assert.notEqual(narration.textContent, before)
      } finally {
        bridge.unmount()
      }
    })
  )

  test('FX-08 Stack và Queue gắn lỗi cho đúng input, trả focus và xóa lỗi khi sửa hoặc reset', () => withFullApp(({ document, window }) => {
    for (const kind of ['stack', 'queue']) {
      SCREENS.find(screen => screen.name === kind).open(document)
      const input = document.getElementById(kind + '-value')
      const status = document.getElementById(input.getAttribute('aria-describedby'))
      const add = document.getElementById(kind + (kind === 'stack' ? '-push' : '-enqueue'))
      input.value = ''
      add.click()
      assert.equal(input.getAttribute('aria-invalid'), 'true')
      assert.ok(document.activeElement === input)
      assert.equal(status.classList.contains('is-error'), true)
      assert.match(status.textContent, /nhập/i)
      input.value = '13'
      input.dispatchEvent(new window.Event('input', { bubbles: true }))
      assert.equal(input.hasAttribute('aria-invalid'), false)
      assert.equal(status.textContent, '')
      add.click()
      assert.equal(status.classList.contains('is-error'), false)
      assert.match(status.textContent, /13/)
      add.click()
      assert.equal(input.hasAttribute('aria-invalid'), true)
      document.getElementById(kind + '-reset').click()
      assert.equal(input.hasAttribute('aria-invalid'), false)
      assert.match(status.textContent, /khôi phục/i)
    }
  }))

  test('FX-09 pointer capture chỉ nhận pointer chủ, nhả cả khi cancel và bỏ SVG không khả nghịch', async () => {
    const window = new Window()
    try {
      const { document } = window
      const canvas = document.createElement('div'), node = document.createElement('span')
      node.className = 'vertex'
      canvas.append(node)
      document.body.append(canvas)
      const positions = []
      let capture, released = 0
      const screen = { inverse: () => ({ a: 2, b: 0, c: 0, d: 2, e: -10, f: -6 }) }
      canvas.getScreenCTM = () => screen
      canvas.setPointerCapture = id => { capture = id }
      canvas.hasPointerCapture = id => capture === id
      canvas.releasePointerCapture = () => { capture = null; released++ }
      const cancel = bindCanvasDrag(canvas, '.vertex', () => ['A', 10, 20], (...point) => positions.push(point))
      const pointer = (target, type, id, x, y) => target.dispatchEvent(new window.PointerEvent(type, {
        pointerId: id, clientX: x, clientY: y, bubbles: true, button: 0,
      }))
      pointer(node, 'pointerdown', 4, 10, 13)
      assert.equal(capture, 4)
      assert.equal(canvas.hasAttribute('data-dragging'), true)
      pointer(canvas, 'pointercancel', 8, 16, 18)
      pointer(canvas, 'pointermove', 8, 16, 18)
      assert.equal(capture, 4)
      assert.deepEqual(positions, [])
      pointer(canvas, 'pointermove', 4, 16, 18)
      assert.deepEqual(positions, [['A', 22, 30]])
      pointer(canvas, 'pointercancel', 4, 16, 18)
      assert.equal(capture, null)
      assert.equal(canvas.hasAttribute('data-dragging'), false)
      pointer(canvas, 'pointermove', 4, 19, 20)
      assert.equal(positions.length, 1)
      pointer(node, 'pointerdown', 6, 10, 13)
      pointer(canvas, 'pointerup', 6, 10, 13)
      cancel()
      assert.equal(released, 2)
      screen.inverse = () => { throw new Error('Singular SVG') }
      pointer(node, 'pointerdown', 7, 10, 13)
      assert.equal(capture, null)
      assert.equal(canvas.hasAttribute('data-dragging'), false)
    } finally {
      await window.happyDOM.close()
    }
  })

  test('FX reconciliation: drawer chỉ gỡ inert mình sở hữu và phục hồi focus khi CSS blur trước breakpoint', () => {
    const media = createFakeMatchMedia(640)
    return withFullApp(({ document }) => {
      const skip = document.querySelector('.skip-link')
      const shell = document.querySelector('.page-shell')
      const open = document.getElementById('sidebar-open')
      const close = document.getElementById('sidebar-collapse')
      skip.setAttribute('inert', '')
      open.click()
      assert.equal(shell.hasAttribute('inert'), true)
      close.click()
      assert.equal(skip.hasAttribute('inert'), true)
      assert.equal(shell.hasAttribute('inert'), false)
      assert.ok(document.activeElement === open)
      open.blur()
      assert.ok(document.activeElement === document.body)
      media.setWidth(768)
      const rail = document.querySelector('.rail-item')
      assert.ok(document.activeElement === rail, 'desktop tiếp nhận focus sau khi trigger mobile biến mất')
      rail.blur()
      media.setWidth(767)
      assert.ok(document.activeElement === open, 'mobile tiếp nhận focus sau khi rail biến mất')
    }, { matchMedia: media.matchMedia })
  })

  test('FX-C CSS dùng cue đã commit, giữ target 44px và báo lỗi bằng viền bên cạnh màu', () => {
    const rules = parseStylesheet(readStyle()).rules
    const rule = part => rules.find(({ selectors }) => selectors.some(selector => selector.includes(part)))
    const has = (rule, property, value) => rule?.declarations.some(entry => entry.property === property && entry.value === value)
    assert.ok(has(rule('[data-playing="true"]'), 'box-shadow', 'inset 0 0 0 2px currentColor'))
    assert.ok(has(rule(':is(.step-tools, .r2-playback, .le-playback) input[type="range"]'), 'min-height', '44px'))
    assert.ok(has(rule('#stack-value, #queue-value'), 'box-shadow', 'inset 0 0 0 1px var(--av-danger)'))
    assert.ok(has(rule('[data-dragging]'), 'cursor', 'grabbing'))
  })

  test('FX-09 đổi route khi Graph đang giữ pointer trả capture và bỏ cue kéo', () => withFullApp(({ document, window }) => {
    SCREENS.find(screen => screen.name === 'graph').open(document)
    const svg = document.getElementById('graph-svg')
    const vertex = svg.querySelector('.graph-vertex')
    let capture
    svg.getScreenCTM = () => ({ inverse: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) })
    svg.setPointerCapture = id => { capture = id }
    svg.hasPointerCapture = id => capture === id
    svg.releasePointerCapture = () => { capture = null }
    vertex.dispatchEvent(new window.PointerEvent('pointerdown', {
      pointerId: 3, clientX: 47, clientY: 61, button: 0, bubbles: true,
    }))
    assert.equal(capture, 3)
    assert.equal(svg.hasAttribute('data-dragging'), true)
    SCREENS.find(screen => screen.name === 'dashboard').open(document)
    assert.equal(capture, null)
    assert.equal(svg.hasAttribute('data-dragging'), false)
  }))

  test('FX reconciliation: heading thuộc nội dung đang xem cả khi drawer ẩn và khi chuyển bài R2', () => {
    const media = createFakeMatchMedia(640)
    return withFullApp(({ document, scheduler }) => {
      const bridge = connectR2Shell(document, { scheduler })
      const headings = () => [...document.querySelectorAll('h1')]
        .filter(heading => !heading.closest('[hidden], [inert]'))
        .map(heading => [heading.closest('main')?.id, heading.textContent.trim()])
      try {
        assert.equal(document.getElementById('sidebar').hasAttribute('inert'), true)
        assert.deepEqual(headings(), [['main-content', 'AlgoVision Lab']])
        document.querySelector('[data-dashboard-open="sorting:bubble"]').click()
        assert.deepEqual(headings(), [['r2-main-content', 'Bubble Sort']])
        assert.equal(document.querySelectorAll('#sidebar').length, 1)
        assert.equal(document.querySelectorAll('.page-shell > .topbar').length, 1)
      } finally {
        bridge.unmount()
      }
    }, { matchMedia: media.matchMedia })
  })
}

// Control transition.
{
  const template = readFileSync(new URL('../public/templates/app.html', import.meta.url), 'utf8')
  const css = readStyle()

  function withStyle(run) {
    const window = new Window()
    try {
      window.document.body.innerHTML = template
      const style = window.document.createElement('style')
      style.textContent = css
      window.document.head.append(style)
      run(window)
    } finally { window.happyDOM.close() }
  }

  for (const id of ['sorting', 'search', 'bst', 'hash-table', 'graph']) {
    test(id + ': enabled/disabled chỉ transition transform, không nội suy nền gây mất contrast', () => {
      withStyle(window => {
        const root = window.document.querySelector('#' + id + '-section')
        assert.ok(root.matches('.adaptive-visualizer'), 'đúng phạm vi Adaptive Visualizer')
        const buttons = [...root.querySelectorAll('.primary-button, .control-button')]
        assert.ok(buttons.length > 0, 'phải kiểm control thật trong template')
        for (const button of buttons) {
          for (const disabled of [false, true, false]) {
            button.disabled = disabled
            const style = window.getComputedStyle(button)
            assert.equal(style.transitionProperty, 'transform', `${button.id}: Adaptive control không được animate background khi đổi disabled`)
          }
        }
      })
    })
  }

  for (const id of ['array', 'stack', 'queue', 'linked-list']) {
    test(id + ': legacy giữ transition nền hiện có, không nhận override Adaptive', () => {
      withStyle(window => {
        const root = window.document.querySelector('#' + id + '-section')
        assert.ok(!root.matches('.adaptive-visualizer'), 'legacy không thuộc phạm vi fix')
        const buttons = [...root.querySelectorAll('.control-button')]
        assert.ok(buttons.length > 0, 'phải kiểm nút legacy thật')
        for (const button of buttons) {
          assert.match(window.getComputedStyle(button).transition, /background-color/, 'legacy giữ animation nền cũ')
          assert.notEqual(window.getComputedStyle(button).transitionProperty, 'transform', 'không rò override sang legacy')
        }
      })
    })
  }
}

test('Tab indicator reacts to batched resize entries and follows the committed tab only', async () => {
  const window = new Window()
  try {
    const { document } = window
    document.body.innerHTML = '<div><button aria-selected="false"></button><button aria-selected="true"></button></div>'
    const group = document.body.firstElementChild
    const [first, selected] = group.children
    Object.defineProperty(group, 'clientWidth', { value: 200 })
    Object.defineProperties(selected, {
      offsetLeft: { value: 13 }, offsetWidth: { value: 77 },
      offsetTop: { value: 42 }, offsetHeight: { value: 44 },
    })
    let notify
    const observed = []
    window.ResizeObserver = class {
      constructor(callback) { notify = callback }
      observe(element) { observed.push(element) }
    }
    assert.ok(watchIndicators([group], 'aria-selected') instanceof window.ResizeObserver)
    assert.deepEqual(observed.map(element => element === group ? 'group' : element === first ? 'first' : 'selected'),
      ['group', 'first', 'selected'])
    notify([{ target: group }, { target: first }, { target: selected }, { target: document.createElement('div') }])
    assert.equal(group.style.getPropertyValue('--fx-tab-x'), '13px')
    assert.equal(group.style.getPropertyValue('--fx-tab-width'), '77px')
    assert.equal(group.style.getPropertyValue('--fx-tab-top'), '84px')
    assert.equal(group.classList.contains('fx-indicator'), true)
  } finally {
    await window.happyDOM.close()
  }
})
