import test from 'node:test'
import assert from 'node:assert/strict'
import { contrastRatio } from './helpers/contrast.js'
import { readStyle, parseStylesheet } from './helpers/css-tokens.js'

const rules = parseStylesheet(readStyle()).rules
const declarations = selector => Object.fromEntries(rules.filter(rule => rule.selectors.includes(selector)).flatMap(rule => rule.declarations.map(({ name, property, value }) => [property ?? name, value])))
const shell = declarations('.page-shell')
const sidebar = declarations('.sidebar')

test('Rail và nội dung dùng cùng token 72px, flyout fixed dùng token 256px', () => {
  assert.equal(sidebar.width, 'var(--sidebar-width-collapsed)')
  assert.equal(shell['margin-left'], sidebar.width)
  assert.equal(declarations('.nav-flyout')['inline-size'], 'var(--sidebar-width)')
  assert.equal(declarations('.nav-flyout').position, 'fixed')
  assert.equal(declarations('.nav-flyout')['overflow-y'], 'auto')
  assert.equal(declarations('.nav-flyout')['overscroll-behavior'], 'contain')
})

for (const selector of ['.rail-item', '.nav-item', '.nav-subitem', '.sidebar-collapse']) {
  test(selector + ' có mục tiêu 44px, vòng focus hiển thị và dùng token chung', () => {
    assert.equal(declarations(selector)['min-block-size'], '44px')
    assert.equal(declarations(selector)['border-radius'], 'var(--ui-control-radius)')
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

test('Nhóm hiện tại có vạch hình học, và mục hiện tại có chữ đậm hơn', () => {
  const marker = declarations('.rail-item.active::before')
  const active = declarations('.nav-subitem.active')
  assert.equal(marker['inline-size'], '3px')
  assert.equal(marker.background, 'currentColor')
  assert.equal(active.background, 'var(--av-nav-active-bg)')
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
