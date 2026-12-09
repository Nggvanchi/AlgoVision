import test from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'
import { initLearningPanels } from '../src/learning-panel.js'
import { template } from './helpers/app-dom.js'
import {
  countVarUses, declarationValues, parseStylesheet, readStyle, rootTokens, stripComments,
} from './helpers/css-tokens.js'

const css = readStyle()
const sheet = parseStylesheet(css)
const { tokens } = rootTokens(css)

const tablet = '@media (min-width: 768px) and (max-width: 1279px)'
const mobile = '@media (max-width: 767px)'

function value(selector, property, scope = null) {
  return sheet.rules
    .filter(({ selectors, media }) => selectors.includes(selector) && media === scope)
    .flatMap(({ declarations }) => declarations.filter((item) => item.property === property))
    .at(-1)?.value
}

function resolved(input) {
  const token = input?.match(/^var\((--[\w-]+)\)$/)?.[1]
  return token ? tokens.get(token) : input
}

function size(selector, target, scope = null) {
  assert.equal(resolved(value(selector, 'font-size', scope)), target, `${selector} phải có cỡ chữ ${target}`)
}

test('thang cỡ chữ UI4-TY và token sidebar có đúng giá trị', () => {
  const scale = {
    display: 40, hero: 34, page: 28, h2: 24, h3: 18, card: 16,
    body: 16, 'body-sm': 14, caption: 13, label: 12, code: 14,
  }
  for (const [key, pixels] of Object.entries(scale)) {
    assert.equal(tokens.get(`--av-fs-${key}`), `${pixels}px`, `Token --av-fs-${key}`)
  }
  for (const [key, pixels] of [['xs', 12], ['sm', 13], ['md', 14]]) {
    assert.equal(tokens.get(`--fs-${key}`), `${pixels}px`)
  }
})

test('giữ bốn font face tự host, fallback và mười nơi dùng mono', () => {
  assert.equal(tokens.get('--font-ui'), "'Plus Jakarta Sans', system-ui, sans-serif")
  assert.equal(tokens.get('--font-mono'), "'JetBrains Mono', ui-monospace, monospace")
  assert.equal(countVarUses(css, '--font-mono'), 11)
  assert.deepEqual(sheet.imports, [])
  assert.equal(sheet.fontFaces.length, 4)
  for (const [family, slug, weight] of [
    ['Plus Jakarta Sans', 'plus-jakarta-sans', '200 800'],
    ['JetBrains Mono', 'jetbrains-mono', '400 800'],
  ]) {
    for (const [subset, range] of [['latin', 'U+0000-00FF'], ['vietnamese', 'U+1EA0-1EF9']]) {
      const src = `url('/fonts/${slug}-${subset}-variable.woff2') format('woff2')`
      const faces = sheet.fontFaces.map((face) => Object.fromEntries(face.map(({ property, value }) => [property, value])))
      const face = faces.find((item) => item.src === src)
      assert.ok(face, `Thiếu font tự host ${slug}/${subset}`)
      assert.equal(face['font-family'], `'${family}'`)
      assert.equal(face['font-style'], 'normal')
      assert.equal(face['font-display'], 'swap')
      assert.equal(face['font-weight'], weight)
      assert.ok(face['unicode-range'].split(/,\s*/).includes(range))
    }
  }
  assert.doesNotMatch(stripComments(css), /url\(\s*['"]?(?:https?:)?\/\//i)
})

test('body 16px có line-height 1.65 và các đoạn compact giữ ngoại lệ', () => {
  for (const selector of ['.page-description', '.learning-heading p', '.learning-block p']) {
    size(selector, '16px')
    assert.equal(value(selector, 'line-height'), '1.65', `${selector} line-height`)
  }
  size(':where(.adaptive-visualizer) .visualizer-placeholder p', '14px')
  assert.equal(value(':where(.adaptive-visualizer) .visualizer-placeholder p', 'line-height'), '1.8')
  size('.array-operation-card p', '14px')
  size('.dashboard-description', '15px')
  assert.equal(value('.dashboard-description', 'line-height'), '1.65')
})

test('control chính dùng cỡ 14px, vẫn có vùng chạm và focus', () => {
  for (const selector of ['.primary-button', '.control-button', '.back-button']) {
    size(selector, '14px')
    assert.equal(value(selector, 'line-height'), '1.5', `${selector} line-height`)
    assert.equal(value(selector, 'min-height'), '44px', `${selector} vùng chạm`)
  }
  assert.deepEqual(declarationValues(css, ':focus-visible', 'outline'), ['2px solid var(--av-focus)'])
  assert.equal(value('.library-chip[aria-pressed="true"]', 'font-weight'), '700')
  assert.equal(value('.speed-option input:checked + span', 'font-weight'), '700')
  assert.ok(Number(value('.nav-item', 'font-weight')) < 600)
  assert.ok(Number(value('.nav-item.active', 'font-weight')) >= 600)
})

test('mã giả mono 14px có line-height 1.65 và vẫn cuộn ngang', () => {
  const selector = '.learning-block pre code'
  size(selector, '14px')
  assert.equal(value(selector, 'line-height'), '1.65')
  assert.equal(value(selector, 'font-family'), 'var(--font-mono)')
  assert.equal(value(selector, 'white-space'), 'pre')
  assert.equal(value('.learning-block pre', 'overflow-x'), 'auto')
})

test('heading, nhãn và metadata dùng đúng cấp typography', () => {
  for (const [selector, pixels] of [
    ['.learning-block h4', 16], ['.learning-heading h3', 18],
    ['.array-operation-card label', 14], ['.stack-operations .array-operation-card label', 14],
    ['.array-status', 14], ['.array-cell-index', 13], ['.complexity-card p', 14],
    ['.complexity-card > span', 12], ['.complexity-heading span', 12], ['.stat-card span', 12],
    ['.page-footer', 12], ['.eyebrow', 12],
  ]) size(selector, `${pixels}px`)
  assert.equal(value('.learning-heading h3', 'font-weight'), '600')
  assert.equal(value('.learning-heading h3', 'line-height'), '1.35')
  assert.equal(value('.learning-block h4', 'font-weight'), '600')
  assert.equal(value('.learning-block h4', 'line-height'), '1.4')
})

test('hero, tiêu đề trang và section theo đúng các ngưỡng shell', () => {
  size('.dashboard-hero h2', 'clamp(30px, 4.4vw, 55px)')
  size('.dashboard-hero h2', 'clamp(30px, 8vw, 44px)', mobile)
  assert.equal(value('.dashboard-hero h2', 'font-weight'), '800')
  assert.equal(value('.dashboard-hero h2', 'line-height'), '1.13')
  assert.equal(value('.dashboard-hero h2', 'letter-spacing'), '-.055em')
  size('.page-heading h2', '28px')
  size('.page-heading h2', '24px', tablet)
  size('.page-heading h2', '24px', mobile)
  for (const selector of ['.section-heading :is(h2, h3)', '.visualizer-heading h2', '.visualizer-header h2']) {
    size(selector, '24px')
    size(selector, '20px', mobile)
  }
})

test('giữ cỡ giá trị kỹ thuật và geometry của các visualizer', () => {
  for (const [selector, pixels] of [
    ['.array-cell-value', 22], ['.stack-cell-value', 20], ['.queue-cell-value', 20],
    ['.linked-list-node-value', 22], ['.bar-value', 12], ['.bst-node-label', 13],
    ['.hash-entry-label', 13], ['.graph-vertex-label', 14], ['.hash-row-index', 12], ['.graph-matrix', 13],
    ['.algorithm-symbol', 20], ['.structure-card-icon', 20], ['.stat-card strong', 21],
  ]) size(selector, `${pixels}px`)
  assert.equal(value('.array-cell-value', 'font-weight'), '700')
  assert.deepEqual(declarationValues(css, '.bar-value', 'font-size'), ['12px'])
  assert.equal(value('.array-matrix-row', 'grid-template-columns'), 'repeat(3, minmax(0, 1fr))')
  assert.equal(value('.stack-cell-value', 'overflow-wrap'), 'anywhere')
  assert.equal(value('.linked-list-node', 'flex'), '0 0 124px')
  assert.equal(value('.queue-cell', 'flex'), '0 0 88px')
})

test('chỉ marker cố định và nhãn kỹ thuật của Graph được dưới 12px', () => {
  size('.dashboard-demo-text', '18px')
  const allowed = [
    ['.search-cell-marker', '10px'],
    ['.bst-node-height', '10px'], ['.graph-entry-marker', '10px'],
    ['.graph-bfs-queue-tag', '11px'], ['.graph-dfs-stack-time', '11px'], ['.graph-dfs-stack-tag', '11px'],
  ]
  const actual = sheet.rules.flatMap(({selectors, declarations}) => declarations
    .filter(({property, value: declaration}) => property === 'font-size' && /^(?:[1-9]|1[01])px$/.test(resolved(declaration)))
    .flatMap(({value: declaration}) => selectors.map((selector) => [selector, resolved(declaration)])))
  assert.deepEqual(actual.sort(), allowed.sort())
})

async function withStyledTemplate(check) {
  const window = new Window({ settings: { disableCSSFileLoading: true } })
  try {
    const { document } = window
    document.body.innerHTML = template
    const style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
    check((selector) => {
      const element = document.querySelector(selector)
      assert.ok(element, `Thiếu phần tử ${selector} trong template`)
      return window.getComputedStyle(element)
    }, window)
  } finally {
    await window.happyDOM.close()
  }
}

test('B04: đoạn Learning Panel thắng cascade placeholder trong template thật', async () => {
  await withStyledTemplate((computed, window) => {
    const { document } = window
    initLearningPanels(document)
    for (const id of ['sorting', 'search', 'bst', 'hash-table', 'graph']) {
      const picker = document.querySelector(`#${id}-section [data-learning-select]`)
      const pane = document.querySelector(`#${id}-section [data-learning-pane="knowledge"]`)
      assert.ok(picker && pane?.hidden, `Pane kiến thức ${id} ban đầu ẩn`)
      picker.value = 'knowledge'
      picker.dispatchEvent(new window.Event('change', { bubbles: true }))
      assert.equal(pane.hidden, false, `Pane kiến thức ${id} được chọn`)
      for (const paragraph of ['.learning-heading p', '.learning-block p']) {
        const selector = `#${id}-learning ${paragraph}`
        const { fontSize, lineHeight, maxWidth } = computed(selector)
        assert.deepEqual([fontSize, lineHeight, maxWidth], ['16px', '1.65', 'none'], selector)
      }
    }
    const { fontSize, lineHeight } = computed('#visualizer-description')
    assert.deepEqual([fontSize, lineHeight], ['14px', '1.8'], 'Đoạn mô tả trong placeholder')
  })
})

test('B05: ô tìm kiếm, nhãn bước và trạng thái Queue đều có typography 14px/1.5', async () => {
  await withStyledTemplate((computed) => {
    const selectors = [
      '#search-target', '#sorting-section .step-label', '#queue-status', 'label[for="search-step-slider"]',
    ]
    const actual = selectors.map((selector) => {
      const { fontSize, lineHeight, fontWeight } = computed(selector)
      return { selector, fontSize, lineHeight, fontWeight }
    })
    assert.deepEqual(actual, [
      { selector: '#search-target', fontSize: '14px', lineHeight: '1.5', fontWeight: 'normal' },
      { selector: '#sorting-section .step-label', fontSize: '14px', lineHeight: '1.5', fontWeight: '600' },
      { selector: '#queue-status', fontSize: '14px', lineHeight: '1.5', fontWeight: 'normal' },
      { selector: 'label[for="search-step-slider"]', fontSize: '14px', lineHeight: '1.5', fontWeight: 'normal' },
    ])
  })
  assert.equal(value('.search-toolbar input', 'min-height'), '44px')
  assert.equal(value('.step-label', 'min-width'), '84px')
  assert.equal(value('.queue-status', 'min-height'), '24px')
})
