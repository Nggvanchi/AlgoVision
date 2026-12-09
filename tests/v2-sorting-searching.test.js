import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Window } from 'happy-dom'
import { readStyle, parseStylesheet, rootTokens } from './helpers/css-tokens.js'
import { contrastRatio } from './helpers/contrast.js'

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
