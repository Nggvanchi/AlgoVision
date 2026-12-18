import test from 'node:test'
import assert from 'node:assert/strict'
import { contrastRatio } from './helpers/contrast.js'
import { readStyle, parseStylesheet } from './helpers/css-tokens.js'

const rules = parseStylesheet(readStyle()).rules
const declarations = selector => Object.fromEntries(rules.filter(rule => rule.selectors.includes(selector)).flatMap(rule => rule.declarations.map(({ name, property, value }) => [property ?? name, value])))
const shell = declarations('.page-shell')
const sidebar = declarations('.sidebar')
const root = declarations(':root')
const navigation = declarations('.app-layout')

test('Rail và nội dung dùng chung token, flyout fixed có bề rộng riêng', () => {
  assert.equal(sidebar.width, 'var(--sidebar-width-collapsed)')
  assert.equal(shell['margin-left'], sidebar.width)
  assert.equal(declarations('.nav-flyout')['inline-size'], 'var(--sidebar-width)')
  assert.equal(declarations('.nav-flyout').position, 'fixed')
  assert.equal(declarations('.nav-flyout')['overflow-y'], 'auto')
  assert.equal(declarations('.nav-flyout')['overscroll-behavior'], 'contain')
  assert.match(root['--sidebar-width-collapsed'], /^(?:72|73|74|75|76)px$/)
  assert.ok(Number.parseFloat(root['--sidebar-width']) >= 256 && Number.parseFloat(root['--sidebar-width']) <= 280)
})

for (const selector of ['.rail-item', '.nav-item', '.nav-subitem', '.sidebar-collapse']) {
  test(selector + ' có mục tiêu tối thiểu 44px, vòng focus hiển thị và dùng token chung', () => {
    assert.equal(declarations(selector)['min-block-size'], selector === '.rail-item' ? 'var(--nav-target)' : '44px')
    assert.equal(declarations(selector)['border-radius'], 'var(--nav-radius)')
    assert.match(declarations(selector + ':focus-visible').outline, /2px solid var\(--av-focus\)/)
    assert.equal(declarations(selector + ':focus-visible')['outline-offset'], '-2px')
  })
}

test('Drawer dùng transform, nền khóa cuộn chỉ khi modal mở và rail desktop giữ nguyên kích thước', () => {
  const drawer = declarations('[data-taskbar-mobile] .sidebar')
  assert.equal(drawer.width, 'min(296px, 100%)')
  assert.match(drawer.transition, /transform var\(--fx-overlay-open\)/)
  assert.doesNotMatch(drawer.transition, /width|margin/)
  assert.equal(declarations('[data-taskbar-mobile].is-sidebar-collapsed .sidebar').visibility, 'hidden')
  assert.equal(declarations('body:has([data-taskbar-mobile]:not(.is-sidebar-collapsed))').overflow, 'hidden')
  assert.equal(declarations('[data-taskbar-mobile] .page-shell')['margin-left'], '0')
})

test('Flyout và tooltip dùng transform/opacity, tách khỏi hình học nội dung', () => {
  const flyout = declarations('.nav-flyout')
  const tooltip = declarations('.sidebar-tooltip')
  assert.match(flyout.transition, /opacity.*transform/)
  assert.doesNotMatch(flyout.transition, /width|margin|height/)
  assert.equal(tooltip['pointer-events'], 'none')
  assert.equal(tooltip['font-size'], 'var(--ui-note)')
  assert.equal(declarations('.sidebar-tooltip.is-visible').visibility, 'visible')
})

test('Rail có mục tiêu vuông, icon căn giữa và trạng thái hiện tại dùng màu thay cho vạch', () => {
  const rail = declarations('.rail-item')
  const selected = rules.find(({ selectors }) => selectors.some(selector =>
    selector.includes('.rail-item.active') && selector.includes('.nav-subitem.active')))?.selectors[0]
  assert.equal(rail['inline-size'], rail['min-block-size'])
  assert.equal(rail['justify-content'], 'center')
  assert.equal(navigation['--nav-target'], '48px')
  assert.equal(navigation['--nav-glyph'], '22px')
  assert.equal(navigation['--nav-radius'], '12px')
  assert.equal(declarations('.rail-item.active::before').content, undefined)
  assert.equal(declarations(selected)['background-color'], 'var(--ui-action-selected)')
  assert.equal(declarations(selected).color, 'var(--ui-action-ink)')
  const active = declarations('.nav-subitem.active')
  assert.ok(Number(active['font-weight']) > Number(declarations('.nav-subitem')['font-weight']))
})

for (const [name, ink, base, hover] of [
  ['Light', '#181633', '#ffffff', '#f0e9fc'],
  ['Dark', '#f5f0ff', '#1e1e2e', '#302444'],
]) {
  test(name + ' có chữ điều hướng trên bề mặt và nền hover đạt AA', () => {
    assert.equal(declarations('.nav-subitem').color, 'var(--ui-heading-ink)')
    assert.equal(declarations('.nav-flyout').background, 'var(--ui-surface)')
    assert.ok(contrastRatio(ink, base) >= 4.5)
    assert.ok(contrastRatio(ink, hover) >= 4.5)
  })
}
