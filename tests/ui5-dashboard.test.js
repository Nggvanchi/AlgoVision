import assert from 'node:assert/strict'
import test from 'node:test'
import { blend, contrastRatio } from './helpers/contrast.js'
import { parseStylesheet, readStyle, rootTokens } from './helpers/css-tokens.js'

const css = readStyle()
const { rules } = parseStylesheet(css)
const { tokens } = rootTokens(css)
const themed = new Map(rules
  .filter(({ selectors, media }) => selectors.includes(':root') && media?.startsWith('@supports (color: light-dark('))
  .flatMap(({ declarations }) => declarations.map(({ property, value }) => [property, value])))

function value(selector, property) {
  return rules.filter((rule) => !rule.media && rule.selectors.includes(selector))
    .flatMap(({ declarations }) => declarations.filter((item) => item.property === property))
    .at(-1)?.value
}

function resolve(value, scheme) {
  const alias = /^var\((--[\w-]+)\)$/.exec(value)
  if (alias) return resolve(themed.get(alias[1]) ?? tokens.get(alias[1]), scheme)
  const pair = /^light-dark\((#[\da-f]+), (#[\da-f]+)\)$/i.exec(value)
  return pair ? pair[scheme === 'dark' ? 2 : 1] : value
}

test('UI5 Hero: gradient tím–xanh có fallback và giữ tương phản chữ, focus, viền CTA', () => {
  const hero = '.dashboard-hero'
  const fallback = value(hero, 'background')
  assert.equal(fallback, 'var(--panel)')
  assert.match(value(hero, 'border-radius'), /^(24|28)px$/)
  const gradient = value(hero, 'background-image')
  const stops = /^linear-gradient\(\d+deg in srgb, (var\(--av-nav-active-bg\)), color-mix\(in srgb, (var\(--av-accent\)) (\d+)%, (var\(--panel\))\)\)$/.exec(gradient)
  assert.ok(stops, 'Gradient phải dùng các token đổi theo giao diện')
  const [, purple, blue, strength, surface] = stops
  assert.ok(Number(strength) > 0 && Number(strength) <= 12, 'Màu xanh chỉ nên pha nhẹ')

  for (const scheme of ['light', 'dark']) {
    const panel = resolve(surface, scheme)
    const tintedBlue = blend(resolve(blue, scheme), Number(strength) / 100, panel)
    const tintedPurple = resolve(purple, scheme)
    const samples = Array.from({ length: 21 }, (_, index) => blend(tintedBlue, index / 20, tintedPurple))
    const pairs = [
      ['tiêu đề', 'var(--text)', 4.5],
      ['mô tả', value('.dashboard-description', 'color'), 4.5],
      ['chữ nút viền', value('.dashboard-outline-button', 'color'), 4.5],
      ['focus', 'var(--av-focus)', 3],
      ['viền nút', value('.dashboard-outline-button', 'border-color'), 3],
    ]
    for (const [label, color, minimum] of pairs) {
      for (const background of [panel, ...samples]) {
        assert.ok(contrastRatio(resolve(color, scheme), background) >= minimum, `${scheme} · ${label} trên ${background}`)
      }
    }
  }
})

test('UI5 Bento: khung minh họa có lưới nhẹ và featured card giữ bề mặt, viền và bán kính', () => {
  assert.equal(value('.dashboard-demo', 'background'), 'var(--panel)')
  assert.match(value('.dashboard-demo-chart', 'background'), /^linear-gradient\(var\(--border\) 1px, transparent 1px\) 0 0\/100% 25%$/)
  assert.equal(value('.dashboard-card', 'background'), 'var(--panel)')
  assert.equal(value('.dashboard-card', 'box-shadow'), 'var(--shadow-card)')
  assert.equal(value('.dashboard-card', 'border-radius'), '16px')
})

// Resolve border declarations in source order within one specificity group.
function borderColor(selectors, fallback) {
  return rules
    .filter((rule) => !rule.media && rule.selectors.some((selector) => selectors.includes(selector)))
    .flatMap(({ declarations }) => declarations)
    .filter(({ property }) => property === 'border' || property === 'border-color')
    .at(-1)?.value.split(' ').at(-1) ?? fallback
}

function gradientBounds(scheme) {
  const gradient = value('.dashboard-hero', 'background-image')
  const stops = /^linear-gradient\(\d+deg in srgb, (var\(--av-nav-active-bg\)), color-mix\(in srgb, (var\(--av-accent\)) (\d+)%, (var\(--panel\))\)\)$/.exec(gradient)
  assert.ok(stops, 'Phải đo đúng gradient sRGB của Hero')
  const [, purple, blue, strength, surface] = stops
  const channels = (token) => resolve(token, scheme).slice(1).match(/../g).map((part) => Number.parseInt(part, 16))
  const panel = channels(surface)
  const tint = Number(strength) / 100
  const end = channels(blue).map((channel, i) => channel * tint + panel[i] * (1 - tint))
  const start = channels(purple)
  const bound = (choose, round) => '#' + start.map((channel, i) => round(choose(channel, end[i])).toString(16).padStart(2, '0')).join('')

  // Luminance tăng theo từng kênh nên hai cận chứa mọi điểm, kể cả màu pha lẻ.
  return [bound(Math.min, Math.floor), bound(Math.max, Math.ceil)]
}

function minimumContrastOnGradient(ink, [lower, upper]) {
  const brightness = (color) => contrastRatio(color, '#000')
  const closest = brightness(ink) <= brightness(lower) ? lower : brightness(ink) >= brightness(upper) ? upper : ink
  return contrastRatio(ink, closest)
}

const contrastStates = [
  { name: 'normal', hover: false, focus: false },
  { name: 'hover', hover: true, focus: false },
  { name: 'focus', hover: false, focus: true },
  { name: 'hover+focus', hover: true, focus: true },
]

test('UI5-P2D-R1 T01: chữ, viền và focus CTA chính đạt tương phản trên fallback và toàn gradient', () => {
  const normal = '.dashboard-primary-button'
  const hovered = '.dashboard-primary-button:hover'
  const scoped = '.dashboard-actions .dashboard-primary-button'
  const focus = value('button:focus-visible', 'outline')
  assert.equal(focus, '2px solid var(--av-focus)')
  assert.equal(value(hovered, 'background'), 'var(--av-primary-hover)')

  for (const scheme of ['light', 'dark']) {
    const fallback = resolve(value('.dashboard-hero', 'background'), scheme)
    const bounds = gradientBounds(scheme)

    for (const { name, hover, focus: focused } of contrastStates) {
      const background = resolve(value(hover ? hovered : normal, 'background'), scheme)
      const text = resolve(value(normal, 'color'), scheme)
      // The scoped rule and :hover both have specificity (0,2,0).
      const edge = resolve(borderColor(hover ? [scoped, hovered] : [scoped], borderColor([normal])), scheme)
      const label = `${scheme}/${name}`
      assert.ok(contrastRatio(text, background) >= 4.5, `${label}: chữ CTA < 4.5:1`)
      assert.ok(contrastRatio(edge, fallback) >= 3, `${label}: viền CTA trên fallback < 3:1`)
      assert.ok(minimumContrastOnGradient(edge, bounds) >= 3, `${label}: viền CTA trên gradient < 3:1`)
      if (focused) {
        const ring = resolve(focus.split(' ').at(-1), scheme)
        assert.ok(contrastRatio(ring, fallback) >= 3, `${label}: focus trên fallback < 3:1`)
        assert.ok(minimumContrastOnGradient(ring, bounds) >= 3, `${label}: focus trên gradient < 3:1`)
      }
    }
  }
  assert.equal(borderColor([scoped]), 'var(--av-primary-line)')
  assert.equal(borderColor([scoped, hovered]), 'var(--av-primary-line)')
})

test('UI5-P2D-R1 T02: viền, chữ và focus featured card đạt tương phản trong mọi trạng thái', () => {
  const card = '.dashboard-card'
  const hovered = 'button.dashboard-card:hover'
  const focus = value('button:focus-visible', 'outline')
  assert.equal(focus, '2px solid var(--av-focus)')
  assert.equal(value('button:focus-visible', 'outline-offset'), '2px')
  assert.equal(value(card, 'font'), 'inherit')
  assert.equal(value(card, 'background'), 'var(--panel)')
  assert.equal(value(hovered, 'background'), 'var(--panel-hover)')
  assert.equal(value(card, 'box-shadow'), 'var(--shadow-card)')
  assert.equal(value(card, 'border-radius'), '16px')
  assert.equal(value('.dashboard-card-title', 'font-size'), 'var(--av-fs-h3)')
  assert.equal(value('.dashboard-card-title', 'font-weight'), '600')
  assert.equal(value('.dashboard-card-description', 'font-size'), '14px')
  const inks = [card, '.dashboard-card-description', '.dashboard-card-kind', '.card-metric', '.card-metric code']

  for (const scheme of ['light', 'dark']) {
    const page = resolve('var(--av-bg)', scheme)
    for (const { name, hover, focus: focused } of contrastStates) {
      const surface = resolve(value(hover ? hovered : card, 'background'), scheme)
      const edge = resolve(borderColor(hover ? [hovered] : [card]), scheme)
      const label = `${scheme}/${name}`
      assert.ok(contrastRatio(edge, page) >= 3, `${label}: viền card trên nền trang < 3:1`)
      for (const selector of inks) {
        assert.ok(contrastRatio(resolve(value(selector, 'color'), scheme), surface) >= 4.5, `${label}: chữ ${selector} < 4.5:1`)
      }
      if (focused) {
        assert.ok(contrastRatio(resolve(focus.split(' ').at(-1), scheme), page) >= 3, `${label}: focus card < 3:1`)
      }
    }
  }
})
