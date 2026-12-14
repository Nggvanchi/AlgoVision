import test from 'node:test'
import assert from 'node:assert/strict'
import { withFullApp } from './helpers/app-dom.js'
import { createFakeMatchMedia } from './helpers/fake-media.js'
import { connectR2Shell } from '../src/lessons/shell.js'
import { createRouteMotion, animateScene } from '../src/motion.js'
import { readFileSync } from 'node:fs'
import { Window } from 'happy-dom'
import { generateAdvancedSortSteps } from '../src/algorithms/advancedSort.js'
import { generateHeapSteps } from '../src/algorithms/heapLessons.js'
import { initTheme } from '../src/theme.js'
import { sceneForStep, renderR2Scene } from '../src/lessons/scene.js'

// Motion.
{
  const pointer = (sidebar, window, type, pointerType = 'mouse') =>
    sidebar.dispatchEvent(new window.PointerEvent(type, { pointerType }))

  const key = (document, value, modifiers = {}) => {
    const event = new document.defaultView.KeyboardEvent('keydown', {
      key: value, bubbles: true, cancelable: true, ...modifiers,
    })
    document.activeElement.dispatchEvent(event)
    return event.defaultPrevented
  }

  test('FX-01 precise hover, keyboard focus, pin and Escape keep desktop non-modal', async () => {
    await withFullApp(({ document, window, sidebar }) => {
      const rail = document.getElementById('sidebar')
      const toggle = document.getElementById('sidebar-collapse')
      const pin = document.getElementById('sidebar-pin')
      const outside = document.getElementById('global-search-open')
      pointer(rail, window, 'pointerenter', 'touch')
      assert.equal(sidebar.isCollapsed(), true)
      pointer(rail, window, 'pointerenter')
      assert.equal(sidebar.isCollapsed(), false)
      assert.equal(rail.hasAttribute('aria-modal'), false)
      assert.ok(outside.closest('[inert]') === null)
      toggle.focus()
      pointer(rail, window, 'pointerleave')
      assert.equal(sidebar.isCollapsed(), false)
      assert.equal(key(document, 'Tab'), false, 'desktop không giữ Tab')
      outside.focus()
      assert.equal(sidebar.isCollapsed(), true)
      pointer(rail, window, 'pointerenter')
      pin.click()
      pointer(rail, window, 'pointerleave')
      assert.equal(sidebar.isCollapsed(), false)
      toggle.focus()
      assert.equal(key(document, 'Escape'), true)
      assert.equal(sidebar.isCollapsed(), true)
      assert.equal(pin.getAttribute('aria-pressed'), 'false')
      assert.equal(document.activeElement.id, 'sidebar-collapse')
    })
  })

  test('FX-01 mobile traps both Tab boundaries and restores focus on each dismissal', async () => {
    const media = createFakeMatchMedia(640)
    await withFullApp(({ document, window, sidebar }) => {
      const rail = document.getElementById('sidebar')
      const opener = document.getElementById('sidebar-open')
      const close = document.getElementById('sidebar-collapse')
      const backdrop = document.querySelector('.sidebar-backdrop')
      const first = rail.querySelector('.nav-item')
      pointer(rail, window, 'pointerenter')
      assert.equal(sidebar.isCollapsed(), true)
      for (const dismiss of [() => key(document, 'Escape'), () => backdrop.click(), () => close.click()]) {
        opener.click()
        assert.equal(document.activeElement.id, close.id)
        assert.equal(opener.getAttribute('aria-expanded'), 'true')
        assert.equal(rail.getAttribute('aria-modal'), 'true')
        assert.equal(document.querySelector('.page-shell').hasAttribute('inert'), true)
        assert.equal(document.querySelector('.skip-link').hasAttribute('inert'), true)
        assert.equal(key(document, 'Tab'), true)
        assert.ok(document.activeElement === first)
        assert.equal(key(document, 'Tab', { shiftKey: true }), true)
        assert.equal(document.activeElement.id, close.id)
        key(document, 'k', { ctrlKey: true })
        assert.equal(document.getElementById('global-search').open, false)
        dismiss()
        assert.equal(document.activeElement.id, opener.id)
        assert.equal(opener.getAttribute('aria-expanded'), 'false')
        assert.equal(rail.hasAttribute('inert'), true)
        assert.equal(rail.hasAttribute('aria-modal'), false)
        assert.equal(document.querySelector('.page-shell').hasAttribute('inert'), false)
        assert.equal(document.querySelector('.skip-link').hasAttribute('inert'), false)
      }
    }, { matchMedia: media.matchMedia })
  })

  test('FX-01 wide touch mode and teardown release modal inert and listeners', async () => {
    const media = createFakeMatchMedia(1200)
    await withFullApp(({ document, sidebar }) => {
      const layout = document.querySelector('.app-layout')
      const rail = document.getElementById('sidebar')
      const opener = document.getElementById('sidebar-open')
      media.setFinePointer(false)
      assert.equal(layout.hasAttribute('data-taskbar-mobile'), true)
      opener.click()
      assert.equal(rail.getAttribute('aria-modal'), 'true')
      sidebar.dispose()
      assert.equal(document.querySelector('.page-shell').hasAttribute('inert'), false)
      assert.equal(media.listenerCount(), 0)
      media.setFinePointer(true)
      opener.click()
      assert.equal(sidebar.isCollapsed(), true)
      assert.ok(document.querySelector('.sidebar-tooltip') === null)
    }, { matchMedia: media.matchMedia })
  })

  test('FX-02 commits routes immediately and cancels interrupted animations while shell nodes stay mounted', async () => {
    await withFullApp(({ document, scheduler }) => {
      const bridge = connectR2Shell(document, { scheduler })
      const byId = id => document.getElementById(id)
      const topbar = document.querySelector('.topbar')
      const rail = byId('sidebar')
      const records = []
      for (const id of ['main-content', 'r2-main-content']) {
        const target = byId(id)
        target.animate = (frames, timing) => {
          assert.ok(target.closest('[hidden]') === null)
          const record = { id, frames, timing, cancelled: false }
          records.push(record)
          return { cancel: () => { record.cancelled = true } }
        }
      }
      try {
        document.querySelector('[data-page="sorting"]').click()
        document.querySelector('[data-algorithm="bubble"]').click()
        assert.equal(bridge.controller.getSnapshot().lesson.topic.id, 'bubble-sort')
        assert.equal(byId('main-content').hidden, true)
        assert.equal(records.at(-1).id, 'r2-main-content')
        assert.equal(records.at(-1).frames[0].transform, 'translateY(8px)')
        assert.equal(records.at(-1).timing.duration, 180)
        document.querySelector('[data-page="dashboard"]').click()
        assert.equal(byId('main-content').hidden, false)
        assert.equal(records.at(-2).cancelled, true)
        assert.equal(records.at(-1).id, 'main-content')
        assert.ok(document.querySelector('.topbar') === topbar)
        assert.equal(document.querySelectorAll('.page-shell header').length, 1, 'một header chung cho các workspace')
        assert.ok(byId('sidebar') === rail)
        assert.equal(scheduler.pendingCount, 0)
      } finally {
        bridge.unmount()
      }
      assert.equal(records.at(-1).cancelled, true)
    })
  })

  test('FX-12 honors both reduced-motion preferences and disposes the active animation', async () => {
    await withFullApp(async ({ document, window }) => {
      const root = document.documentElement
      const media = new window.EventTarget()
      media.matches = false
      window.matchMedia = () => media
      const calls = []
      const content = document.getElementById('main-content')
      content.animate = () => {
        calls.push('start')
        return { cancel: () => calls.push('cancel') }
      }
      const motion = createRouteMotion(document)
      try {
        motion.activate(content)
        media.matches = true
        media.dispatchEvent(new window.Event('change'))
        motion.activate(content)
        assert.deepEqual(calls, ['start', 'cancel'])
        media.matches = false
        motion.activate(content)
        root.setAttribute('data-motion', '')
        await new Promise(resolve => {
          const observer = new window.MutationObserver(() => { observer.disconnect(); resolve() })
          observer.observe(root, { attributes: true })
          root.setAttribute('data-test-motion', '')
        })
        motion.activate(content)
        assert.deepEqual(calls, ['start', 'cancel', 'start', 'cancel'])
        root.removeAttribute('data-motion')
        motion.activate(content)
      } finally {
        motion.dispose()
      }
      assert.deepEqual(calls, ['start', 'cancel', 'start', 'cancel', 'start', 'cancel'])
    })
  })
}

// Advanced.
{
  const stylesheet = readFileSync(new URL('../src/lessons/styles.css', import.meta.url), 'utf8')
  const offset = mark => mark.style.getPropertyValue('--fx-from')

  test('FX-10 Shell Sort motion follows generator IDs and never guesses from duplicate values', async () => {
    const window = new Window()
    try {
      const host = window.document.createElement('div')
      const steps = generateAdvancedSortSteps('shell-sort', [4, 2, 4, 1, 2])
      const key = mark => mark.attrs['data-ordered-key']
      const index = steps.findIndex((step, i) => i > 0 && sceneForStep(step).marks.some(mark => {
        if (!key(mark)?.startsWith('item:')) return false
        const old = sceneForStep(steps[i - 1]).marks.find(item => key(item) === key(mark))
        return old && old.attrs.x !== mark.attrs.x
      }))
      assert.ok(index > 0)
      const [previous, next] = steps.slice(index - 1, index + 1)
      assert.ok(Object.isFrozen(next.items))
      const untouched = JSON.stringify(next)
      renderR2Scene(host, previous)
      const before = host.firstElementChild
      renderR2Scene(host, next, undefined, true)
      const after = host.firstElementChild
      let moved = 0
      for (const mark of after.querySelectorAll('[data-ordered-key^="item:"]')) {
        const old = before.querySelector(`[data-ordered-key="${mark.dataset.orderedKey}"]`)
        if (!old) continue
        const dx = Number(old.getAttribute('x')) - Number(mark.getAttribute('x'))
        const dy = Number(old.getAttribute('y')) - Number(mark.getAttribute('y'))
        assert.equal(offset(mark), dx || dy ? `${dx}px ${dy}px` : '')
        assert.equal(offset(mark.nextElementSibling), offset(mark))
        if (dx || dy) moved += 1
      }
      assert.ok(moved > 0)
      assert.equal(after.hasAttribute('data-fx-frame'), true)
      assert.equal(JSON.stringify(next), untouched)
    } finally { await window.happyDOM.close() }
  })

  test('FX-10 duplicate keys, mismatched coordinate spaces and heap slots use paint-only feedback', async () => {
    const window = new Window()
    try {
      const host = window.document.createElement('div')
      const steps = generateHeapSteps([4, 1, 4, 2], { operation: 'sort' })
      renderR2Scene(host, steps[0])
      renderR2Scene(host, steps[1], undefined, true)
      assert.ok(host.querySelectorAll('[data-ordered-key]').length > 4)
      assert.ok(host.querySelector('[style*="--fx-from"]') === null)
      const svg = window.document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      const sample = (parent, x) => {
        const mark = window.document.createElementNS(svg.namespaceURI, 'rect')
        mark.setAttribute('x', String(x))
        mark.setAttribute('y', '0')
        mark.setAttribute('data-node-id', 'same')
        parent.append(mark)
        return mark
      }
      svg.setAttribute('viewBox', '0 0 20 20')
      const next = svg.cloneNode()
      sample(svg, 2)
      sample(svg, 3)
      const mark = sample(next, 8)
      animateScene(svg, next, {})
      assert.equal(offset(mark), '')
      svg.lastElementChild.remove()
      svg.setAttribute('viewBox', '0 0 50 50')
      animateScene(svg, next, {})
      assert.equal(offset(mark), '')
      assert.equal(next.hasAttribute('data-fx-frame'), true)
    } finally { await window.happyDOM.close() }
  })

  test('FX-12 R2 playback cancels on rapid seek, reset, theme change, route and switching panels', () =>
    withFullApp(({ document, window, scheduler }) => {
      initTheme(document)
      const shell = connectR2Shell(document, { scheduler })
      const $ = selector => document.querySelector(selector)
      const scene = () => $('.r2-scene svg')
      const hasFrame = () => scene().hasAttribute('data-fx-frame')
      try {
        $('[data-dashboard-open="sorting:bubble"]').click()
        $('.r2-next').click()
        assert.equal(hasFrame(), true)
        $('#theme-toggle').click()
        assert.equal(hasFrame(), false)
        $('.r2-next').click()
        $('#motion-toggle').click()
        assert.equal(hasFrame(), false)
        assert.equal(document.documentElement.hasAttribute('data-motion'), true)
        $('#motion-toggle').click()

        const seek = $('.r2-slider')
        $('.r2-play').click()
        scheduler.advance(650)
        assert.equal(hasFrame(), true)
        seek.value = String(shell.controller.getSnapshot().stepIndex + 1)
        seek.dispatchEvent(new window.Event('input'))
        seek.dispatchEvent(new window.Event('change'))
        assert.equal(hasFrame(), false)
        assert.equal(scheduler.pendingCount, 0)
        $('.r2-next').click()
        assert.equal(hasFrame(), true)
        $('.r2-reset').click()
        assert.equal(hasFrame(), false)
        assert.equal(shell.controller.getSnapshot().stepIndex, 0)
        $('.r2-next').click()
        $('#r2-know-tab').click()
        assert.equal(hasFrame(), false)
        assert.equal($('#r2-run-panel').hidden, true)
        $('#r2-run-tab').click()
        $('.r2-next').click()
        $('.r2-custom').click()
        assert.equal(hasFrame(), false)
        assert.equal($('.r2-host').hidden, true)
      } finally { shell.unmount() }
    }))

  test('FX-11 practice repeats hint feedback without adding timers or losing answer/focus state', () =>
    withFullApp(({ document, scheduler }) => {
      const shell = connectR2Shell(document, { scheduler })
      const $ = selector => document.querySelector(selector)
      const feedback = () => $('[data-le-practice-feedback]')
      try {
        $('[data-dashboard-open="sorting:bubble"]').click()
        const snapshot = shell.controller.getSnapshot().step
        $('#r2-know-tab').click()
        $('[data-le-open=practice]').click()
        $('[data-le-hint]').click()
        const hint = feedback().textContent
        const first = feedback().dataset.fxFeedback
        assert.ok(hint.length > 0 && first)
        $('[data-le-hint]').click()
        assert.equal(feedback().textContent, hint)
        assert.notEqual(feedback().dataset.fxFeedback, first)
        $('[data-le-answers] input').click()
        $('[data-le-check]').click()
        assert.match(feedback().dataset.state, /^(success|error)$/)
        assert.ok(document.activeElement === $('[data-le-retry]'))
        $('[data-le-retry]').click()
        assert.ok(document.activeElement === $('[data-le-answers] input'))
        assert.equal(feedback().hasAttribute('data-fx-feedback'), false)
        assert.ok(shell.controller.getSnapshot().step === snapshot)
        assert.equal(scheduler.pendingCount, 0)
      } finally { shell.unmount() }
    }))

  test('FX-11/12 stylesheet gates visual feedback under both reduced-motion policies', () => {
    const fx = stylesheet.slice(stylesheet.indexOf('@media (prefers-reduced-motion: no-preference)'))
    assert.match(fx, /^@media \(prefers-reduced-motion: no-preference\) \{\s*:root:not\(\[data-motion\]\)/)
    assert.match(fx, /@keyframes fx-travel \{ from \{ translate: var\(--fx-from\) \} \}/)
    assert.match(fx, /\[data-le-practice-feedback\]\[data-state\]/)
    assert.match(fx, /\.le-inspector-body > div:last-child li/)
    assert.match(fx, /\[data-le-call-tree\] button/)
    assert.match(fx, /\.le-reference\[open\]/)
    assert.doesNotMatch(fx, /transition:\s*all|animation-delay|pointer-events:\s*none/)
  })
}
