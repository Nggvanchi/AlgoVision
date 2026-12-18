import test from 'node:test'
import assert from 'node:assert/strict'
import { topics, extensionTopics } from '../src/lessons/catalog.js'
import { withFullApp } from './helpers/app-dom.js'
import { connectLearningTools } from '../src/learning/tools-view.js'
import { createFakeMatchMedia } from './helpers/fake-media.js'

const catalog = [...topics, ...extensionTopics]
const host = 'https://algovision.test/'
const panelOf = (document, category) => document.getElementById('nav-' + category + '-panel')

test('Flyouts phân loại đủ 42 chủ đề một lần, không tạo bài hoặc route giả', async () => {
  await withFullApp(({ document }) => {
    const labels = [...document.querySelectorAll('#structure-nav-list .nav-label, #algorithm-nav-list .nav-label')]
      .map(label => label.textContent.trim())
    assert.equal(labels.length, 42)
    assert.deepEqual(labels.sort(), catalog.map(topic => topic.name).sort())
    assert.deepEqual([...document.querySelectorAll('#algorithm-nav-list h3')].map(heading => heading.textContent),
      ['Sắp xếp', 'Tìm kiếm', 'Tham lam trên đồ thị', 'Quy hoạch động trên đồ thị', 'Thuật toán đồ thị'])
  })
})

test('Công cụ trong flyout khớp bộ chọn có thật và dùng kích hoạt dialog hiện hành', async () => {
  await withFullApp(({ document, window }) => {
    const modes = document.getElementById('le-tools-template').content.querySelector('[data-le-view]').options
    const controls = [...document.querySelectorAll('#tools-nav-list [data-le-open]')]
    assert.deepEqual(controls.map(button => [button.dataset.leOpen, button.textContent]), [...modes].map(option => [option.value, option.textContent]))
    const dispose = connectLearningTools(document)
    try {
      document.getElementById('nav-tools').click()
      controls.find(button => button.dataset.leOpen === 'complexity').click()
      const dialog = document.querySelector('.le-tools')
      assert.equal(dialog.open, true)
      assert.equal(dialog.querySelector('[data-le-view]').value, 'complexity')
      assert.equal(panelOf(document, 'tools').hidden, false)
      dialog.querySelector('[data-le-close]').click()
      assert.equal(document.activeElement.dataset.leOpen, 'complexity')
      assert.equal(window.location.hash, '')
    } finally {
      dispose()
    }
  })
})

test('Mở Graph từ BFS khôi phục route tổng quát và đúng mục hiện tại', async () => {
  await withFullApp(({ document, window }) => {
    assert.equal(document.getElementById('graph-operation').value, 'bfs')
    document.getElementById('nav-structures').click()
    document.querySelector('[data-structure-nav=graph]').click()
    assert.equal(window.location.hash, '#/structures/graph')
    assert.equal(document.getElementById('graph-operation').value, 'has-edge')
    assert.equal(document.querySelector('#sidebar [aria-current=page]').textContent, 'Graph')
  }, { url: host + '#/structures/graph/bfs' })
})

for (const topic of catalog) {
  test(topic.name + ' mở từ flyout qua đúng một viewchange', async () => {
    await withFullApp(({ document, window }) => {
      const events = []
      document.addEventListener('algovision:viewchange', event => events.push(event.detail))
      document.getElementById('nav-' + topic.category).click()
      const panel = panelOf(document, topic.category)
      assert.equal(panel.hidden, false)
      const link = [...panel.querySelectorAll('.nav-subitem')].find(item => item.textContent === topic.name)
      assert.ok(link)
      link.click()
      assert.equal(window.location.hash, '#' + topic.route)
      assert.equal(panel.hidden, true)
      assert.equal(events.length, 1)
      assert.ok(document.querySelector('#sidebar [aria-current="page"]') === link)
    }, { url: host + '#/' })
  })

  test(topic.name + ' mở qua URL trực tiếp và focus mục hiện tại', async () => {
    await withFullApp(({ document, window }) => {
      const group = document.getElementById('nav-' + topic.category)
      assert.equal(window.location.hash, '#' + topic.route)
      assert.equal(group.classList.contains('active'), true)
      const current = document.querySelector('#sidebar [aria-current="page"]')
      assert.equal(current.textContent, topic.name)
      assert.equal(document.querySelectorAll('#sidebar [aria-current="page"]').length, 1)
      assert.equal(panelOf(document, topic.category).hidden, true)
      group.click()
      assert.equal(document.activeElement, current)
      assert.ok(current.closest('[hidden]') === null)
    }, { url: host + '#' + topic.route })
  })

  test(topic.name + ' đóng drawer và giải phóng focus khi chọn ở 390 px', async () => {
    const media = createFakeMatchMedia(390)
    await withFullApp(({ document, window }) => {
      const drawer = document.getElementById('sidebar')
      const opener = document.getElementById('sidebar-open')
      const shell = document.querySelector('.page-shell')
      opener.click()
      assert.equal(drawer.getAttribute('aria-modal'), 'true')
      assert.equal(shell.hasAttribute('inert'), true)
      document.getElementById('nav-' + topic.category).click()
      const panel = panelOf(document, topic.category)
      const item = [...panel.querySelectorAll('.nav-subitem')].find(button => button.textContent === topic.name)
      item.focus()
      item.click()
      assert.equal(window.location.hash, '#' + topic.route)
      assert.equal(drawer.hasAttribute('inert'), true)
      assert.equal(opener.getAttribute('aria-expanded'), 'false')
      assert.equal(shell.hasAttribute('inert'), false)
      assert.equal(document.activeElement.id, 'main-content')
    }, { url: host + '#/', matchMedia: media.matchMedia })
  })
}
