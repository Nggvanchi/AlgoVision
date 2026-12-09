import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { readStyle, parseStylesheet, rootTokens } from './helpers/css-tokens.js'
import { contrastRatio } from './helpers/contrast.js'

const css = readStyle()
const sheet = parseStylesheet(css)

function lastValue(selector, property, media = null) {
  return sheet.rules.filter((rule) => rule.media === media && rule.selectors.includes(selector))
    .flatMap((rule) => rule.declarations.filter((declaration) => declaration.property === property).map((declaration) => declaration.value)).at(-1)
}

test('UI5-P3B: Command Palette (#global-search) có header .global-search-head chứa tiêu đề và nút Đóng', async () => {
  const html = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')
  const dialog = html.match(/<dialog id="global-search"[\s\S]*?<\/dialog>/u)?.[0] ?? ''
  assert.match(dialog, /<div class="global-search-head">[\s\S]*?id="global-search-title"[\s\S]*?id="global-search-close"[\s\S]*?<\/div>/u)
  assert.equal(lastValue('.global-search-head', 'display'), 'flex')
  assert.equal(lastValue('.global-search-head', 'justify-content'), 'space-between')
  assert.equal(lastValue('#global-search', 'border-radius'), '22px')
  assert.equal(lastValue('#global-search-results button', 'width'), '100%')
  assert.equal(lastValue('#global-search-open kbd', 'font-size'), 'var(--av-fs-label)')
})

test('UI5-P3B: Library filters dùng bề mặt Soft Bento và thẻ có shadow + reduced-motion', () => {
  assert.equal(lastValue('.library-filters', 'border-radius'), '18px')
  assert.equal(lastValue('.library-filters', 'background'), 'var(--av-surface-1)')
  assert.equal(lastValue('.library-filters', 'box-shadow'), 'var(--shadow-card)')
  assert.equal(lastValue('.algorithm-card', 'box-shadow'), 'var(--shadow-card)')
  assert.equal(lastValue('.algorithm-card:hover', 'transform', '@media (prefers-reduced-motion: reduce)'), 'none')
  assert.equal(lastValue('button.structure-card:hover', 'transform', '@media (prefers-reduced-motion: reduce)'), 'none')
})

test('UI5-P3B: Sidebar .brand có đường phân cách đáy đồng bộ footer', () => {
  assert.equal(lastValue('.brand', 'border-bottom'), '1px solid var(--border)')
})


const { tokens } = rootTokens(css)
const themed = new Map(sheet.rules.filter(({ media, selectors }) =>
  media === '@supports (color: light-dark(white, black))' && selectors.length === 1 && selectors[0] === ':root'
).flatMap(({ declarations }) => declarations.map(({ property, value }) => [property, value])))

function resolveColor(value, scheme) {
  const token = /^var\((--[\w-]+)\)$/.exec(value)
  if (token) return resolveColor(themed.get(token[1]) ?? tokens.get(token[1]), scheme)
  const pair = /^light-dark\((#[\da-f]+), (#[\da-f]+)\)$/i.exec(value)
  return pair ? pair[scheme === 'dark' ? 2 : 1] : value
}

test('UI5-P3B: viền kết quả nhận diện được trong hai theme và mọi trạng thái', () => {
  const result = '#global-search-results button'
  const border = lastValue(result, 'border') ?? lastValue('.dashboard-chip', 'border')
  assert.equal(border, '1px solid var(--border-control)')
  const dialog = lastValue('#global-search', 'background')
  const normal = lastValue(result, 'background')
  const focus = lastValue('button:focus-visible', 'outline').split(' ').at(-1)
  for (const scheme of ['light', 'dark']) {
    const check = (foreground, background, minimum) => {
      const ratio = contrastRatio(resolveColor(foreground, scheme), resolveColor(background, scheme))
      assert.ok(ratio >= minimum, `${scheme} ${foreground}/${background}: ${ratio.toFixed(3)}:1 < ${minimum}:1`)
    }
    check('var(--border-control)', dialog, 3)
    check('var(--border-control)', normal, 3)
    check(lastValue(result, 'color') ?? lastValue('.dashboard-chip', 'color'), normal, 4.5)
    for (const state of [':hover', ':focus-visible']) {
      const selector = result + state
      const active = lastValue(selector, 'background')
      check(lastValue(selector, 'border-color'), dialog, 3)
      check(lastValue(selector, 'border-color'), active, 3)
      check(lastValue(selector, 'color'), active, 4.5)
    }
    check(focus, dialog, 3)
  }
})

test('UI5-P3B: nền hover của nút mở Palette thắng nền mặc định của ID', () => {
  assert.equal(lastValue('#global-search-open', 'background'), 'var(--av-surface-1)')
  assert.equal(lastValue('#global-search-open:hover', 'background'), lastValue('.dashboard-chip:hover', 'background'))
})

test('UI5-P3B: main mobile chừa đủ chỗ cho thanh sticky và cuộn focus phía dưới thanh', () => {
  const mobile = '@media (max-width: 767px)'
  const height = lastValue('.mobile-bar', 'height', mobile)
  assert.equal(height, '64px')
  assert.equal(lastValue('.main-content', 'padding-top', mobile), height)
  assert.equal(lastValue('html', 'scroll-padding-top', mobile), height)
  assert.equal(lastValue('.main-content', 'padding-top', '@media (min-width: 768px) and (max-width: 1279px)'), undefined)
})
