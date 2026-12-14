import test from 'node:test'
import assert from 'node:assert/strict'
import { connectR2Shell } from '../src/lessons/shell.js'
import { withFullApp } from './helpers/app-dom.js'

// Ordered ui.
{
  const withOrdered = run => withFullApp(({ document, window, scheduler }) => {
    const bridge = connectR2Shell(document, { scheduler })
    const $ = selector => document.querySelector(selector)
    const click = selector => $(selector).click()
    const form = $('.av2-ordered-input')
    const fields = form.elements
    const change = (field, value) => {
      field.value = value
      field.dispatchEvent(new window.Event('change', { bubbles: true }))
    }
    const end = () => {
      const slider = $('.r2-slider')
      slider.value = slider.max
      slider.dispatchEvent(new window.Event('input'))
    }
    try { run({ $, click, fields, change, end, window, scheduler, document, form, snapshot: bridge.controller.getSnapshot }) }
    finally { bridge.unmount() }
  })

  test('New topics open through real navigation surfaces and keep reference metadata separate', () => withOrdered(({ $, click, snapshot, window }) => {
    click('[data-dashboard-open="structure:binary-heap"]')
    assert.equal(snapshot().lesson.topic.route, '/structures/binary-heap')
    assert(!Object.hasOwn(snapshot().lesson.topic, 'pdfPages'))
    click('.nav-item[data-page=structures]')
    click('[data-structure-nav=avl-tree]')
    assert.equal(snapshot().lesson.topic.id, 'avl-tree')
    click('.nav-item[data-page=sorting]')
    click('[data-av2-sort=heap]')
    assert.equal(snapshot().lesson.topic.id, 'heap-sort')
    click('#global-search-open')
    const query = $('#global-search-query')
    query.value = 'Binary Heap'
    query.dispatchEvent(new window.Event('input'))
    click('#global-search-results button')
    assert.equal(snapshot().lesson.topic.id, 'binary-heap')
    click('#r2-know-tab')
    assert.match($('#r2-know-panel').textContent, /O\(log n\)/)
    click('#r2-run-tab')
    click('[data-dashboard-open="structure:bst"]')
    assert.equal(snapshot().lesson.topic.id, 'bst')
    assert.equal($('.av2-ordered-input').hidden, true)
  }))

  test('Binary Heap synchronizes selection and focus, then cancels playback on a rapid mode change', () => withOrdered(({ $, click, fields, change, end, window, scheduler, document, snapshot }) => {
    click('[data-dashboard-open="structure:binary-heap"]')
    end()
    const scene = $('.r2-scene')
    const node = scene.querySelector('[data-ordered-key="1"]')
    node.dispatchEvent(new window.Event('click', { bubbles: true }))
    assert.equal(scene.querySelectorAll('[data-ordered-key="1"][data-ordered-selected]').length, 2)
    assert(document.activeElement === scene)
    scene.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
    assert.equal(scene.querySelectorAll('[data-ordered-key="0"][data-ordered-selected]').length, 2)
    assert.match($('[data-ordered-selection]').textContent, /Parent ∅ · Left 1 · Right 2/)
    change(fields.orderedMode, 'max')
    click('.r2-play')
    assert.equal(scheduler.pendingCount, 1)
    change(fields.orderedMode, 'min')
    assert.equal(scheduler.pendingCount, 0)
    assert.match($('#av2-ordered-feedback').textContent, /Min Heap/)
    end()
    change(fields.orderedOperation, 'extract')
    click('[value=ordered-run]')
    end()
    assert.equal(snapshot().step.result, 8)
    fields.orderedReset.click()
    end()
    assert.equal(snapshot().step.values.length, 6)
  }))

  test('Heap Sort accepts empty/custom arrays and focuses invalid input, AVL rotates and preserves state on reset', () => withOrdered(({ $, click, fields, change, end, document, snapshot }) => {
    click('[data-dashboard-open="sorting:heap"]')
    fields.orderedSeed.value = '1,,2'
    click('[value=ordered-build]')
    assert.equal(fields.orderedSeed.getAttribute('aria-invalid'), 'true')
    assert(document.activeElement === fields.orderedSeed)
    fields.orderedSeed.value = ''
    click('[value=ordered-build]')
    end()
    assert.deepEqual(snapshot().step.values, [])
    fields.orderedSeed.value = '-5, 4, -5, 2'
    click('[value=ordered-build]')
    end()
    assert.deepEqual(snapshot().step.values, [-5, -5, 2, 4])
    click('[data-dashboard-open="structure:avl-tree"]')
    fields.orderedSeed.value = '30, 10, 20'
    click('[value=ordered-build]')
    assert(snapshot().lesson.steps.some(step => step.rotation === 'LR' && !step.balanced))
    end()
    assert.equal(snapshot().step.avl.root.value, 20)
    change(fields.orderedOperation, 'delete')
    fields.orderedValue.value = '30'
    click('[value=ordered-run]')
    end()
    assert.equal(snapshot().step.avl.root.right, null)
    fields.orderedReset.click()
    end()
    assert.equal(snapshot().step.avl.root.right.value, 30)
    assert.match($('#av2-ordered-feedback').textContent, /khôi phục/)
  }))

  test('All three deep links restore the correct topic through hash navigation', async () => {
    await withFullApp(({ document, window, scheduler }) => {
      const bridge = connectR2Shell(document, { scheduler })
      try {
        for (const [id, path] of [
          ['avl-tree', '/structures/avl-tree'],
          ['heap-sort', '/algorithms/heap-sort'],
          ['binary-heap', '/structures/binary-heap'],
        ]) {
          window.location.hash = '#' + path
          window.dispatchEvent(new window.Event('hashchange'))
          assert.equal(bridge.controller.getSnapshot().lesson.topic.id, id)
          assert.equal(document.querySelector('.r2-host').hidden, false)
        }
      } finally { bridge.unmount() }
    }, { url: 'https://example.test/' })
  })
}

// Trie red black ui.
{
  const withTrees = run => withFullApp(({ document, window, scheduler }) => {
    const bridge = connectR2Shell(document, { scheduler })
    const $ = selector => document.querySelector(selector)
    const click = selector => $(selector).click()
    const fields = $('.av2-ordered-input').elements
    const key = (element, value) => element.dispatchEvent(new window.KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }))
    const set = (field, value, event = 'input') => {
      field.value = value
      field.dispatchEvent(new window.Event(event, { bubbles: true }))
    }
    const end = () => set($('.r2-slider'), $('.r2-slider').max)
    try { run({ $, click, fields, key, set, end, window, document, scheduler, snapshot: bridge.controller.getSnapshot }) }
    finally { bridge.unmount() }
  }, { url: 'https://example.test/' })

  test('AV2-G topics open from Dashboard, Library, Sidebar, Global Search and deep links', () => withTrees(({ $, click, set, window, snapshot }) => {
    click('[data-dashboard-open="structure:trie"]')
    assert.equal(snapshot().lesson.topic.id, 'trie')
    assert.equal(snapshot().lesson.topic.pdfPages, undefined)
    click('#r2-know-tab')
    assert.match($('#r2-know-panel').textContent, /Starts With/)
    click('.nav-item[data-page=structures]')
    click('[data-structure-target=red-black-tree]')
    assert.equal(snapshot().lesson.topic.id, 'red-black-tree')
    assert.equal(snapshot().lesson.topic.pdfPages, undefined)
    click('[data-structure-nav=trie]')
    assert.equal(snapshot().lesson.topic.id, 'trie')
    click('#global-search-open')
    set($('#global-search-query'), 'Red-Black Tree')
    click('#global-search-results button')
    assert.equal(snapshot().lesson.topic.id, 'red-black-tree')
    for (const id of ['trie', 'red-black-tree']) {
      window.location.hash = '#/structures/' + id
      window.dispatchEvent(new window.Event('hashchange'))
      assert.equal(snapshot().lesson.topic.id, id)
    }
  }))

  test('Trie live suggestions, validation, keyboard selection and reset use real template controls', () => withTrees(({ $, click, fields, key, set, end, document, snapshot }) => {
    click('[data-dashboard-open="structure:trie"]')
    set(fields.orderedSeed, 'an, ant, ante, ask')
    click('[value=ordered-build]')
    set(fields.orderedOperation, 'autocomplete', 'change')
    set(fields.orderedValue, 'an')
    assert.match($('[data-ordered-hints]').textContent, /an, ant, ante/)
    key(fields.orderedValue, 'Enter')
    end()
    assert.deepEqual(snapshot().step.suggestions, ['an', 'ant', 'ante'])
    key($('.r2-scene'), 'Home')
    assert.match($('[data-ordered-selection]').textContent, /Gốc Trie/)
    const branch = $('.r2-scene [data-ordered-label^="Nhánh an ·"]')
    branch.dispatchEvent(new document.defaultView.Event('click', { bubbles: true }))
    assert.match($('[data-ordered-selection]').textContent, /Nhánh an .*kết thúc từ/)
    set(fields.orderedValue, 'an1')
    click('[value=ordered-run]')
    assert.equal(fields.orderedValue.getAttribute('aria-invalid'), 'true')
    assert(document.activeElement === fields.orderedValue)
    assert.equal($('[data-ordered-hints]').textContent, '')
    fields.orderedReset.click()
    assert.equal(snapshot().step.trie.size, 4)
    assert.equal(fields.orderedValue.value, '')
  }))

  test('Red-black rapidly replaces playback using the committed tree and retains speed and seek', () => withTrees(({ $, click, fields, set, end, scheduler, snapshot }) => {
    click('[data-dashboard-open="structure:red-black-tree"]')
    set(fields.orderedSeed, '30, 10')
    click('[value=ordered-build]')
    set(fields.orderedOperation, 'insert', 'change')
    set(fields.orderedValue, '20')
    click('[value=ordered-run]')
    set($('.r2-speed'), '2', 'change')
    click('.r2-play')
    assert.equal(scheduler.pendingCount, 1)
    const pending = snapshot().lesson.steps.findIndex(step => step.rotation === 'left')
    set($('.r2-slider'), String(pending))
    assert.equal(snapshot().step.rotation, 'left')
    set(fields.orderedValue, '5')
    click('[value=ordered-run]')
    assert.equal(scheduler.pendingCount, 0)
    end()
    assert.deepEqual(Object.values(snapshot().step.redBlack.nodes).map(node => node.value).sort((a, b) => a - b), [5, 10, 30])
    assert.equal($('.r2-speed').value, '2')
    assert.match($('.r2-scene').textContent, /R = đỏ · B = đen · mọi NIL = B/)
    fields.orderedReset.click()
    assert.equal(Object.keys(snapshot().step.redBlack.nodes).length, 2)
  }))
}
