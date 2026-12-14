import test from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'
import { connectR2Shell } from '../src/lessons/shell.js'
import { initNavigation } from '../src/navigation.js'
import { isShown, template, withFullApp } from './helpers/app-dom.js'

// Linked list ui.
{
  test('Linked list cards, Sidebar, search and native hash open the same lessons', async () => {
    await withFullApp(({ document, scheduler, window }) => {
      const bridge = connectR2Shell(document, { scheduler })
      const $ = selector => document.querySelector(selector)
      const topic = () => bridge.controller.getSnapshot().lesson.topic.id
      try {
        $('[data-dashboard-open="structure:doubly-linked-list"]').click()
        assert.equal(topic(), 'doubly-linked-list')
        assert.equal($('.r2-title').textContent, 'Doubly Linked List')
        $('.nav-item[data-page=structures]').click()
        $('[data-structure-target=circular-linked-list]').click()
        assert.equal(topic(), 'circular-linked-list')
        $('.nav-item[data-page=structures]').click()
        $('[data-structure-nav=doubly-linked-list]').click()
        assert.equal(topic(), 'doubly-linked-list')
        $('#global-search-open').click()
        const search = $('#global-search input')
        search.value = 'circular singly'
        search.dispatchEvent(new window.Event('input'))
        $('#global-search-results button').click()
        assert.equal(topic(), 'circular-linked-list')
        assert.deepEqual([...document.querySelectorAll('main')].filter(isShown).map(node => node.id), ['r2-main-content'])
        $('#r2-know-tab').click()
        assert.match($('#r2-know-panel').textContent, /TAIL.next trỏ về HEAD/)
        $('#r2-know-tab').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
        assert(document.activeElement === $('#r2-run-tab'))
      } finally { bridge.unmount() }
    })
    for (const id of ['doubly-linked-list', 'circular-linked-list']) {
      const window = new Window({ url: `https://example.test/#/structures/${id}` })
      const { document } = window
      document.body.innerHTML = template
      const start = initNavigation(document)
      const bridge = connectR2Shell(document)
      try {
        start()
        assert.equal(bridge.controller.getSnapshot().lesson.topic.id, id)
      } finally {
        bridge.unmount()
        await window.happyDOM.close()
      }
    }
  })

  test('List input, node selection, repeated edits, seek and reset use the displayed snapshot', async () => {
    await withFullApp(({ document, window, scheduler }) => {
      const bridge = connectR2Shell(document, { scheduler })
      const { getSnapshot } = bridge.controller
      const $ = selector => document.querySelector(selector)
      try {
        $('[data-dashboard-open="structure:circular-linked-list"]').click()
        const form = $('.av2-input'), listInput = $('#av2-array')
        const operation = form.elements.operation, value = form.elements.value, index = form.elements.index
        const data = () => getSnapshot().step.list.nodes.map(node => node.value)
        const choose = name => {
          operation.value = name
          operation.dispatchEvent(new window.Event('change'))
        }
        const seekEnd = () => {
          const slider = $('.r2-slider')
          slider.value = slider.max
          slider.dispatchEvent(new window.Event('input'))
        }
        const apply = () => form.querySelector('[value=operation]').click()
        assert.equal(operation.options[1].hidden, true)
        listInput.value = ''
        form.querySelector('button[type=submit]').click()
        assert.deepEqual(data(), [])
        choose('delete-front')
        const empty = getSnapshot().lesson
        apply()
        assert.equal(getSnapshot().lesson, empty)
        assert.match($('#av2-input-feedback').textContent, /ngoài danh sách/)
        listInput.value = ' 7, -2, 7 '
        form.querySelector('button[type=submit]').click()
        assert.deepEqual(data(), [7, -2, 7])
        choose('insert-at')
        $('[data-node-id="1"]').dispatchEvent(new window.Event('click', { bubbles: true }))
        assert.equal(index.value, '1')
        assert(document.activeElement === index)
        value.value = '4'
        index.value = '8'
        apply()
        assert.equal(index.getAttribute('aria-invalid'), 'true')
        index.value = '1'
        apply()
        $('.r2-play').click()
        assert.equal(scheduler.pendingCount, 1)
        choose('delete-back')
        apply()
        assert.equal(scheduler.pendingCount, 0)
        assert.deepEqual(data(), [7, -2, 7])
        seekEnd()
        assert.deepEqual(data(), [7, -2])
        assert.equal(getSnapshot().step.list.nodes.at(-1).next, getSnapshot().step.list.head)
        assert.match($('.r2-scene svg').getAttribute('aria-label'), /TAIL.next → HEAD/)
        form.elements.resetList.click()
        assert.deepEqual(data(), [7, -2, 7])
        $('.av2-input > button[type=button]').click()
        assert.deepEqual(data(), [10, 20, 30])
        $('.nav-item[data-page=structures]').click()
        $('[data-structure-nav=doubly-linked-list]').click()
        assert.equal(operation.options[1].hidden, false)
        choose('backward')
        apply()
        $('.r2-speed').value = '4'
        $('.r2-play').click()
        assert.equal(scheduler.scheduledDelays.at(-1), 162.5)
        scheduler.advance(162.5)
        assert.equal(getSnapshot().step.active, 2)
      } finally { bridge.unmount() }
    })
  })
}

// Queue ui.
{
  const withQueues = callback => withFullApp(({ document, window, scheduler }) => {
    const bridge = connectR2Shell(document, { scheduler })
    const $ = selector => document.querySelector(selector)
    const open = id => $(`[data-dashboard-open="structure:${id}"]`).click()
    const snapshot = bridge.controller.getSnapshot
    const form = $('.av2-queue-input')
    const fields = form.elements
    const select = operation => {
      fields.operation.value = operation
      fields.operation.dispatchEvent(new window.Event('change', { bubbles: true }))
    }
    const seek = index => {
      const slider = $('.r2-slider')
      slider.value = index === 'last' ? slider.max : String(index)
      slider.dispatchEvent(new window.Event('input'))
    }
    try { callback({ $, open, snapshot, form, fields, select, seek, window, scheduler, document }) }
    finally { bridge.unmount() }
  })

  test('All queue routes appear through Dashboard, Library, Sidebar and global search', async () => {
    await withQueues(({ $, open, snapshot, window, form }) => {
      open('deque')
      assert.equal(snapshot().lesson.topic.route, '/structures/deque')
      $('.nav-item[data-page=structures]').click()
      $('[data-structure-target=circular-queue]').click()
      assert.equal(snapshot().lesson.topic.id, 'circular-queue')
      $('.nav-item[data-page=structures]').click()
      $('[data-structure-nav=priority-queue]').click()
      assert.equal(snapshot().lesson.topic.id, 'priority-queue')
      $('#global-search-open').click()
      const query = $('#global-search input')
      query.value = 'circular queue'
      query.dispatchEvent(new window.Event('input'))
      $('#global-search-results button').click()
      assert.equal(snapshot().lesson.topic.id, 'circular-queue')
      assert.equal(form.hidden, false)
      $('#r2-know-tab').click()
      assert.match($('#r2-know-panel').textContent, /Capacity/)
      $('#r2-run-tab').click()
      open('doubly-linked-list')
      assert.equal(form.hidden, true)
    })
  })

  test('Circular Queue shows capacity feedback, position changes, keyboard selection and interrupted traces', async () => {
    await withQueues(({ $, open, snapshot, form, fields, select, seek, document, window, scheduler }) => {
      open('circular-queue')
      const load = () => form.querySelector('[value=load]').click()
      const operate = () => form.querySelector('[value=operate]').click()
      fields.capacity.value = '0'
      load()
      assert.equal(fields.capacity.getAttribute('aria-invalid'), 'true')
      assert(document.activeElement === fields.capacity)
      fields.capacity.value = '2'
      fields.seed.value = '8, 9'
      load()
      select('enqueue')
      fields.value.value = '7'
      operate()
      assert.match($('#av2-queue-feedback').textContent, /đầy/)
      assert.equal(snapshot().step.queue.size, 2)
      select('dequeue')
      operate()
      $('.r2-speed').value = '4'
      $('.r2-play').click()
      assert.equal(scheduler.scheduledDelays.at(-1), 162.5)
      seek('last')
      assert.equal(scheduler.pendingCount, 0)
      select('enqueue')
      operate()
      seek(2)
      assert.equal(snapshot().step.indices[0], 0)
      seek('last')
      assert.deepEqual(snapshot().step.queue.slots, [7, 9])
      const scene = $('.r2-scene')
      scene.focus()
      scene.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
      assert.match(form.querySelector('[data-queue-result]').textContent, /Ô 0: 7/)
      scene.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      assert.match(form.querySelector('[data-queue-result]').textContent, /Ô 1: 9/)
      fields.resetQueue.click()
      assert.deepEqual(snapshot().step.queue.slots, [8, 9])
    })
  })

  test('Priority Queue validates and exposes stable ordering, and Deque shows both endpoints', async () => {
    await withQueues(({ $, open, snapshot, form, fields, select, seek }) => {
      open('priority-queue')
      const operate = () => form.querySelector('[value=operate]').click()
      select('enqueue')
      fields.value.value = '5'
      operate()
      assert.equal(fields.priority.getAttribute('aria-invalid'), 'true')
      fields.priority.value = '1'
      operate()
      seek('last')
      select('dequeue')
      operate()
      seek('last')
      assert.equal(snapshot().step.result.value, 20)
      operate()
      seek('last')
      assert.equal(snapshot().step.result.value, 5)
      assert.match(form.querySelector('[data-queue-result]').textContent, /ưu tiên 1/)
      open('deque')
      assert.deepEqual([...fields.operation.options].map(option => option.value), ['push-front', 'push-back', 'pop-front', 'pop-back', 'peek-front', 'peek-back'])
      select('pop-back')
      operate()
      seek('last')
      assert.equal(snapshot().step.result, 30)
      assert.match($('.r2-scene svg').getAttribute('aria-label'), /Front = 0 · Rear = 1/)
    })
  })
}
