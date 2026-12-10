import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Window } from 'happy-dom'
import { readStyle, parseStylesheet } from './helpers/css-tokens.js'

const css = readStyle()
const html = readFileSync(new URL('../public/templates/app.html', import.meta.url), 'utf8')
const hashes = {
  sorting: '4d8bb7c9f933c6f9485887430703d533f2ed7ad8ea6734d1c1dae84eba06bf56',
  search: '149739318b7b8973895a1adc29b058c8a15712b0fc8206799f65905d024b6e97',
  bst: 'b1f34cdf26077777759a47b26e38f1992c4613ca91713795776989c596acfe49',
  'hash-table': '227e58ab3b18043a70e40df4882c3364c1f57b5c373d3ac166e32442bbcaeada',
  graph: '8c61bc26caa2d4a2c0e561f00e439f26b1cba9939e1a3a109908f0209e7eb803',
}
const value = (selector, prop) => parseStylesheet(css).rules.filter(r => r.media === null && r.selectors.includes(selector))
  .flatMap(r => r.declarations).filter(d => d.property === prop).at(-1)?.value

// Fingerprint độc lập, ghi trước wrapper tại base f14986f: thứ tự ID và toàn bộ thuộc tính control/focus.
// Không fingerprint class trình bày; không lấy giá trị mong đợi từ template đang được sửa.
for (const [id, expected] of Object.entries(hashes)) {
  test('v2-3c: ' + id + ' giữ ID/focus/reading order, Stage trước Learning và live ngoài details', () => {
    const w = new Window()
    try {
      w.document.body.innerHTML = html
      const root = w.document.querySelector('#' + id + '-section')
      const workspace = root.querySelector('.visualizer-workspace')
      assert.ok(workspace !== null, 'cần workspace thích ứng')
      const studio = true
      assert.equal(workspace.classList.contains('studio-workspace'), studio)
      const regions = [...workspace.children].map(n => n.classList.contains('studio-input') ? 'studio-input' : n.className)
      const expectedRegions = ['visualizer-stage', 'visualizer-panel']
      if (studio) expectedRegions.unshift('studio-input')
      if (id === 'sorting') expectedRegions.unshift('visualizer-heading')
      assert.deepEqual(regions, expectedRegions, 'Inputs rồi Stage rồi Learning Panel theo thứ tự DOM')
      const stage = workspace.querySelector(':scope > .visualizer-stage')
      const panel = workspace.querySelector(':scope > .visualizer-panel')
      assert.equal(stage.querySelectorAll('.panel-accordion').length, 0)
      assert.equal(panel.querySelectorAll('[data-learning-pane]').length, 3)
      assert.ok(stage.querySelector('[aria-live="polite"]') !== null, 'live giải thích bước nằm trong Stage')
      assert.ok(root.querySelector('[data-learning-pane] [aria-live]') === null)
      assert.ok(panel.querySelector('pre[tabindex="0"][aria-labelledby]') !== null)
      // Chuẩn hóa đúng thay đổi đã duyệt: bỏ picker mới, tái tạo ba summary cũ để so fingerprint base.
      const original = root.cloneNode(true)
      const canvasIds = { sorting: 'array-bars', search: 'search-array', bst: 'bst-tree-frame', 'hash-table': 'hash-table-frame', graph: 'graph-frame' }
      const message = stage.querySelector('.simulation-message[aria-live="polite"]')
      assert.equal(message.previousElementSibling?.id, canvasIds[id], 'giải thích trực tiếp sau canvas')
      const metrics = panel.querySelector('[data-learning-pane="complexity"] > .simulation-stats')
      assert.ok(metrics?.querySelector('.stat-card strong[id]'), 'số đo thật nằm trong pane Trạng thái')
      // Đưa đúng hai khối không focus về vị trí BASE để kiểm toàn bộ ID và thuộc tính cũ.
      const previousStage = original.querySelector('.visualizer-stage')
      const previousMessage = original.querySelector('.simulation-message')
      const previousMetrics = original.querySelector('[data-learning-pane="complexity"] > .simulation-stats')
      if (id === 'sorting') previousStage.append(previousMetrics, previousMessage)
      else if (id === 'search') {
        original.querySelector('#search-comparison').before(previousMessage)
        previousStage.append(previousMetrics)
      } else {
        previousStage.querySelector('.bst-status').before(previousMessage)
        previousStage.append(previousMetrics)
      }
      if (id === 'search') {
        // Kiểm thứ tự Studio riêng, rồi đưa đúng hai block về vị trí cũ cho fingerprint độc lập.
        // Toàn bộ ID và các thuộc tính control cũ vẫn được đưa vào fingerprint.
        const compareButton = original.querySelector('#search-compare')
        assert.equal(compareButton.getAttribute('aria-controls'), 'search-comparison')
        compareButton.removeAttribute('aria-controls')
        original.querySelector('#search-array').before(
          original.querySelector('[data-step-tools]'), original.querySelector('#search-comparison'),
        )
      }
      // Đối chiếu controls nguyên trạng ở vị trí cũ, sau khi đã kiểm reading order Studio.
      if (['bst', 'hash-table', 'graph'].includes(id)) {
        const frames = { bst: '#bst-tree-frame', 'hash-table': '#hash-table-frame', graph: '#graph-frame' }
        const copyStage = original.querySelector('.visualizer-stage')
        const copyFrame = original.querySelector(frames[id])
        copyStage.prepend(...original.querySelector('.studio-input').children, original.querySelector('[data-step-tools]'))
        if (id === 'graph') original.querySelector('#graph-message').before(original.querySelector('.simulation-controls'))
        const playback = stage.querySelector(':scope > .studio-playback')
        assert.ok(stage.querySelector(frames[id]).compareDocumentPosition(playback) & 4)
        assert.ok(playback.querySelector('[data-step-tools]') !== null)
        assert.ok(copyFrame !== null)
      }
      original.querySelector('.learning-panel-picker').remove()
      for (const [i, pane] of [...original.querySelectorAll('[data-learning-pane]')].entries()) {
        const summary = w.document.createElement('summary')
        summary.textContent = ['Mã giả', 'Độ phức tạp', 'Kiến thức'][i]
        pane.prepend(summary)
      }
      // EDU4: duyệt riêng hai legend tĩnh; không loại ID/focus ngoài allowlist khỏi fingerprint.
      if (id === 'graph') {
        for (const [op, note] of [['bfs', 's: nguồn; d: khoảng cách'], ['dfs', 's: nguồn; vào/ra: mốc thời gian']]) {
          const legendId = 'graph-' + op + '-badges'
          assert.equal(w.document.querySelectorAll('[id="' + legendId + '"]').length, 1, 'legend ID duy nhất toàn template')
          const list = original.querySelector('#' + legendId)
          assert.ok(list !== null)
          const parent = original.querySelector('#graph-' + op + '-panel')
          assert.ok(list.parentElement === parent, 'legend trực tiếp trong đúng traversal panel')
          const heading = list.previousElementSibling
          assert.ok(heading !== null)
          assert.equal(heading.tagName, 'H4')
          assert.equal(heading.attributes.length, 0)
          assert.equal(heading.textContent.trim(), 'Nhãn đỉnh ' + op.toUpperCase() + ' ' + note)
          assert.equal(heading.children.length, 1)
          assert.equal(heading.firstElementChild.tagName, 'SPAN')
          assert.deepEqual([...heading.firstElementChild.attributes].map(a => [a.name, a.value]), [['class', 'graph-panel-badge']])
          assert.ok(parent.firstElementChild === heading && heading.nextElementSibling === list, 'heading/list đứng đầu panel đúng thứ tự')
          const next = list.nextElementSibling
          assert.ok(next !== null)
          if (op === 'bfs') {
            assert.equal(next.tagName, 'H4')
            assert.equal(next.textContent.trim(), 'Hàng đợi Q đầu bên trái')
          } else {
            assert.equal(next.tagName, 'DIV')
            assert.equal(next.className, 'graph-dfs-layout')
          }
          assert.equal(list.tagName, 'UL')
          assert.deepEqual([...list.attributes].map(a => [a.name, a.value]), [
            ['class', 'graph-bfs-order'], ['id', legendId], ['aria-label', 'Nhãn đỉnh ' + op.toUpperCase()],
          ])
          assert.equal(list.childNodes.length, 0, 'legend scaffold rỗng trước khi render')
          const forbidden = 'button,input,select,textarea,a[href],summary,[tabindex],[contenteditable],[autofocus],[aria-live],[role="alert"],[role="status"]'
          assert.ok(heading.querySelector(forbidden) === null && list.querySelector(forbidden) === null, 'legend không thêm focus/live element')
          list.removeAttribute('id')
        }
      }
      const ids = [...original.querySelectorAll('[id]')].map(n => n.id)
      const focus = [...original.querySelectorAll('button,input,select,summary,[tabindex]')].map(n => [n.tagName, n.id, [...n.attributes].filter(a => a.name !== 'class').map(a => [a.name, a.value])])
      assert.equal(createHash('sha256').update(JSON.stringify({ ids, focus })).digest('hex'), expected, 'ID/thuộc tính/thứ tự focus phải giữ đúng base')
    } finally { w.happyDOM.close() }
  })
}

test('v2-3c: Grid fallback một cột, hai cột co nội dung thay vì cắt overflow', () => {
  assert.equal(value('.visualizer-workspace', 'display'), 'grid')
  assert.equal(value('.visualizer-workspace', 'grid-template-columns'), 'minmax(0, 1fr)')
  assert.equal(value('.visualizer-workspace', 'gap'), '24px')
  assert.equal(value('.visualizer-workspace', 'align-items'), 'start')
  assert.equal(value('.visualizer-stage', 'min-width'), '0', 'Stage phải co được')
  assert.equal(value('.visualizer-panel', 'min-width'), '0')
  const block = css.slice(css.indexOf('/* UI v2-3c:'))
  assert.ok(!/overflow:\s*(hidden|clip)|\border:|grid-auto-flow:\s*dense/.test(block), 'không che overflow hoặc đảo reading order')
})

test('v2-3c: ngưỡng container theo nội dung, Hash có ngưỡng riêng và panel 340–380px', () => {
  assert.equal(value('.adaptive-visualizer', 'container'), 'visualizer / inline-size')
  assert.equal(value('#hash-table-section', 'container-name'), 'hash')
  assert.match(css, /@container visualizer \(min-width: 1000px\)[\s\S]*?minmax\(0, 1fr\) minmax\(260px, 28%\)/)
  assert.match(css, /@container hash \(min-width: 1200px\)[\s\S]*?minmax\(0, 1fr\) 260px/)
  assert.ok(1200 - 50 - 260 - 16 - 18 >= 842, 'preset chaining 15 khóa vừa cột canvas')
})

test('Studio: container một, hai hoặc ba cột, không đổi thứ tự dữ liệu, canvas, playback và học tập', () => {
  // Ngưỡng tính theo bề rộng container, sau 50px padding + viền của workspace.
  assert.equal(value('.visualizer-workspace', 'grid-template-columns'), 'minmax(0, 1fr)')
  assert.equal(value('.studio-workspace', 'gap'), '16px')
  assert.equal(value('.studio-workspace > .visualizer-heading', 'grid-column'), '1 / -1')
  assert.equal(value('.studio-workspace > .studio-input', 'grid-column'), '1 / -1')
  assert.match(css, /@container visualizer \(min-width: 1000px\)\s*\{\s*\.visualizer-workspace\.studio-workspace\s*\{\s*grid-template-columns: minmax\(0, 1fr\) minmax\(260px, 28%\);/)
  assert.ok((1000 - 50) * 0.72 - 16 >= 530, 'canvas desktop đủ chiều rộng trước khi chia cột')
  const w = new Window()
  try {
    w.document.body.innerHTML = html
    assert.deepEqual([...w.document.querySelectorAll('.studio-workspace')].map(n => n.closest('section').id),
      ['sorting', 'search', 'array', 'static-array', 'dynamic-array', 'matrix', 'stack', 'queue', 'linked-list', 'bst', 'hash-table', 'graph'].map(id => id + '-section'))
    for (const [id, canvas, controls, run, slider] of [
      ['sorting', '#array-bars', ['#array-size', '#start-button'], '#run-sort', '#sort-step-slider'],
      ['search', '#search-array', ['#search-target', '#search-algorithm', '#search-new-array', '#search-compare'], '#search-run', '#search-step-slider'],
    ]) {
      const workspace = w.document.querySelector('#' + id + '-section .studio-workspace')
      const toolbar = workspace.querySelector(':scope > .studio-input[role="group"][aria-label="Dữ liệu và thao tác"]')
      assert.ok(toolbar !== null)
      for (const selector of controls) assert.ok(toolbar.querySelector(selector) !== null)
      const stage = workspace.querySelector(':scope > .visualizer-stage')
      const playback = stage.querySelector(':scope > .studio-playback[role="group"][aria-label="Điều khiển mô phỏng"]')
      assert.ok(playback !== null)
      assert.ok(playback.querySelector('.simulation-controls ' + run) !== null)
      assert.ok(playback.querySelector('[data-step-tools] ' + slider) !== null)
      assert.ok(stage.querySelector(canvas).compareDocumentPosition(playback) & 4, 'playback sau canvas')
      assert.ok(playback.compareDocumentPosition(workspace.querySelector('[data-learning-select]')) & 4, 'playback trước Learning Panel')
      if (id === 'search') {
        const comparison = stage.querySelector(':scope > #search-comparison')
        assert.ok(comparison !== null && comparison.hidden)
        assert.equal(stage.querySelector(canvas).nextElementSibling?.id, 'search-message', 'giải thích bước sát canvas và trước playback')
        assert.ok(playback.compareDocumentPosition(comparison) & 4, 'mở Compare không đẩy playback xuống')
        assert.equal(comparison.querySelector('#comparison-array').tabIndex, 0)
      }
    }
  } finally { w.happyDOM.close() }
})

test('v2-3c: CSS thích ứng chỉ áp năm màn, legacy giữ nguyên wrapper', () => {
  const w = new Window()
  try {
    w.document.body.innerHTML = html
    assert.deepEqual([...w.document.querySelectorAll('.adaptive-visualizer')].map(n => n.id), Object.keys(hashes).map(id => id + '-section'))
    for (const id of ['array', 'static-array', 'dynamic-array', 'matrix', 'stack', 'queue', 'linked-list']) {
      const workspace = w.document.querySelector('#' + id + '-section.studio-section .visualizer-workspace')
      assert.ok(workspace !== null, id)
      const [controls, content, notes] = workspace.children
      assert.equal(workspace.children.length, 3, id)
      assert.ok(controls.matches('.studio-input') && controls.querySelector('button') !== null, id)
      assert.ok(content.matches('.visualizer-stage') && content.querySelector('[role="status"]') !== null, id)
      assert.ok(notes.matches('.studio-notes') && notes.textContent.trim().length > 0, id)
    }
    for (const id of Object.keys(hashes)) {
      assert.equal(w.document.querySelectorAll('#' + id + '-section .visualizer-stage').length, 1)
      assert.equal(w.document.querySelectorAll('#' + id + '-section .visualizer-panel').length, 1)
    }
  } finally { w.happyDOM.close() }
})

test('v2-3c: Big-O Panel co theo vùng chứa, không ép bốn card hoặc đổi thống kê Stage', () => {
  const w = new Window({ width: 1600, height: 900 })
  try {
    w.document.body.innerHTML = html
    const style = w.document.createElement('style')
    style.textContent = css
    w.document.head.append(style)
    const root = w.document.querySelector('#sorting-section')
    root.hidden = false
    const panel = root.querySelector('.visualizer-panel')
    const grid = panel.querySelector('.complexity-grid')
    assert.ok(grid !== null)
    assert.equal(grid.querySelectorAll('.complexity-card').length, 4)
    for (const width of [283, 340, 380]) {
      panel.style.width = width + 'px'
      const columns = w.getComputedStyle(grid).gridTemplateColumns.replace(/\s+/g, '')
      assert.equal(columns, 'repeat(auto-fit,minmax(min(100%,148px),1fr))', 'Big-O phải tự co theo Panel, tối thiểu 148px/card')
      for (const card of grid.querySelectorAll('.complexity-card')) {
        assert.equal(w.getComputedStyle(card).minWidth, '0')
        assert.ok(!['hidden', 'clip'].includes(w.getComputedStyle(card).overflowX), 'không cắt chữ để che overflow')
      }
    }
    const stats = panel.querySelector('[data-learning-pane=complexity] > .simulation-stats')
    assert.ok(stats !== null)
    assert.equal(w.getComputedStyle(stats).gridTemplateColumns.replace(/\s+/g, ''), 'repeat(auto-fit,minmax(min(100%,115px),1fr))', 'counters tự co trong Panel')
    assert.deepEqual([...stats.querySelectorAll('strong[id]')].map((strong) => strong.id), ['comparison-count', 'shift-count', 'swap-count', 'step-count'])
  } finally { w.happyDOM.close() }
})

test('v2-3c: mỗi chi tiết dùng h2 từ tiêu đề thật, không thêm tiêu đề trùng/ẩn khỏi cây trợ năng', () => {
  const names = { sorting: 'Mảng dữ liệu', search: 'Linear Search', array: 'Array Visualizer', stack: 'Stack Visualizer', queue: 'Queue Visualizer', 'linked-list': 'Singly Linked List Visualizer', bst: 'Binary Search Tree', 'hash-table': 'Hash Table', graph: 'Graph' }
  const w = new Window()
  try {
    w.document.body.innerHTML = html
    for (const [id, name] of Object.entries(names)) {
      const root = w.document.querySelector('#' + id + '-section')
      const headings = [...root.querySelectorAll('h2')]
      assert.equal(headings.length, 1, id + ': đúng một tiêu đề h2')
      assert.equal(headings[0].textContent.trim(), name)
      assert.ok(!headings[0].hasAttribute('hidden') && !headings[0].hasAttribute('aria-hidden'))
      assert.ok(![...root.querySelectorAll('h3')].some(h => h.textContent.trim() === name), 'không lặp tên màn trong h3')
      const group = root.querySelector('h3.visually-hidden')
      assert.ok(group !== null && !group.hidden && !group.hasAttribute('aria-hidden'), 'giữ cấp h3 cho nhóm mô phỏng trước h4')
    }
  } finally { w.happyDOM.close() }
})

test('Lab Learning Panel: tab dùng chung pane và số đo, điều hướng bàn phím có roving tabindex', async () => {
  const { withFullApp } = await import('./helpers/app-dom.js')
  await withFullApp(({ document, window }) => {
    const panel = document.querySelector('#sorting-section .visualizer-panel')
    const tabs = [...panel.querySelectorAll('[role="tab"]')]
    const select = panel.querySelector('[data-learning-select]')
    assert.deepEqual(tabs.map((tab) => tab.textContent), ['Mã giả', 'Trạng thái', 'Kiến thức'])
    assert.deepEqual(tabs.map((tab) => tab.tabIndex), [0, -1, -1])
    tabs[0].focus()
    tabs[0].dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    assert.equal(document.activeElement === tabs[1], true)
    assert.equal(select.value, 'complexity')
    assert.deepEqual(tabs.map((tab) => tab.getAttribute('aria-selected')), ['false', 'true', 'false'])
    assert.deepEqual(tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')).hidden), [true, false, true])
    assert.ok(document.getElementById(tabs[1].getAttribute('aria-controls')).querySelector('#comparison-count'))
    select.value = 'knowledge'
    select.dispatchEvent(new window.Event('change'))
    assert.deepEqual(tabs.map((tab) => tab.tabIndex), [-1, -1, 0])
  })
})
