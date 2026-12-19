import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { knowledgeLinks, learningPaths } from '../src/learning/knowledge.js'
import { topics, extensionTopics } from '../src/lessons/catalog.js'
import { connectR2Shell } from '../src/lessons/shell.js'
import { comparisonGroups } from '../src/learning/traces.js'
import { withFullApp } from './helpers/app-dom.js'

const catalog = [...topics, ...extensionTopics]
const reference = new URL('../public/learning/reference/', import.meta.url)
const load = id => JSON.parse(readFileSync(new URL(id + '.json', reference)))
const languages = ['c', 'cpp', 'java', 'python']

test('LE-C reference resources cover every real topic once with four original plain source examples', () => {
  assert.deepEqual(readdirSync(reference).sort(), catalog.map(topic => topic.id + '.json').sort())
  for (const { id } of catalog) {
    const data = load(id)
    assert.deepEqual(Object.keys(data).sort(), ['id', 'scope', ...languages].sort(), id)
    assert.equal(data.id, id)
    assert(data.scope.length > 35, id)
    for (const language of languages) {
      assert.match(data[language], /SPDX-License-Identifier: MIT/)
      assert.match(data[language], /Original educational example for AlgoVision Lab/)
      assert.match(data[language], language === 'python' ? /^def /m : /\) \{/)
      assert(data[language].length <= 12000, id)
    }
  }
})

test('LE-C knowledge links use real topics and only suggest compatible comparisons', () => {
  const ids = new Set(catalog.map(({ id }) => id))
  for (const { id } of catalog) {
    const groups = knowledgeLinks(id)
    for (const group of groups) {
      assert.equal(group.length, new Set(group).size)
      for (const peer of group) assert(peer !== id && ids.has(peer), id + ' → ' + peer)
    }
    const expected = [...new Set(Object.values(comparisonGroups).filter(group => group.ids.includes(id)).flatMap(group => group.ids))].filter(peer => peer !== id)
    assert.deepEqual(groups[2], expected)
    assert(id === 'array' || groups[0].length > 0, id)
  }
  assert.deepEqual(knowledgeLinks('missing'), [[], [], [], []])
})

test('LE-C five learning paths list each topic exactly once with prerequisites in earlier steps', () => {
  assert.equal(learningPaths.length, 5)
  const seen = new Set()
  for (const [title, ids] of learningPaths) {
    assert(title.length > 4)
    assert.equal(new Set(ids).size, ids.length)
    for (const id of ids) {
      assert(!seen.has(id), title + ' → duplicate ' + id)
      for (const prereq of knowledgeLinks(id)[0]) assert(seen.has(prereq), title + ' → ' + id + ' missing ' + prereq)
      seen.add(id)
    }
  }
  assert.deepEqual([...seen].sort(), catalog.map(({ id }) => id).sort())
})

async function withLearning(run) {
  await withFullApp(async ({ document, window, scheduler }) => {
    const bridge = connectR2Shell(document, { scheduler })
    const $ = selector => document.querySelector(selector)
    const route = hash => {
      window.location.hash = hash
      window.dispatchEvent(new window.Event('hashchange'))
    }
    const details = $('.le-reference')
    const language = details.querySelector('select'), code = details.querySelector('code')
    const copy = details.querySelector('button'), status = details.querySelector('[role=status]')
    const change = value => {
      language.value = value
      language.dispatchEvent(new window.Event('change'))
    }
    const requests = []
    window.fetch = (path, options) => new Promise(resolve => requests.push({ path, options, resolve }))
    const toggle = open => { details.open = open }
    try { await run({ $, window, document, route, details, code, copy, status, change, toggle, requests, read: bridge.controller.getSnapshot }) }
    finally { bridge.unmount() }
  }, { url: 'https://example.test/' })
}

async function reply(request, data, ok = true) {
  request.resolve({ ok, json: async () => data })
  await Promise.resolve()
  await Promise.resolve()
}

test('LE-C reference is lazy, uses verified topic paths and renders and copies exact plain text', () => withLearning(async ({ $, window, route, code, copy, status, change, toggle, requests }) => {
  route('#/algorithms/bubble-sort')
  $('#r2-know-tab').click()
  assert.equal(requests.length, 0)
  assert.equal(copy.disabled, true)
  toggle(true)
  assert.equal(requests.length, 1)
  assert.equal(requests[0].path, '/learning/reference/bubble-sort.json')
  assert.equal(requests[0].options.mode, 'same-origin')
  assert.equal(requests[0].options.redirect, 'error')
  const codeSample = '<img src="/external" onerror="alert(1)">'
  await reply(requests[0], { ...load('bubble-sort'), c: codeSample })
  assert.equal(code.textContent, codeSample)
  assert.equal(code.childElementCount, 0)
  assert.equal(copy.disabled, false)
  const copied = []
  Object.defineProperty(window.navigator, 'clipboard', { value: { async writeText(source) { copied.push(source) } } })
  copy.click()
  await Promise.resolve()
  assert.deepEqual(copied, [codeSample])
  assert.match(status.textContent, /Đã sao chép/)
  change('python')
  assert.equal(requests[0].options.signal.aborted, true)
  assert.equal(copy.disabled, true)
  await reply(requests[1], load('bubble-sort'))
  assert.equal(code.textContent, load('bubble-sort').python)
  const link = $('[data-le-links] a')
  assert.equal(link.getAttribute('href'), '#/structures/array')
}))

test('LE-C invalid resource and failed fetch recover without showing stale text or copy feedback', () => withLearning(async ({ $, route, code, copy, status, change, toggle, requests }) => {
  route('#/algorithms/bubble-sort')
  $('#r2-know-tab').click()
  toggle(true)
  await reply(requests[0], load('selection-sort'))
  assert.match(status.textContent, /Không tải được/)
  assert.equal(code.textContent, '')
  assert.equal(copy.disabled, true)
  change('java')
  await reply(requests[1], null, false)
  assert.match(status.textContent, /Không tải được/)
  toggle(false)
  toggle(true)
  await reply(requests[2], load('bubble-sort'))
  assert.equal(code.textContent, load('bubble-sort').java)
  assert.equal(copy.disabled, false)
}))

test('LE-C language, workspace tab and route changes abort stale resource responses', () => withLearning(async ({ $, route, code, copy, change, toggle, requests }) => {
  route('#/algorithms/bubble-sort')
  $('#r2-know-tab').click()
  toggle(true)
  change('cpp')
  await reply(requests[1], load('bubble-sort'))
  await reply(requests[0], { ...load('bubble-sort'), cpp: 'Stale C response' })
  assert.equal(code.textContent, load('bubble-sort').cpp)
  change('python')
  $('#r2-run-tab').click()
  assert.equal(requests[2].options.signal.aborted, true)
  await reply(requests[2], load('bubble-sort'))
  assert.equal(code.textContent, '')
  $('#r2-know-tab').click()
  toggle(true)
  route('#/')
  assert.equal(requests[3].options.signal.aborted, true)
  await reply(requests[3], load('bubble-sort'))
  assert.equal(copy.disabled, true)
  assert.equal(code.textContent, '')
}))

test('LE-C learning paths open from Dashboard with native disclosure, deep links and restored focus on cancel', () => withLearning(({ $, window, document, route, read, requests }) => {
  route('#/')
  const launch = $('#dashboard-section [data-le-open=paths]')
  launch.click()
  const dialog = $('dialog.le-tools')
  assert.equal(dialog.open, true)
  assert.equal($('[data-le-view]').value, 'paths')
  assert(document.activeElement === $('[data-le-close]'))
  const paths = [...dialog.querySelectorAll('[data-le-panel=paths] details')]
  assert.equal(paths.length, 5)
  for (const [index, [, ids]] of learningPaths.entries()) {
    assert.deepEqual([...paths[index].querySelectorAll('a')].map(el => el.getAttribute('href')), ids.map(id => '#' + catalog.find(topic => topic.id === id).route))
  }
  dialog.dispatchEvent(new window.Event('cancel', { cancelable: true }))
  assert.equal(dialog.open, false)
  assert(document.activeElement === launch)
  launch.click()
  const bfs = dialog.querySelector('a[href="#/structures/graph/bfs"]')
  bfs.click()
  assert.equal(dialog.open, false)
  route(bfs.getAttribute('href'))
  assert.equal(read().lesson.topic.id, 'bfs')
  assert(document.activeElement === $('#r2-main-content'))
  assert.equal(requests.length, 0)
}))
