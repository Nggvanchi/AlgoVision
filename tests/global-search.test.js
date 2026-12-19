import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { initLibraryFilter } from '../src/library-filter.js'
import { createFakeScheduler } from './helpers/fake-scheduler.js'

async function withSearch(run, options) {
  const { withFullApp } = await import('./helpers/app-dom.js')
  await withFullApp(({ document, window, scheduler }) => {
    const $ = (selector) => document.querySelector(selector)
    const dialog = $('#global-search')
    const opener = $('#global-search-open')
    const input = $('#global-search-query')
    const events = []
    const pendingCloseEvents = []
    let previousFocus

    // happy-dom không xác minh top layer, inert và default action Escape của trình duyệt.
    // Giả lập ranh giới API native, kể cả close event đến sau khi code đã chuyển focus.
    dialog.showModal = () => {
      assert.equal(dialog.open, false)
      previousFocus = document.activeElement
      dialog.setAttribute('open', '')
    }
    dialog.close = () => {
      assert.equal(dialog.open, true)
      dialog.removeAttribute('open')
      previousFocus.focus()
      pendingCloseEvents.push(() => dialog.dispatchEvent(new window.Event('close')))
    }

    document.addEventListener('algovision:viewchange', (event) => events.push({ ...event.detail }))
    const type = (value, field = input) => {
      field.value = value
      field.dispatchEvent(new window.Event('input', { bubbles: true }))
    }
    const escape = () => {
      if (dialog.dispatchEvent(new window.Event('cancel', { cancelable: true }))) dialog.close()
    }
    const results = () => [...dialog.querySelectorAll('#global-search-results button')]
    const status = () => dialog.querySelector('[role="status"]').textContent
    const flushCloseEvents = () => pendingCloseEvents.splice(0).forEach((dispatch) => dispatch())

    run({ $, document, window, scheduler, dialog, opener, input, events, type, escape, results, status, flushCloseEvents })
  }, options)
}

test('Global Search: dialog và tên trợ năng nằm đúng vị trí trong template', async () => {
  const template = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')
  const main = template.slice(template.indexOf('<main '), template.indexOf('</main>'))
  const topbar = template.slice(template.indexOf('<header class="topbar">'), template.indexOf('</header>'))
  assert.ok(template.indexOf('</header>') < template.indexOf('<main '))
  assert.match(topbar, /<div class="topbar-actions">[\s\S]*<button[^>]+id="global-search-open"[^>]+aria-label="Tìm chủ đề Ctrl\+K"[^>]+aria-haspopup="dialog"[^>]+aria-controls="global-search"[^>]+aria-keyshortcuts="Control\+K Meta\+K"/u)
  assert.match(main, /id="library-search"[\s\S]*<dialog id="global-search" aria-labelledby="global-search-title">/u)
  const dialog = main.match(/<dialog id="global-search"[\s\S]*?<\/dialog>/u)[0]
  assert.match(dialog, /id="global-search-title"><strong>Tìm chủ đề<\/strong>/u)
  assert.match(dialog, /<input[^>]+id="global-search-query"[^>]+aria-labelledby="global-search-title"/u)
  assert.match(dialog, /<kbd>↑<\/kbd> <kbd>↓<\/kbd> Chọn <kbd>Enter<\/kbd> Mở <kbd>Esc<\/kbd> Đóng/u)
  assert.equal([...dialog.matchAll(/role="status"/gu)].length, 1)
})

const destinations = [
  ...['array', 'static-array', 'dynamic-array', 'matrix', 'stack', 'queue', 'linked-list', 'bst', 'hash-table', 'graph'].map((id) => ({
    selector: `[data-structure-target="${id}"]`, page: 'structures', topic: `structure:${id}`, section: `#${id}-section`,
  })),
  ...['circular-queue', 'deque', 'priority-queue', 'doubly-linked-list', 'circular-linked-list', 'binary-heap', 'avl-tree', 'trie', 'red-black-tree', 'hash-table-expansion'].map(id => ({
    selector: `[data-structure-target="${id}"]`, page: 'structures', topic: `structure:${id}`,
  })),
  ...['bubble', 'selection', 'insertion'].map((id) => ({
    selector: `[data-algorithm="${id}"]`, page: 'sorting', topic: `sorting:${id}`, section: '#sorting-section',
  })),
  ...['merge', 'quick', 'heap', 'counting', 'radix', 'shell'].map((id) => ({
    selector: `[data-av2-sort="${id}"]`, page: 'sorting', topic: `sorting:${id}`, section: '#sorting-section',
  })),
  ...['linear', 'binary'].map((id) => ({
    selector: `[data-search-algorithm="${id}"]`, page: 'searching', topic: `searching:${id}`, section: '#search-section', search: id,
  })),
  ...['jump', 'interpolation', 'exponential'].map((id) => ({
    selector: `[data-av2-search="${id}"]`, page: 'searching', topic: `searching:${id}`, section: '#search-section',
  })),
  ...['bfs', 'dfs'].map((id) => ({
    selector: `[data-dashboard-open="structure:graph:${id}"]`, page: 'structures', topic: 'structure:graph', section: '#graph-section', operation: id,
  })),
  ...['dijkstra', 'prim', 'kruskal', 'topological-sort', 'bellman-ford', 'floyd-warshall'].map(id => ({
    selector: `[data-dashboard-open="weighted:${id}"]`, page: 'algorithms', topic: `weighted:${id}`,
  })),
]

test('Global Search: each catalog destination opens exactly once', async () => {
  await withSearch(({ $, document, scheduler, dialog, opener, events, type, results, flushCloseEvents }) => {
    for (const { selector, page, topic, section, operation, search } of destinations) {
      const route = operation ?? topic
      assert.equal($('#dashboard-section').hidden, false, route)
      assert.equal(dialog.open, false, route)
      assert.equal(scheduler.pendingCount, 0, route)
      const cards = [...document.querySelectorAll('#structure-panel [data-category], #algorithm-panel [data-category]')]
      assert.equal(cards.length, destinations.length)
      const selectedCards = cards.filter((card) => card.matches(selector))
      assert.equal(selectedCards.length, 1)
      const title = selectedCards[0].querySelector('h4, .structure-card-title').textContent.trim()

      opener.click()
      type(title)
      const matches = results().filter((button) => button.textContent === title)
      assert.equal(matches.length, 1)
      assert.equal(matches[0].type, 'button')
      assert.deepEqual(events, [])
      matches[0].click()

      assert.deepEqual(events, [{ page, topic }], route)
      if (section) assert.equal($(section).hidden, false)
      else {
        assert.equal($('#structure-library').hidden, true)
        assert.equal(document.title, title + ' - AlgoVision Lab')
      }
      assert.equal(dialog.open, false)
      flushCloseEvents()
      assert.ok(document.activeElement === $('#main-content'), 'Focus phải chuyển về nội dung chính')
      if (operation) assert.equal($('#graph-operation').value, operation)
      if (search) {
        assert.equal($('#search-algorithm').value, search)
        assert.equal($('#search-step-slider').disabled, true, 'chỉ sinh trace khi người dùng chạy hoặc tiến bước')
        assert.equal($(section).querySelector('[data-step-label]').textContent, 'Bước 0/0')
        assert.equal(scheduler.pendingCount, 0)
      }
      $('.nav-item[data-page="dashboard"]').click()
      assert.deepEqual(events.slice(1), [{ page: 'dashboard', topic: null }], route)
      events.length = 0
    }
  })
})

test('Global Search: chuẩn hóa query, khớp mô tả, báo rỗng và giữ query khi mở lại', async () => {
  await withSearch(({ document, dialog, opener, input, events, type, escape, results, status, flushCloseEvents }) => {
    assert.equal(dialog.open, false)
    opener.click()
    assert.equal(dialog.open, true)
    assert.equal(document.activeElement, input)
    opener.click()
    type('  \t  ')
    assert.deepEqual(results(), [])
    assert.equal(status(), '')
    type('  KHOANG   CACH NGAN NHAT  ')
    assert.deepEqual(results().map((button) => button.textContent), ['Duyệt đồ thị BFS'])
    assert.equal(status(), '1 kết quả')
    type('<img src=x>')
    assert.deepEqual(results(), [])
    assert.equal(status(), 'Không tìm thấy kết quả')
    assert.ok(dialog.querySelector('img') === null, 'Query không được tạo phần tử HTML')

    escape()
    flushCloseEvents()
    assert.equal(dialog.open, false)
    assert.equal(document.activeElement, opener)
    opener.click()
    assert.equal(input.value, '<img src=x>')
    assert.equal(status(), 'Không tìm thấy kết quả')
    dialog.querySelector('#global-search-close').click()
    flushCloseEvents()
    assert.equal(dialog.open, false)
    assert.equal(document.activeElement, opener)
    assert.deepEqual(events, [])
  })
})

test('Global Search: query và chip Library giữ riêng trong lúc mở và tìm', async () => {
  await withSearch(({ $, document, opener, input, type, escape, results, events }) => {
    const libraryScheduler = createFakeScheduler()
    initLibraryFilter(document, { scheduler: libraryScheduler })
    $('.nav-item[data-page="structures"]').click()
    const libraryInput = $('#library-search')
    const chip = $('[data-tab="structures"] [data-category-filter="graph"]')
    chip.click()
    type('graph', libraryInput)
    events.length = 0
    const visibleCards = () => document.querySelectorAll('#structure-panel [data-category]:not([hidden])').length
    assert.equal(visibleCards(), 1)

    opener.click()
    assert.equal(input.value, '')
    type('  chèn   NÚT ')
    assert.equal(libraryInput.value, 'graph')
    assert.equal(chip.getAttribute('aria-pressed'), 'true')
    assert.equal(visibleCards(), 1)
    type('LIFO')
    assert.ok(results().some((button) => button.textContent === 'Stack'), 'thẻ bị Library lọc vẫn ở catalog')
    escape()
    libraryScheduler.advance(275)
    assert.equal($('.library-announcement').textContent, 'Hiển thị 1 mục')
    assert.deepEqual(events, [])
  })
})

test('Global Search: mở, gõ và Escape qua nhiều tick BFS giữ nguyên autoplay', async () => {
  await withSearch(({ $, document, scheduler, opener, events, type, escape }) => {
    $('[data-dashboard-open="structure:graph:bfs"]').click()
    $('#graph-apply').click()
    $('#graph-run').click()
    const slider = $('#graph-step-slider')
    const counter = $('#graph-reads')
    const step = () => Number(slider.value)
    const tick = () => scheduler.advance(scheduler.scheduledDelays.at(-1))
    const max = slider.max
    for (let count = 0; Number(counter.textContent) === 0 && count < 12 && scheduler.pendingCount; count++) tick()
    const before = { step: step(), reads: Number(counter.textContent), cancels: scheduler.cancelCount }
    assert.ok(before.step > 0 && before.reads > 0)
    assert.equal(scheduler.pendingCount, 1)
    events.length = 0

    opener.click()
    type('DFS')
    assert.equal(step(), before.step)
    assert.equal(Number(counter.textContent), before.reads)
    tick()
    const during = step()
    assert.equal(during, before.step + 1)
    escape()
    assert.equal(document.activeElement, opener)
    tick()
    assert.equal(step(), during + 1)
    assert.equal(slider.max, max)
    assert.ok(Number(counter.textContent) >= before.reads)
    assert.equal($('#graph-operation').value, 'bfs')
    assert.equal(scheduler.cancelCount, before.cancels)
    assert.deepEqual(events, [])
  })
})

test('Global Search: giữ guard inert và mở dialog sau khi main hết inert', async () => {
  await withSearch(({ $, window, dialog, opener, events }) => {
    $('#main-content').setAttribute('inert', '')
    assert.equal($('#main-content').hasAttribute('inert'), true)
    opener.dispatchEvent(new window.Event('click', { bubbles: true }))
    assert.equal(dialog.open, false)
    $('#main-content').removeAttribute('inert')
    assert.equal($('#main-content').hasAttribute('inert'), false)
    opener.click()
    assert.equal(dialog.open, true)
    assert.deepEqual(events, [])
  })
})

test('Palette: Ctrl/Cmd+K chỉ chặn mặc định khi mở, trả focus về nút gọi', async () => {
  await withSearch(({ $, document, window, dialog, input, escape, flushCloseEvents, events }) => {
    function key(node, options) {
      const event = new window.KeyboardEvent('keydown', { key: 'k', bubbles: true, cancelable: true, ...options })
      node.dispatchEvent(event)
      return event.defaultPrevented
    }
    const trigger = $('#theme-toggle')
    trigger.focus()
    assert.equal(key(trigger, { ctrlKey: true }), true)
    assert.ok(document.activeElement === input)
    assert.equal(key(input, { metaKey: true }), false)
    escape()
    flushCloseEvents()
    assert.ok(document.activeElement === trigger)
    const other = document.createElement('dialog')
    document.body.append(other)
    other.setAttribute('open', '')
    assert.equal(key(trigger, { ctrlKey: true }), false)
    other.remove()
    const editable = document.createElement('div')
    const child = document.createElement('span')
    editable.setAttribute('contenteditable', '')
    editable.append(child)
    document.body.append(editable)
    assert.equal(key(child, { ctrlKey: true }), false)
    assert.equal(key($('#library-search'), { ctrlKey: true }), false)
    $('#main-content').setAttribute('inert', '')
    assert.equal(key(trigger, { metaKey: true }), false)
    $('#main-content').removeAttribute('inert')
    assert.equal(dialog.open, false)
    assert.equal(key(trigger, { metaKey: true }), true)
    escape()
    assert.deepEqual(events, [])
  })
})

test('Palette: ArrowUp/Down giới hạn trong kết quả, Enter trên nút dùng activation native', async () => {
  await withSearch(({ $, document, window, dialog, opener, input, type, results, events, flushCloseEvents }) => {
    const key = (node, value) => node.dispatchEvent(new window.KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }))
    opener.click()
    key(input, 'ArrowDown')
    assert.ok(document.activeElement === input)
    type('sort')
    const matches = results()
    assert.ok(matches.length > 1)
    key(input, 'ArrowDown')
    assert.ok(document.activeElement === matches[0])
    key(matches[0], 'ArrowUp')
    assert.ok(document.activeElement === input)
    matches.at(-1).focus()
    key(matches.at(-1), 'ArrowDown')
    assert.ok(document.activeElement === matches.at(-1))
    assert.equal(key(matches.at(-1), 'Enter'), true)
    assert.deepEqual(events, [])
    matches.at(-1).click()
    flushCloseEvents()
    assert.equal(events.length, 1)
    assert.ok(document.activeElement === $('#main-content'))
    opener.click()
    type('bfs')
    assert.equal(key(input, 'Enter'), false)
    flushCloseEvents()
    assert.equal(events.length, 2)
    assert.equal(dialog.open, false)
    assert.equal($('#graph-operation').value, 'bfs')
    assert.ok(document.activeElement === $('#main-content'))
  })
})

test('FX-B palette dismisses outside clicks, preserves internal clicks and returns focus', async () => {
  await withSearch(({ $, dialog, opener, document, window, input, type, results }) => {
    dialog.getBoundingClientRect = () => ({ left: 20, right: 240, top: 40, bottom: 300 })
    opener.click()
    assert.ok(document.activeElement === input)
    type('graph')
    const firstState = $('#global-search-results').dataset.fxFeedback
    type('queue')
    assert.notEqual($('#global-search-results').dataset.fxFeedback, firstState)
    assert.ok(results()[0].textContent.includes('Queue'))
    dialog.dispatchEvent(new window.MouseEvent('click', { bubbles: true, clientX: 40, clientY: 200 }))
    assert.equal(dialog.open, true)
    dialog.dispatchEvent(new window.MouseEvent('click', { bubbles: true, clientX: 10, clientY: 200 }))
    assert.equal(dialog.open, false)
    assert.ok(document.activeElement === opener)
  })
})
