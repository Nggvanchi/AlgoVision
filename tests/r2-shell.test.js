import test from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'
import { mountR2Shell } from '../src/lessons/shell.js'
import { createFakeScheduler } from './helpers/fake-scheduler.js'

test('Mount real sample shell and preserve trace across keyboard tab changes', async () => {
  const window = new Window(), document = window.document, scheduler = createFakeScheduler()
  let shell
  try {
    shell = mountR2Shell(document.body, { initialTopic:'bubble-sort', scheduler })
    assert.equal(document.querySelectorAll('.r2-topic-menu button').length,17)
    assert.equal(document.querySelector('.r2-title').textContent,'Bubble Sort')
    assert.equal(document.querySelector('.r2-step-count').textContent,'Bước 3 / 44')
    const speed = document.querySelector('.r2-speed')
    assert.deepEqual([...speed.options].map(option => option.value), ['0.5','1','2','4'])
    speed.value = '2'
    document.querySelector('.r2-play').click()
    assert.equal(scheduler.pendingCount,1)
    assert.equal(scheduler.scheduledDelays.at(-1),325)
    document.querySelector('#r2-know-tab').click()
    assert.equal(scheduler.pendingCount,0)
    assert.equal(document.querySelector('#r2-run-panel').hidden,true)
    document.querySelector('.r2-example button').click()
    assert.equal(document.querySelector('#r2-run-panel').hidden,false)
    assert.equal(document.querySelector('.r2-step-count').textContent,'Bước 3 / 44')
    assert.equal(document.querySelector('.r2-code-line[aria-current="step"]').dataset.line,'5')
  } finally { shell?.unmount(); await window.happyDOM.close() }
})

test('Production bridge keeps custom Graph and Search selection, sample state and one visible main', async () => {
  const { withFullApp } = await import('./helpers/app-dom.js')
  const { connectR2Shell } = await import('../src/lessons/shell.js')
  await withFullApp(({ document, window, scheduler }) => {
    const bridge = connectR2Shell(document, { scheduler })
    const $ = selector => document.querySelector(selector)
    const set = (selector, value) => { $(selector).value = value; $(selector).dispatchEvent(new window.Event('change', { bubbles: true })) }
    try {
      $('[data-page="structures"]').click(); $('[data-structure-target="graph"]').click()
      assert.equal($('.app-layout').hidden,true)
      assert.equal($('.r2-host').hidden,false)
      assert.equal($('.r2-title').textContent,'Graph')
      $('.r2-custom').click()
      assert.equal($('.app-layout').hidden,false)
      assert.equal($('.r2-host').hidden,true)
      set('#graph-operation','bfs'); $('.r2-return-sample').click()
      assert.equal($('.r2-title').textContent,'BFS')
      $('.r2-play').click(); assert.equal(scheduler.pendingCount,1)
      $('.r2-custom').click(); assert.equal(scheduler.pendingCount,0)
      set('#graph-operation','dfs'); $('.r2-return-sample').click()
      assert.equal($('.r2-title').textContent,'DFS')
      $('.r2-custom').click(); set('#graph-operation','bfs'); $('.r2-return-sample').click()
      assert.equal($('.r2-title').textContent,'BFS')
      assert.equal(bridge.controller.getSnapshot().state,'paused')
      $('.r2-custom').click(); $('[data-page="searching"]').click(); $('[data-search-algorithm="linear"]').click()
      assert.equal($('.r2-title').textContent,'Linear Search')
      $('.r2-custom').click(); set('#search-algorithm','binary'); $('.r2-return-sample').click()
      assert.equal($('.r2-title').textContent,'Binary Search')
      assert.ok($('#global-search').parentNode === $('.r2-host'))
    } finally { bridge.unmount() }
    assert.equal(document.querySelectorAll('.r2-host').length,0)
    assert.equal(document.documentElement.classList.contains('r2-enabled'),false)
  })
})

test('Skip link follows the visible main and restores the original target on unmount', async () => {
  const { withFullApp } = await import('./helpers/app-dom.js')
  const { connectR2Shell } = await import('../src/lessons/shell.js')
  await withFullApp(({ document, scheduler }) => {
    const bridge = connectR2Shell(document, { scheduler })
    const $ = selector => document.querySelector(selector)
    const link = $('.skip-link')
    try {
      assert.equal(link.getAttribute('href'), '#main-content')
      $('[data-page="structures"]').click(); $('[data-structure-target="queue"]').click()
      assert.equal(link.getAttribute('href'), '#r2-main-content')
      link.click(); assert.equal(document.activeElement.id, 'r2-main-content')
      $('.r2-custom').click(); assert.equal(link.getAttribute('href'), '#main-content')
      $('.r2-return-sample').click(); assert.equal(link.getAttribute('href'), '#r2-main-content')
    } finally { bridge.unmount() }
    assert.equal(link.getAttribute('href'), '#main-content')
  })
})
