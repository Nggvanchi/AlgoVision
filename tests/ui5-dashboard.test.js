import assert from 'node:assert/strict'
import test from 'node:test'
import { contrastRatio, parseHex } from './helpers/contrast.js'
import { parseStylesheet, readStyle, rootTokens } from './helpers/css-tokens.js'

const css = readStyle()
const { rules } = parseStylesheet(css)
const { tokens } = rootTokens(css)
const themed = new Map(rules
  .filter(({ selectors, media }) => selectors.includes(':root') && media?.startsWith('@supports (color: light-dark('))
  .flatMap(({ declarations }) => declarations.map(({ property, value }) => [property, value])))

function value(selector, property, media = null) {
  return rules.filter((rule) => rule.media === media && rule.selectors.includes(selector))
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
  const fallback = value('.dashboard-hero', 'background')
  assert.equal(fallback, 'var(--panel)')
  assert.equal(value('.dashboard-hero', 'border-radius'), '28px')

  for (const scheme of ['light', 'dark']) {
    const panel = resolve(fallback, scheme)
    const bounds = gradientBounds(scheme)
    const outline = '.dashboard-outline-button'
    const pairs = [
      ['tiêu đề', 'var(--text)', 4.5],
      ['chữ nhấn', value('.dashboard-hero h2 span', 'color'), 4.5],
      ['eyebrow', value('.dashboard-hero .eyebrow', 'color'), 4.5],
      ['mô tả', value('.dashboard-description', 'color'), 4.5],
      ['chữ nút viền', value(outline, 'color'), 4.5],
      ['focus', 'var(--av-focus)', 3],
      ['viền nút', borderColor([`.dashboard-actions ${outline}`], borderColor([outline])), 3],
    ]
    for (const [label, ink, minimum] of pairs) {
      const color = resolve(ink, scheme)
      assert.ok(contrastRatio(color, panel) >= minimum, `${scheme} · ${label} trên fallback`)
      assert.ok(minimumContrastOnGradient(color, bounds) >= minimum, `${scheme} · ${label} trên gradient/lưới`)
    }
    const outlineHover = resolve(value(`${outline}:hover`, 'background'), scheme)
    assert.ok(contrastRatio(resolve(value(outline, 'color'), scheme), outlineHover) >= 4.5, `${scheme} · hover CTA phụ`)
  }
})

test('UI5 Bento: khung minh họa có lưới nhẹ và featured card giữ bề mặt, viền và bán kính', () => {
  assert.equal(value('.dashboard-demo', 'background'), 'var(--panel)')
  assert.equal(value('.dashboard-hero::before', 'background-size'), '28px 28px')
  assert.equal(value('.dashboard-hero::before', 'pointer-events'), 'none')
  assert.match(value('.dashboard-hero::before', 'mask-image'), /^linear-gradient\(.+, transparent \d+%\)$/)
  assert.equal(value('.dashboard-card', 'background'), 'var(--panel)')
  assert.equal(value('.dashboard-card', 'box-shadow'), 'var(--shadow-card)')
  assert.equal(value('.dashboard-card', 'border-radius'), '22px')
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
  const layers = gradient.split(/, (?=(?:radial|linear)-gradient\()/)
  const expected = [
    ['#a6d9ffb8', '#254c7e9c'], ['#d7c4ffcc', '#5c31a478'],
    ['#fdfcff', '#181b39'], ['#e5e9ff', '#161f44'],
  ]
  assert.equal(layers.length, 3)
  for (const layer of layers.slice(0, 2)) {
    assert.match(layer, /^radial-gradient\(ellipse at [^,]+ in srgb, light-dark\(#[\da-f]{8}, #[\da-f]{8}\), transparent \d+%\)$/i)
  }
  assert.match(layers[2], /^linear-gradient\(\d+deg in srgb, light-dark\(#[\da-f]{6}, #[\da-f]{6}\), light-dark\(#[\da-f]{6}, #[\da-f]{6}\)\)$/i)
  const declared = [...gradient.matchAll(/light-dark\((#[\da-f]+), (#[\da-f]+)\)/gi)].map((match) => match.slice(1))
  assert.deepEqual(declared, expected)
  const [blue, purple, start, end] = declared.map((pair) => pair[scheme === 'dark' ? 1 : 0])
  const grid = value('.dashboard-hero::before', 'background-image')
  const grids = [...grid.matchAll(/color-mix\(in srgb, (var\(--text\)) (\d+)%, transparent\)/g)]
  assert.equal(grids.length, 2)
  assert.match(grid, /^linear-gradient\(90deg, .+\), linear-gradient\(/)

  // Radial alpha runs from zero to its stop. Grid intersections use both overlays.
  // Channel-wise interval compositing proves a conservative luminance bound over every pixel.
  const a = parseHex(start)
  const b = parseHex(end)
  const overlays = [purple, blue].map((color) => [parseHex(color.slice(0, 7)), Number.parseInt(color.slice(7), 16) / 255])
  overlays.push(...grids.map(([, token, percent]) => [parseHex(resolve(token, scheme)), Number(percent) / 100]))
  function bound(choose, round) {
    return '#' + a.map((channel, i) => {
      const edge = overlays.reduce((current, [rgb, alpha]) => choose(current, current * (1 - alpha) + rgb[i] * alpha), choose(channel, b[i]))
      return round(edge).toString(16).padStart(2, '0')
    }).join('')
  }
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

const bentoPalette = [
  ['sorting', '#c4b5fd90', '#7554cb53', '#8b5cf6'],
  ['graph', '#b3e7faab', '#125b7477', '#0ea5e9'],
  ['linear', '#dfc9f8cc', '#6a32865c', '#8b5cf6'],
  ['bst', '#ade8d4b0', '#1a795854', '#059669'],
  ['hash', '#ffe3a5bb', '#9858114e', '#d97706'],
]

function hexBound(first, second, choose, round) {
  return '#' + first.map((channel, index) =>
    round(choose(channel, second[index])).toString(16).padStart(2, '0')).join('')
}

function tintBounds(surface, tint) {
  const rgb = parseHex(surface)
  const alpha = Number.parseInt(tint.slice(7), 16) / 255
  const peak = parseHex(tint.slice(0, 7)).map((channel, index) => rgb[index] + (channel - rgb[index]) * alpha)
  return [hexBound(rgb, peak, Math.min, Math.floor), hexBound(rgb, peak, Math.max, Math.ceil)]
}

test('UI5-P2D-R1 T02: viền, chữ và focus featured card đạt tương phản trong mọi trạng thái', () => {
  const card = '.dashboard-card'
  const hover = 'button.dashboard-card:hover'
  const surface = value(card, 'background')
  const hoverSurface = value(hover, 'background-color')
  const focus = value('button:focus-visible', 'outline')
  const edge = borderColor([card], borderColor(['.dashboard-binary']))
  const hoverEdge = borderColor([hover])
  assert.equal(focus, '2px solid var(--av-focus)')
  assert.equal(value('button:focus-visible', 'outline-offset'), '2px')
  assert.equal(value(card, 'font'), 'inherit')
  assert.equal(surface, 'var(--panel)')
  assert.equal(hoverSurface, 'var(--panel-hover)')
  assert.equal(value(hover, 'background'), undefined, 'hover giữ lớp tint')
  assert.equal(value(card, 'background-image'), 'radial-gradient(ellipse at top right in srgb, var(--bento-tint), transparent 80%)')
  assert.equal(value(card, 'box-shadow'), 'var(--shadow-card)')
  assert.equal(value(card, 'border-radius'), '22px')
  assert.equal(value('.dashboard-card-title', 'font-size'), 'var(--av-fs-h3)')
  assert.equal(value('.dashboard-card-title', 'font-weight'), '600')
  assert.equal(value('.dashboard-card-description', 'font-size'), '14px')
  assert.equal(value('.bento-diagram', 'fill'), 'currentColor')
  assert.equal(value('.bento-diagram', 'font-family'), 'var(--font-mono)')
  assert.equal(value('.bento-diagram', 'font-size'), '12px')
  assert.ok(rules.some(({ selectors }) => selectors.includes('.card-metric code') && selectors.includes('.bento-diagram')),
    'cùng khai báo mono cho nhãn SVG và công thức Big-O')
  assert.deepEqual(rules.filter((rule) => rule.selectors.includes('.bento-fill')).flatMap((rule) =>
    rule.declarations.filter(({ property }) => property === 'fill').map(({ value }) => value)),
  ['var(--panel)', 'color-mix(in srgb, var(--bento-accent) 32%, var(--panel))'])

  const inks = [card, '.dashboard-card-description', '.dashboard-card .dashboard-card-kind',
    '.dashboard-card .card-metric', '.card-metric code', '.bento-caption', '.bento-diagram']
  const tokenFor = (selector) => value(selector, 'color')

  for (const [kind, light, dark, accent] of bentoPalette) {
    const selector = `.bento-${kind}`
    assert.equal(value(selector, '--bento-tint'), `light-dark(${light}, ${dark})`)
    assert.equal(value(selector, '--bento-accent'), accent)

    for (const scheme of ['light', 'dark']) {
      const tint = resolve(value(selector, '--bento-tint'), scheme)
      const page = resolve('var(--av-bg)', scheme)
      const panel = resolve(surface, scheme)
      const cue = resolve(tokenFor('.bento-diagram'), scheme)
      const artBounds = tintBounds(panel, accent + '52') // 0x52/255 rounds 32% upward.
      assert.ok(minimumContrastOnGradient(cue, artBounds) >= 4.5, `${kind}/${scheme}: chữ và nét trên phần tô SVG`)

      for (const { name, hover: hovered, focus: focused } of contrastStates) {
        const base = resolve(hovered ? hoverSurface : surface, scheme)
        const border = resolve(hovered ? hoverEdge : edge, scheme)
        const bounds = tintBounds(base, tint)
        const label = `${kind}/${scheme}/${name}`
        assert.ok(contrastRatio(border, page) >= 3, `${label}: viền trên nền trang`)
        assert.ok(minimumContrastOnGradient(border, bounds) >= 3, `${label}: viền cạnh surface`)
        for (const selector of inks) {
          const color = resolve(tokenFor(selector), scheme)
          assert.ok(contrastRatio(color, base) >= 4.5, `${label}: ${selector} trên fallback`)
          assert.ok(minimumContrastOnGradient(color, bounds) >= 4.5, `${label}: ${selector} trên tint`)
        }
        if (focused) {
          const ring = resolve(focus.split(' ').at(-1), scheme)
          assert.ok(contrastRatio(ring, page) >= 3, `${label}: focus trên nền trang`)
          assert.ok(minimumContrastOnGradient(ring, bounds) >= 3, `${label}: focus cạnh surface`)
        }
      }
    }
  }

  const easy = '.difficulty.easy'
  const medium = '.difficulty.medium'
  const theme = '@supports (color: light-dark(white, black))'
  assert.equal(value(easy, 'color'), 'var(--av-success)')
  assert.ok(contrastRatio(resolve(value(easy, 'color'), 'light'), value(easy, 'background')) >= 4.5, 'badge dễ khi fallback')
  assert.ok(contrastRatio(resolve(value(easy, '--av-success', theme), 'dark'), value(easy, 'background')) >= 4.5, 'badge dễ với override Dark')
  assert.ok(contrastRatio(value(medium, 'color'), value(medium, 'background')) >= 4.5, 'badge trung bình')

  for (const scheme of ['light', 'dark']) {
    const page = resolve('var(--av-bg)', scheme)
    for (const { name, hover, focus: focused } of contrastStates) {
      const quick = '.dashboard-binary'
      const selected = hover ? `${quick}:hover` : quick
      const surface = resolve(value(selected, 'background'), scheme)
      const edge = resolve(borderColor([selected, quick]), scheme)
      assert.ok(contrastRatio(edge, page) >= 3, `Binary Search/${scheme}/${name}: viền`)
      for (const ink of [quick, '.dashboard-card-description', '.dashboard-card-kind', '.card-metric', '.card-metric code']) {
        assert.ok(contrastRatio(resolve(value(ink, 'color'), scheme), surface) >= 4.5, `Binary Search/${scheme}/${name}: ${ink}`)
      }
      if (focused) assert.ok(contrastRatio(resolve(focus.split(' ').at(-1), scheme), page) >= 3)
    }
  }
})

test('UI5 Bento: tương tác giữ touch target và tắt dịch chuyển khi reduced motion', () => {
  const card = 'button.dashboard-card'
  const media = '@media (prefers-reduced-motion: reduce)'
  assert.equal(value(`${card}:hover`, 'transform'), 'translateY(-3px)')
  assert.equal(value(card, 'transition', media), 'none')
  assert.equal(value(`${card}:hover`, 'transform', media), 'none')
  assert.equal(value(`:root[data-motion] ${card}:hover`, 'transform'), 'none')
  assert.equal(value('.dashboard-binary', 'min-height'), '44px')
  assert.equal(value('.bento-diagram', 'width'), '100%')
  assert.equal(value('.bento-copy', 'min-width'), '0')
  assert.equal(value('.bento-art', 'min-width'), '0')
  assert.equal(value('.dashboard-card', 'grid-template-columns', '@media (max-width: 440px)'), 'minmax(0, 1fr) minmax(0, min(36%, 100px))')
})
