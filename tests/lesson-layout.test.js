import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Window } from 'happy-dom'
import { readStyle, parseStylesheet, rootTokens } from './helpers/css-tokens.js'
import { contrastRatio } from './helpers/contrast.js'

// Adaptive layout.
{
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

  test('Lab Learning Panel: dropdown giữ số đo và thứ tự pane ở viewport hẹp', async () => {
    const { withFullApp } = await import('./helpers/app-dom.js')
    const { createFakeMatchMedia } = await import('./helpers/fake-media.js')
    await withFullApp(({ document, window }) => {
      const panel = document.querySelector('#sorting-section .visualizer-panel')
      const select = panel.querySelector('[data-learning-select]')
      const panes = [...panel.querySelectorAll('[data-learning-pane]')]

      assert.equal(panel.querySelectorAll('[role="tablist"]').length, 0)
      select.focus()
      select.value = 'complexity'
      select.dispatchEvent(new window.Event('change'))
      assert.ok(document.activeElement === select)
      assert.deepEqual(panes.map(({ hidden }) => hidden), [true, false, true])
      assert.ok(panes[1].querySelector('#comparison-count') !== null)

      select.value = 'knowledge'
      select.dispatchEvent(new window.Event('change'))
      assert.deepEqual(panes.map(({ hidden }) => hidden), [true, true, false])
    }, { matchMedia: createFakeMatchMedia(640).matchMedia })
  })
}

// Data structures.
{
  const css = readStyle()
  const rules = parseStylesheet(css).rules
  const tokens = rootTokens(css).tokens
  const scope = ':where(.adaptive-visualizer)'
  const value = (selector, property, media = null) => rules
    .filter((rule) => rule.media === media && rule.selectors.includes(selector))
    .flatMap((rule) => rule.declarations)
    .filter((declaration) => declaration.property === property).at(-1)?.value
  const resolve = (color) => {
    const token = /^var\((--[\w-]+)\)$/.exec(color)?.[1]
    return token ? resolve(tokens.get(token)) : color
  }

  test('v2-3b: toolbar BST/Hash/Graph wrap, input/select co trong khung hẹp', () => {
    assert.equal(value('.bst-toolbar', 'flex-wrap'), 'wrap')
    for (const selector of ['.bst-toolbar input', '.bst-toolbar select']) {
      assert.equal(value(selector, 'min-width'), '0', 'control toolbar phải co được')
      assert.equal(value(selector, 'max-width'), '100%', 'control toolbar không vượt khung')
    }
  })

  test('v2-3b: pane bỏ khung lồng, kiến thức một cột và chữ 14px', () => {
    const wrapper = `${scope} .learning-pane > *`
    assert.equal(value(wrapper, 'border'), '0', 'wrapper pane không có viền lồng')
    assert.equal(value(wrapper, 'padding'), '0')
    assert.equal(value(wrapper, 'background'), 'transparent')
    assert.equal(value(`${scope} .learning-content`, 'grid-template-columns'), 'minmax(0, 1fr)')
    assert.equal(value(`${scope} .visualizer-placeholder p`, 'font-size'), '14px')
    assert.equal(value(`${scope} .visualizer-placeholder p`, 'max-width'), 'none')
    assert.equal(value(`${scope} .visualizer-placeholder p`, 'line-height'), '1.8')
  })

  test('v2-3b: slider/stat co được, chuỗi dài không ép rộng workspace', () => {
    assert.equal(value(`${scope} .step-slider input[type="range"]`, 'min-width'), '0', 'slider phải co được')
    assert.equal(value(`${scope} .stat-card`, 'min-width'), '0')
    assert.equal(value(`${scope} .stat-card`, 'overflow-wrap'), 'anywhere')
  })

  test('v2-3b: bốn module cũ giữ card co được, heading wrap và chữ mô tả 14px', () => {
    for (const selector of ['.array-panel-heading', '.stack-panel-heading', '.linked-list-panel-heading']) {
      assert.equal(value(selector, 'flex-wrap'), 'wrap', 'heading module cũ phải xuống hàng')
    }
    assert.equal(value('.array-operation-card', 'min-width'), '0')
    assert.equal(value('.array-operation-card input', 'min-width'), '0')
    assert.equal(value('.array-operation-card p', 'font-size'), '14px')
    for (const selector of ['.array-operations', '.queue-operations', '.linked-list-operations']) {
      assert.match(value(selector, 'grid-template-columns'), /minmax\(0, 1fr\)/)
    }
    assert.equal(value('.stack-operations', 'grid-template-columns', '@media (max-width: 760px)'), '1fr')
    assert.equal(value('.queue-operations', 'grid-template-columns', '@media (max-width: 640px)'), '1fr')
  })

  test('v2-3b: control/focus/disabled giữ vùng chạm và tương phản thực', () => {
    for (const selector of ['.control-button', '.bst-toolbar input', '.bst-toolbar select', '.array-operation-card input', '.learning-panel-picker select']) {
      assert.ok(Number.parseFloat(value(selector, 'min-height')) >= 44, `${selector}: vùng chạm >=44px`)
    }
    const panel = resolve(tokens.get('--panel'))
    for (const selector of ['.bst-toolbar input', '.bst-toolbar select', '.array-operation-card input']) {
      const border = resolve(value(selector, 'border').split(' ').at(-1))
      assert.ok(contrastRatio(border, panel) >= 3, 'viền control phải đạt 3:1')
    }
    for (const token of ['--text', '--muted']) {
      assert.ok(contrastRatio(resolve(tokens.get(token)), panel) >= 4.5, 'chữ phải đạt 4,5:1')
    }
    assert.equal(value(':focus-visible', 'outline'), '2px solid var(--av-focus)')
    assert.ok(contrastRatio(resolve(tokens.get('--av-focus')), panel) >= 3)
    assert.equal(value('button:disabled', 'opacity'), '1')
    assert.equal(value('button:disabled', 'cursor'), 'not-allowed')
    assert.ok(contrastRatio(resolve(value('button:disabled', 'color')), resolve(value('button:disabled', 'background'))) >= 4.5)
    assert.equal(value('.learning-panel-picker select', 'background'), 'var(--panel)')
    assert.equal(value(`${scope} .speed-option input:hover:not(:checked):not(:disabled) + span`, 'background'), 'var(--av-surface-2)')
  })

  test('v2-3b: giữ cue SVG, reduced motion và khung cuộn thay vì cắt dữ liệu', () => {
    assert.equal(value('.bst-node.is-successor .bst-node-circle', 'stroke-dasharray'), '4 3')
    assert.equal(value('.bst-node-ring', 'fill'), 'none')
    assert.equal(value('.hash-cell-hatch', 'pointer-events'), 'none')
    assert.ok(value('.graph-vertex-check', 'fill'))
    for (const selector of ['.bst-tree-frame', '.array-visualizer', '.queue-visualizer', '.linked-list-visualizer']) {
      assert.equal(value(selector, 'overflow-x'), 'auto', `${selector}: giữ cuộn ngang`)
    }
    for (const selector of ['.hash-table-frame', '.graph-frame']) assert.equal(value(selector, 'overflow'), 'auto')
    assert.ok(rules.some((rule) => rule.media === '@media (prefers-reduced-motion: reduce)'))
  })

  test('v2-3b: template giữ workspace một cột, ba pane và live region ở ngoài', () => {
    const window = new Window()
    try {
      window.document.body.innerHTML = readFileSync(new URL('../public/templates/app.html', import.meta.url), 'utf8')
      const style = window.document.createElement('style')
      style.textContent = css
      window.document.head.append(style)
      for (const section of ['bst', 'hash-table', 'graph']) {
        const root = window.document.querySelector(`#${section}-section`)
        assert.ok(root !== null)
        assert.equal(root.querySelectorAll('[data-learning-pane]').length, 3)
        assert.ok(root.querySelector('[data-learning-pane] [aria-live]') === null)
        const wrapper = root.querySelector('.visualizer-placeholder')
        assert.ok(wrapper !== null)
        assert.equal(window.getComputedStyle(wrapper).display, 'grid', 'v2-3c thay block bằng Grid thích ứng')
        assert.equal(window.getComputedStyle(wrapper).gridTemplateColumns, 'minmax(0, 1fr)', 'fallback một cột khi container query không có hiệu lực')
        assert.equal(wrapper.querySelectorAll(':scope > .visualizer-stage, :scope > .visualizer-panel').length, 2, 'hai vùng giữ thứ tự Stage rồi Learning')
        for (const width of [360, 760, 1280]) {
          window.happyDOM.setWindowSize({ width, height: 800 })
          const knowledge = root.querySelector('.learning-section .learning-content')
          assert.ok(knowledge !== null)
          assert.equal(window.getComputedStyle(knowledge).gridTemplateColumns, 'minmax(0, 1fr)')
          const paragraph = knowledge.querySelector('p')
          assert.ok(paragraph !== null)
          assert.equal(window.getComputedStyle(paragraph).fontSize, '14px')
          for (const child of root.querySelectorAll('.learning-pane > *')) {
            assert.equal(window.getComputedStyle(child).borderTopWidth, '0px', 'wrapper thực không có viền lồng')
            assert.equal(window.getComputedStyle(child).paddingTop, '0px')
          }
        }
      }
      const document = window.document
      const oldScope = ':where(#bst-section, #hash-table-section, #graph-section)'
      const expected = [...document.querySelectorAll(`${oldScope} .learning-content`)]
      const actual = [...document.querySelectorAll(`${scope} .learning-content`)]
        .filter((node) => node.closest(oldScope))
      assert.deepEqual([...new Set(expected.map((node) => node.closest(oldScope).id))], ['bst-section', 'hash-table-section', 'graph-section'])
      assert.ok(actual.length === expected.length && expected.every((node) => actual.includes(node)))
    } finally {
      window.happyDOM.close()
    }
  })
}

// Sorting searching.
{
  const css = readStyle()
  const rules = parseStylesheet(css).rules
  const tokens = rootTokens(css).tokens
  const scope = ':where(.adaptive-visualizer)'
  const value = (selector, property, media = null) => rules
    .filter((rule) => rule.media === media && rule.selectors.includes(selector))
    .flatMap((rule) => rule.declarations)
    .filter((declaration) => declaration.property === property).at(-1)?.value
  const resolve = (color) => {
    const name = /^var\((--[\w-]+)\)$/.exec(color)?.[1]
    return name ? resolve(tokens.get(name)) : color
  }

  test('v2-3a: toolbar tự xuống hàng, input/select co được trong khung hẹp', () => {
    for (const toolbar of ['.array-toolbar', '.search-toolbar']) {
      assert.equal(value(toolbar, 'display'), 'grid', 'control Studio xếp theo hàng riêng')
      assert.equal(value(toolbar, 'min-width'), '0', 'cột dữ liệu phải co được')
      assert.equal(value(toolbar, 'grid-template-columns'), undefined, 'giữ một track ngầm, không ép thêm cột')
    }
    assert.equal(value('#search-algorithm', 'max-width'), '100%', 'select Searching không vượt khung')
    assert.equal(value('.search-toolbar input', 'background'), 'var(--panel)')
    assert.equal(value('.search-toolbar input', 'color'), 'var(--text)')
  })

  test('workspace Sorting/Searching giữ nền và hình học, ô Searching chưa xét có viền đạt 3:1', () => {
    const workspace = ':where(#sorting-section, #search-section) .visualizer-workspace'
    const overrides = rules.filter(({ selectors }) => selectors.includes(workspace)).flatMap(({ declarations }) => declarations)
    assert.deepEqual(overrides.map(({ property, value }) => [property, value]), [['border-style', 'solid']])
    assert.equal(value('.visualizer-placeholder', 'background'), 'var(--panel)')
    const border = value('.search-cell', 'border').split(' ').at(-1)
    assert.equal(border, 'var(--border-control)')
    assert.ok(contrastRatio(resolve(border), resolve(tokens.get('--panel'))) >= 3)
    assert.ok(contrastRatio(resolve(border), '#191c27') >= 3)
  })

  test('v2-3a: nhãn cột tối thiểu 12px, ba hàng nhãn mobile nằm ngoài chân cột', () => {
    assert.equal(value('.bar-value', 'font-size'), '12px', 'nhãn cột phải đọc được ở 12px')
    assert.equal(value('.array-bars', 'padding'), '64px 12px 56px')
    assert.equal(value('.bar-value', 'bottom'), 'calc(100% + 4px)')
    assert.equal(value('.bar-value', 'top'), undefined)
    assert.equal(value('.bar-index', 'top'), 'calc(100% + 4px)')
    assert.equal(value('.bar-index', 'font-size'), '12px')
    const mobile = '@media (max-width: 700px)'
    assert.equal(value('.bar-value', 'font-size', mobile), undefined, 'không thu nhãn xuống 8px')
    assert.equal(value('.array-bar:nth-child(3n + 2) .bar-value', 'bottom', mobile), 'calc(100% + 20px)')
    assert.equal(value('.array-bar:nth-child(3n) .bar-value', 'bottom', mobile), 'calc(100% + 36px)')
  })

  test('v2-3a: slider co được, nhãn thống kê dài không ép rộng workspace', () => {
    assert.equal(value(`${scope} .step-slider input[type="range"]`, 'min-width'), '0', 'slider phải co được')
    assert.equal(value(`${scope} .stat-card`, 'min-width'), '0')
    assert.equal(value(`${scope} .stat-card`, 'overflow-wrap'), 'anywhere')
  })

  test('v2-3a: Learning Panel bỏ khung lồng, kiến thức giữ một cột', () => {
    const panel = `${scope} .learning-pane > *`
    assert.equal(value(panel, 'border'), '0', 'panel không còn viền lồng')
    assert.equal(value(panel, 'padding'), '0')
    assert.equal(value(panel, 'background'), 'transparent')
    assert.equal(value(`${scope} .learning-content`, 'grid-template-columns'), 'minmax(0, 1fr)')
    assert.equal(value(`${scope} .visualizer-placeholder p`, 'max-width'), 'none')
    assert.equal(value(`${scope} .visualizer-placeholder p`, 'font-size'), '14px')
  })

  test('v2-3a: hover tốc độ/dropdown có nền sáng; focus và disabled vẫn rõ', () => {
    const hover = `${scope} .speed-option input:hover:not(:checked):not(:disabled) + span`
    assert.equal(value(hover, 'background'), 'var(--av-surface-2)', 'tốc độ phải có hover khi được bật')
    for (const selector of [':focus-visible', '.step-slider input[type="range"]:focus-visible', '.speed-option input:focus-visible + span']) {
      assert.equal(value(selector, 'outline'), '2px solid var(--av-focus)', selector)
    }
    assert.equal(value('button:disabled', 'opacity'), '1')
    assert.equal(value('button:disabled', 'cursor'), 'not-allowed')
    for (const selector of ['.primary-button', '.control-button', '.size-control select', '#search-algorithm', '.search-toolbar input', '.speed-option span', '.learning-panel-picker select']) {
      assert.ok(Number.parseFloat(value(selector, 'min-height')) >= 44, `${selector}: vùng chạm phải >=44px`)
    }
  })

  test('v2-3a: chữ/disabled/hover đạt 4,5:1; control, focus và cue đạt 3:1', () => {
    const panel = resolve(tokens.get('--panel'))
    const hover = resolve(value(`${scope} .speed-option input:hover:not(:checked):not(:disabled) + span`, 'background'))
    assert.ok(hover, 'cần nền hover thực trước khi tính tương phản')
    for (const [foreground, background] of [
      [resolve(tokens.get('--text')), panel],
      [resolve(value('.speed-option span', 'color')), hover],
      [resolve(value('button:disabled', 'color')), resolve(value('button:disabled', 'background'))],
    ]) assert.ok(contrastRatio(foreground, background) >= 4.5, 'chữ phải đạt 4,5:1 trên nền thật')
    for (const color of ['--border-control', '--av-focus', '--state-active']) {
      assert.ok(contrastRatio(resolve(tokens.get(color)), panel) >= 3, `${color} phải đạt 3:1`)
    }
    for (const state of ['comparing', 'swapped', 'sorted']) {
      assert.ok(value(`.array-bar.is-${state}`, 'border-color'), `giữ cue ${state}`)
    }
    assert.match(value('.array-bar.is-swapped', 'background'), /repeating-linear-gradient/)
    assert.match(value('.array-bar.is-sorted', 'box-shadow'), /inset/)
  })

  test('scope dùng chung giữ đúng phần tử của năm visualizer và specificity của selector cũ', () => {
    const visualizers = ['sorting-section', 'search-section', 'bst-section', 'hash-table-section', 'graph-section']
    const excluded = ['dashboard-section', 'structure-library', 'sorting-algorithm-library', 'search-algorithm-library',
      'graph-algorithm-library', 'array-section', 'stack-section', 'queue-section', 'linked-list-section']
    const suffixes = [
      '.learning-pane > *',
      '.learning-content',
      '.visualizer-placeholder p',
      '.step-slider input[type="range"]',
      '.stat-card',
      '.speed-option input:hover:not(:checked):not(:disabled) + span',
    ]
    const selectors = rules.flatMap((rule) => rule.selectors)
    // :where() có specificity 0 ở cả hai cách viết. Phần selector phía sau phải giữ nguyên.
    assert.deepEqual(
      [...new Set(selectors.filter((selector) => selector.startsWith(`${scope} `)))],
      suffixes.map((suffix) => `${scope} ${suffix}`),
    )
    const window = new Window()
    try {
      const { document } = window
      document.body.innerHTML = readFileSync(new URL('../public/templates/app.html', import.meta.url), 'utf8')
      assert.deepEqual([...document.querySelectorAll('.adaptive-visualizer')].map((root) => root.id), visualizers)
      // Cột Sorting được sinh động. Fixture đặt đúng vùng để phép kiểm có phần tử thật để đối chiếu.
      const bars = document.querySelector('#sorting-section .array-bars')
      assert.ok(bars !== null)
      bars.insertAdjacentHTML('beforeend', '<div class="array-bar"><span class="bar-value">12</span></div>')
      for (const selector of ['.array-toolbar', '.visualizer-heading', '.array-bars', '.bar-value', '.array-count', '.array-legend', '.size-control', '.search-toolbar', '#search-algorithm']) {
        const nodes = [...document.querySelectorAll(selector)]
        assert.ok(nodes.length > 0, selector)
        for (const node of nodes) assert.ok(node.closest('#sorting-section, #search-section') !== null, `${selector} không được dùng bởi module khác`)
      }

      const compare = (suffix) => {
        const oldSorting = `:where(#sorting-section, #search-section) ${suffix}`
        const oldStructures = `:where(#bst-section, #hash-table-section, #graph-section) ${suffix}`
        const expected = [...document.querySelectorAll(`${oldSorting}, ${oldStructures}`)]
        const actual = [...document.querySelectorAll(`${scope} ${suffix}`)]
        assert.ok(expected.length > 0, `oracle phải có phần tử: ${suffix}`)
        assert.ok(actual.length === expected.length && expected.every((node) => actual.includes(node)), suffix)
      }
      // Giữ nguyên :hover trong assertion selector. DOM giả chỉ kiểm điều kiện cấu trúc và checked/disabled.
      const structuralSuffixes = suffixes.map((suffix) => suffix.replace(':hover', ''))
      for (const suffix of structuralSuffixes) compare(suffix)

      for (const id of [...visualizers, ...excluded]) {
        const root = document.getElementById(id)
        assert.ok(root !== null, id)
        root.insertAdjacentHTML('beforeend', `
        <div data-scope-probe>
          <div class="learning-pane"><div class="learning-content"></div></div>
          <div class="visualizer-placeholder"><p>Mô phỏng</p></div>
          <label class="step-slider"><input type="range"></label>
          <div class="stat-card"></div>
          <label class="speed-option"><input type="radio"><span>1×</span></label>
        </div>`)
        const probe = root.querySelector('[data-scope-probe]')
        for (const suffix of structuralSuffixes) {
          const node = probe.querySelector(suffix)
          assert.ok(node !== null, `${id}: fixture phải khớp ${suffix}`)
          assert.equal(node.matches(`${scope} ${suffix}`), visualizers.includes(id), `${id}: ${suffix}`)
        }
      }
      for (const suffix of structuralSuffixes) compare(suffix)
    } finally {
      window.happyDOM.close()
    }
  })
}
