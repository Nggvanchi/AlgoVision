import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { blend, contrastRatio } from './helpers/contrast.js'
import { declarationValues, parseStylesheet, readStyle, rootTokens } from './helpers/css-tokens.js'

const css = readStyle()
const rules = parseStylesheet(css).rules
const { tokens } = rootTokens(css)
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8')
const template = readFileSync(new URL('../public/templates/app.html', import.meta.url), 'utf8')

const enhancements = rules.filter(({ media }) => media?.startsWith('@supports (color: light-dark('))
const themed = new Map(enhancements
  .filter(({ selectors }) => selectors.length === 1 && selectors[0] === ':root')
  .flatMap(({ declarations }) => declarations.map(({ property, value }) => [property, value])))

function resolve(value, scheme) {
  const pair = /^light-dark\((#[\da-f]+), (#[\da-f]+)\)$/i.exec(value)
  if (pair) return pair[scheme === 'dark' ? 2 : 1]
  const alias = /^var\((--[\w-]+)\)$/.exec(value)
  return alias ? resolve(themed.get(alias[1]) ?? tokens.get(alias[1]), scheme) : value
}

const color = (name, scheme = 'dark') => resolve(`var(${name})`, scheme)

test('khai báo System sớm và có fallback Light khi thiếu light-dark()', () => {
  assert.match(index, /<head>\s*<meta charset="UTF-8"\s*\/>\s*<meta name="color-scheme" content="light dark"\s*\/>/)
  assert.match(index, /<html lang="vi">/)
  assert.equal(rules.find(({ selectors }) => selectors[0] === ':root').declarations
    .find(({ property }) => property === 'color-scheme').value, 'light')
  assert.equal(themed.get('color-scheme'), 'light dark')
  for (const scheme of ['light', 'dark']) {
    assert.ok(enhancements.some(({ selectors, declarations }) => selectors.includes(`:root[data-theme="${scheme}"]`) &&
      declarations.some(({ property, value }) => property === 'color-scheme' && value === scheme)))
  }
})

test('hai nút theme và motion sau breadcrumb, giữ vùng chạm và focus', () => {
  const topbar = template.match(/<main[^>]*id="main-content"[^>]*>\s*<header class="topbar">([\s\S]*?)<\/header>/)?.[1]
  assert.ok(topbar)
  assert.match(topbar, /<ol class="breadcrumb">[\s\S]*?<\/ol>\s*<\/nav>\s*<div class="theme-picker">/)
  for (const id of ['theme-toggle', 'motion-toggle']) {
    assert.equal([...template.matchAll(new RegExp(`id="${id}"`, 'g'))].length, 1)
    assert.match(topbar, new RegExp(`<button type="button" id="${id}" aria-label="[^"]+"`))
  }
  assert.deepEqual(declarationValues(css, '.theme-picker button', 'min-height'), ['44px'])
  assert.deepEqual(declarationValues(css, '.theme-picker button', 'min-width'), ['44px'])
  assert.deepEqual(declarationValues(css, '.theme-picker button', 'max-width'), ['100%'])
  assert.deepEqual(declarationValues(css, ':focus-visible', 'outline'), ['2px solid var(--av-focus)'])
  assert.match(main, /function startApp\(\)\s*\{[^}]*\binitTheme\(document\)/)
  assert.match(main, /bootApp\([^\n]*\{ start: startApp \}\)/)
})

test('giá trị Light giữ đúng palette BASE khi hỗ trợ light-dark()', () => {
  const light = {
    '--av-bg': '#f1f5f9', '--av-sidebar': '#ffffff', '--av-surface-1': '#ffffff',
    '--av-surface-2': '#f8fafc', '--av-surface-3': '#e2e8f0', '--av-border': '#cbd5e1',
    '--av-text': '#0f172a', '--av-text-muted': '#334155', '--av-text-subtle': '#475569',
    '--av-primary': '#6d28d9', '--av-primary-hover': '#5b21b6', '--av-primary-text': '#6d28d9',
    '--av-primary-line': '#6d28d9', '--av-focus': '#6d28d9', '--av-accent': '#1d4ed8',
    '--av-accent-text': '#1d4ed8', '--av-success': '#166534', '--av-warning': '#a16207',
    '--av-danger': '#b91c1c', '--av-nav-active-text': '#6d28d9', '--av-nav-active-bg': '#ede9fe',
    '--state-active': '#a16207', '--bar-cue': '#0d0f15',
  }
  for (const [name, value] of Object.entries(light)) assert.equal(color(name, 'light').toLowerCase(), value, name)
})

test('Dark đạt AA cho chữ, viền điều khiển, focus và cue của các mô phỏng', () => {
  const panel = color('--av-surface-1')
  assert.notEqual(panel, color('--av-surface-1', 'light'), 'Dark phải áp dụng palette riêng')
  const value = (selector, property) => declarationValues(css, selector, property).at(-1)
  const pairs = [
    ['chữ chính/nền', color('--av-text'), color('--av-bg'), 4.5],
    ['chữ phụ/nền', color('--av-text-muted'), color('--av-surface-3'), 4.5],
    ['chữ nhỏ/nền', color('--av-text-subtle'), color('--av-surface-3'), 4.5],
    ['mục điều hướng đang chọn', color('--av-nav-active-text'), color('--av-nav-active-bg'), 4.5],
    ['chữ nút chính', resolve(value('.primary-button', 'color'), 'dark'), color('--av-primary'), 4.5],
    ['chữ nút chính khi hover', resolve(value('.primary-button', 'color'), 'dark'), color('--av-primary-hover'), 4.5],
    ['viền select', color('--border-control'), panel, 3],
    ['vòng focus', color('--av-focus'), color('--av-surface-3'), 3],
    ['Sorting cue so sánh', color('--bar-cue'), value('.array-bar.is-comparing', 'background'), 3],
    ['Sorting cue đổi chỗ', color('--bar-cue'), value('.array-bar.is-swapped', 'background').split(' ').at(-1), 3],
    ['Sorting cue hoàn tất', color('--bar-cue'), value('.array-bar.is-sorted', 'background'), 3],
    ['Searching đang xét', value('.search-cell.is-current', 'color'), value('.search-cell.is-current', 'background'), 4.5],
    ['Searching đã kiểm tra', color('--av-accent-text'), color('--av-surface-3'), 4.5],
    ['BST/Hash/Graph đường đi', color('--av-accent-text'), panel, 3],
    ['BST/Hash/Graph đang xét', color('--state-active'), panel, 3],
    ['BST/Hash/Graph hoàn tất', color('--av-success'), panel, 3],
    ['Graph dấu hoàn tất', color('--av-text'), blend(color('--av-success'), 0.22, panel), 4.5],
  ]
  for (const [selector, property] of [
    ['.search-cell.is-found', '--av-success'],
    ['.array-status', '--av-success'],
    ['.array-status[data-state="error"]', '--av-danger'],
    ['#stack-status.is-error', '--av-danger'],
    ['#linked-list-status[data-type="error"]', '--av-danger'],
  ]) {
    assert.equal(value(selector, 'color'), `var(${property})`)
    const ink = enhancements.find(({ selectors }) => selectors.includes(selector))
      ?.declarations.find((declaration) => declaration.property === property)?.value
    assert.equal(resolve(ink, 'light').toLowerCase(), tokens.get(property).toLowerCase())
    pairs.push([selector, resolve(ink, 'dark'), value(selector, 'background'), 4.5])
  }
  for (const [role, foreground, background, min] of pairs) {
    const ratio = contrastRatio(foreground, background)
    assert.ok(ratio >= min, `${role}: ${ratio.toFixed(2)}:1, yêu cầu ${min}:1`)
  }
})

test('Dark giữ tương phản tốc độ khi hover/checked/focus và bộ chọn Learning Panel', () => {
  const value = (selector, property) => declarationValues(css, selector, property).at(-1)
  const paint = (selector, property) => resolve(value(selector, property), 'dark')
  const hover = paint(':where(.adaptive-visualizer) .speed-option input:hover:not(:checked):not(:disabled) + span', 'background')
  const checkedSelector = '.speed-option input:checked + span'
  const checked = paint(checkedSelector, 'background')
  const focus = resolve(value('.speed-option input:focus-visible + span', 'outline').split(' ').at(-1), 'dark')
  const learning = '.learning-panel-picker select'
  const panel = paint(learning, 'background')
  assert.equal(panel, color('--av-surface-1'))
  for (const [foreground, background, min] of [
    [paint('.speed-option span', 'color'), hover, 4.5],
    [paint(checkedSelector, 'color'), checked, 4.5],
    [paint(checkedSelector, 'border-color'), checked, 3],
    [focus, hover, 3],
    [focus, checked, 3],
    [focus, panel, 3],
    [paint(learning, 'color'), panel, 4.5],
    [resolve(value(learning, 'border').split(' ').at(-1), 'dark'), panel, 3],
  ]) assert.ok(contrastRatio(foreground, background) >= min, `${foreground}/${background} cần đạt ${min}:1`)
})

test('Motion giảm transition và cuộn ở root, drawer, overlay và pseudo-elements, giữ media OS', () => {
  const preferences = rules.find(({ selectors }) => selectors.includes(':root[data-motion] *'))
  assert.deepEqual(preferences.selectors, [':root[data-motion]', ':root[data-motion] *', ':root[data-motion] *::before', ':root[data-motion] *::after'])
  const os = rules.find(({ media, selectors }) => media === '@media (prefers-reduced-motion: reduce)' && selectors.includes('*'))
  assert.deepEqual(preferences.declarations, os.declarations)
})

test('Bề mặt Palette, Dashboard và Graph giữ tương phản ở Light/Dark', () => {
  const value = (selector, property) => declarationValues(css, selector, property).at(-1)
  for (const scheme of ['light', 'dark']) {
    const canvas = resolve(value('.graph-frame', 'background'), scheme)
    const panel = color('--panel', scheme)
    const page = color('--av-bg', scheme)
    const palette = resolve(value('#global-search', 'background'), scheme)
    const input = resolve(value('.library-search-input', 'background'), scheme)
    const hero = resolve(value('.dashboard-hero', 'background'), scheme)
    const focus = color('--av-focus', scheme)
    const pairs = [
      ['chữ hộp thoại', value('#global-search', 'color'), palette, 4.5],
      ['trạng thái kết quả', value('#global-search [role="status"]', 'color'), palette, 4.5],
      ['nút kết quả', value('.dashboard-chip', 'color'), palette, 4.5],
      ['nút kết quả hover', value('.dashboard-chip', 'color'), color('--av-surface-2', scheme), 4.5],
      ['viền ô tìm', value('.library-search-input', 'border').split(' ').at(-1), input, 3],
      ['gợi ý nhập', value('.library-search-input::placeholder', 'color'), input, 4.5],
      ['focus hộp thoại', focus, palette, 3],
      ['focus opener', focus, page, 3],
      ['mô tả Dashboard', value('.dashboard-description', 'color'), hero, 4.5],
      ['CTA Dashboard', value('.dashboard-primary-button', 'color'), color('--av-primary', scheme), 4.5],
      ['focus CTA Dashboard', focus, hero, 3],
      ['chữ kết quả Graph', value('.stat-card strong', 'color'), panel, 4.5],
      ['viền canvas Graph', value('.graph-frame', 'border-color'), panel, 3],
      ['nhãn canvas Graph', value('.graph-vertex-label', 'fill'), color('--panel-hover', scheme), 4.5],
      ['Graph trống', value('.graph-empty', 'fill'), canvas, 4.5],
      ['dấu đỉnh đang xét', value('.graph-vertex-marker', 'fill'), canvas, 4.5],
      ['cạnh Graph', value('.graph-edge', 'stroke'), canvas, 3],
      ['cạnh Graph đang xét', value('.graph-edge.is-current', 'stroke'), canvas, 3],
      ['vòng Graph hoàn tất', value('.graph-vertex-ring', 'stroke'), canvas, 3],
    ]
    for (const [role, foreground, background, minimum] of pairs) {
      const ratio = contrastRatio(resolve(foreground, scheme), background)
      assert.ok(ratio >= minimum, `${scheme} ${role}: ${ratio.toFixed(2)}:1 < ${minimum}:1`)
    }
  }
})

test('UI5 Sorting/Searching: bề mặt thẻ và ô trung tính giữ tương phản, control giữ focus', () => {
  const value = (selector, property) => declarationValues(css, selector, property).at(-1)
  const scope = ':where(#sorting-section, #search-section)'
  const stat = `${scope} .stat-card`
  const picker = `${scope} .learning-panel-picker`
  const controlRadius = 'var(--av-radius-control)'
  for (const selector of ['.size-control select', '.search-toolbar input', '#search-algorithm', '.search-cell', stat]) {
    assert.equal(value(selector, 'border-radius'), controlRadius, selector)
  }
  assert.equal(value('.search-cell', 'background'), 'var(--av-surface-2)')
  assert.equal(value(stat, 'background'), 'var(--av-surface-2)')

  for (const scheme of ['light', 'dark']) {
    const paint = (selector, property) => resolve(value(selector, property), scheme)
    const panel = color('--panel', scheme)
    const cell = paint('.search-cell', 'background')
    const statSurface = paint(stat, 'background')
    const edge = resolve(value('.search-cell', 'border').split(' ').at(-1), scheme)
    const focus = resolve(value(':focus-visible', 'outline').split(' ').at(-1), scheme)
    for (const [foreground, background, min] of [
      [color('--text', scheme), cell, 4.5],
      [color('--muted', scheme), statSurface, 4.5],
      [color('--text', scheme), statSurface, 4.5],
      [paint(picker, 'color'), panel, 4.5],
      [edge, cell, 3],
      [edge, panel, 3],
      [focus, panel, 3],
    ]) assert.ok(contrastRatio(foreground, background) >= min, `${scheme}: ${foreground}/${background} cần đạt ${min}:1`)
  }
})

test('UI5 Searching: viền kép của kết quả và mẫu chú giải dùng cùng cue, không cần quầng ngoài', () => {
  const value = (selector, property) => declarationValues(css, selector, property).at(-1)
  const cell = value('.search-cell.is-found', 'box-shadow')
  assert.equal(cell, value('.search-legend-dot.is-found', 'box-shadow'))
  const rings = cell.split(',').map((ring) => ring.trim())
  assert.equal(rings.length, 2)
  for (const ring of rings) assert.match(ring, /^inset /)
  assert.match(value('.search-cell.is-eliminated', 'border'), /\bdashed\b/)
  assert.equal(value('.search-cell.is-checked', 'border-style'), 'dashed')
})

test('Studio: bề mặt dữ liệu và playback giữ tương phản focus, nhãn và viền control', () => {
  const value = (selector, property) => declarationValues(css, selector, property).at(-1)
  const focus = value(':focus-visible', 'outline').split(' ').at(-1)
  const border = value('#search-algorithm', 'border').split(' ').at(-1)
  for (const surface of ['.studio-input', '.studio-playback']) {
    const background = value(surface, 'background')
    assert.equal(background, 'var(--av-surface-2)')
    for (const scheme of ['light', 'dark']) {
      const bg = resolve(background, scheme)
      for (const [paint, ratio] of [[focus, 3], [border, 3], ['var(--av-text-muted)', 4.5]]) {
        assert.ok(contrastRatio(resolve(paint, scheme), bg) >= ratio, `${surface} ${scheme}: ${paint}`)
      }
    }
  }
  for (const selector of ['.primary-button', '.control-button', '.size-control select', '.search-toolbar input', '#search-algorithm', '.speed-option span', '.learning-panel-picker select']) {
    assert.ok(Number.parseFloat(value(selector, 'min-height')) >= 44, selector)
  }
  assert.equal(value('.step-slider input[type="range"]', 'height'), '44px')
})

test('Studio dùng đúng gradient R4 cho Light, Dark và System trong mọi canvas', () => {
  // Lab dùng surface phẳng. System lấy color-scheme từ trình duyệt, Light và Dark có ưu tiên rõ ràng.
  assert.equal(tokens.get('--studio-canvas'), 'var(--av-surface-1)')
  assert.equal(color('--av-surface-1', 'light'), '#ffffff')
  assert.equal(color('--av-surface-1'), '#1e293b')
  assert.equal(color('--av-primary'), '#a78bfa')
  assert.equal(declarationValues(css, ':root[data-theme="light"]', 'color-scheme').at(-1), 'light')
  assert.equal(declarationValues(css, ':root[data-theme="dark"]', 'color-scheme').at(-1), 'dark')
  assert.ok(declarationValues(css, ':root', 'color-scheme').includes('light dark'))
  assert.ok(contrastRatio(color('--av-text'), color('--av-surface-1')) >= 4.5)
  for (const canvas of ['.array-bars', '.search-array', '.bst-tree-frame', '.hash-table-frame', '.graph-frame',
    '.studio-workspace > .visualizer-stage:is(.array-panel, .stack-panel, .queue-panel, .linked-list-panel)']) {
    assert.ok(rules.some(({ selectors, declarations }) => selectors.includes(canvas)
      && declarations.some(({ property, value }) => property === 'background-color' && value === 'var(--studio-canvas)')), canvas)
  }
})

test('Lab semantic palette: từng trạng thái có vai trò màu và cue hình học trên Light/Dark', () => {
  const value = (selector, property) => declarationValues(css, selector, property).at(-1)
  assert.equal(value('.search-cell.is-checked', 'border-style'), 'dashed')
  assert.equal(value('.search-cell.is-eliminated', 'color'), 'var(--av-text)')
  assert.equal(value('.hash-entry.is-path .hash-entry-box', 'stroke-dasharray'), '3 2')
  assert.equal(value('.graph-vertex.is-visited .graph-vertex-ring', 'stroke-dasharray'), '6 3')
  assert.equal(value('.graph-vertex-ring', 'stroke'), 'var(--av-success)')
  assert.equal(value('.array-bar.is-swapped', 'background').split(' ').at(-1), '#e9a8ef')

  for (const scheme of ['light', 'dark']) {
    const surface = color('--av-surface-1', scheme)
    const accent = color('--av-accent-text', scheme)
    assert.notEqual(accent, color('--av-primary-text', scheme), 'đường đã thăm dùng Blue riêng')
    assert.notEqual(accent, color('--av-success', scheme), 'đường đã thăm khác hoàn tất')
    for (const token of ['--av-accent-text', '--av-warning', '--av-success', '--av-danger']) {
      assert.ok(contrastRatio(color(token, scheme), surface) >= 3, `${scheme} ${token}`)
    }
    assert.ok(contrastRatio(accent, color('--av-surface-3', scheme)) >= 4.5)
  }
})
