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
