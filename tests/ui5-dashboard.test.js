import assert from 'node:assert/strict'
import test from 'node:test'
import { Window } from 'happy-dom'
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

const heroSelector = '.dashboard-hero'
const explicitDarkHero = ':root[data-theme="dark"] .dashboard-hero'
const systemDarkHero = ':root:not([data-theme]) .dashboard-hero'
const systemDark = '@media (prefers-color-scheme: dark)'
const heroPalette = {
  '--hero-blue': ['#ddd6fe80', '#35245c80'],
  '--hero-slate': ['#cbd5e1cc', '#33415578'],
  '--hero-start': ['var(--av-surface-2)', '#111827'],
  '--hero-end': ['var(--av-surface-3)', '#172235'],
  '--hero-accent': ['var(--av-primary-hover)', 'var(--av-primary-text)'],
  '--hero-description': ['var(--av-text-muted)', 'var(--av-text-muted)'],
}

function resolvedHeroPalette(hero, prefersDark) {
  const assignments = new Map()
  for (const { selectors, media, declarations } of rules) {
    if (media && !(media === systemDark && prefersDark)) continue

    if (selectors.some((selector) => selector.includes('hero') && hero.ownerDocument.querySelector(selector) === hero)) {
      for (const { property, value } of declarations) {
        if (property in heroPalette) assignments.set(property, value)
      }
    }
  }
  return Object.fromEntries(assignments)
}

function expectedHeroPalette(scheme) {
  return Object.fromEntries(Object.entries(heroPalette).map(([property, colors]) =>
    [property, colors[scheme === 'dark' ? 1 : 0]]))
}

const heroGradient = [
  'radial-gradient(ellipse at 12% 8% in srgb, var(--hero-blue), transparent 65%)',
  'radial-gradient(ellipse at 88% 15% in srgb, var(--hero-slate), transparent 70%)',
  'linear-gradient(135deg in srgb, var(--hero-start), var(--hero-end))',
].join(', ')

test('UI5-P5b-R1: Hero tiêu thụ token riêng và giữ precedence explicit qua hai chế độ hệ thống', () => {
  assert.equal(value(heroSelector, 'background-image'), heroGradient,
    'Gradient phải dùng bốn token stop của Hero theo đúng vai trò')
  const assignments = rules.filter(({ declarations }) => declarations.some(({ property }) => property in heroPalette))
  assert.deepEqual(assignments.map(({ selectors, media, declarations }) => ({
    selectors, media, palette: Object.fromEntries(declarations.filter(({ property }) => property in heroPalette)
      .map(({ property, value }) => [property, value])),
  })), [
    { selectors: [heroSelector], media: null, palette: expectedHeroPalette('light') },
    { selectors: [explicitDarkHero], media: null, palette: expectedHeroPalette('dark') },
    { selectors: [systemDarkHero], media: systemDark, palette: expectedHeroPalette('dark') },
  ])

  const declarationsFor = (selector, property) => rules.filter(({ selectors }) => selectors.includes(selector))
    .flatMap(({ declarations }) => declarations.filter((item) => item.property === property).map(({ value }) => value))
  assert.deepEqual(declarationsFor(heroSelector, 'background'), ['var(--panel)'])
  assert.deepEqual(declarationsFor(heroSelector, 'background-image'), [heroGradient])
  for (const selector of ['.dashboard-hero .eyebrow', '.dashboard-hero h2 span']) {
    assert.deepEqual(declarationsFor(selector, 'color'), ['var(--av-primary-text)', 'var(--hero-accent)'])
  }
  assert.deepEqual(declarationsFor('.dashboard-description', 'color'), ['var(--text)'])
  assert.deepEqual(declarationsFor('.dashboard-hero .dashboard-description', 'color'), ['var(--hero-description)'])

  const window = new Window()
  try {
    const { document } = window
    document.body.innerHTML = '<div class="dashboard-hero"></div>'
    const hero = document.querySelector(heroSelector)

    for (const explicit of [null, 'light', 'dark']) {
      if (explicit) document.documentElement.dataset.theme = explicit
      else delete document.documentElement.dataset.theme

      for (const prefersDark of [false, true]) {
        const scheme = explicit ?? (prefersDark ? 'dark' : 'light')
        assert.deepEqual(resolvedHeroPalette(hero, prefersDark), expectedHeroPalette(scheme),
          `data-theme=${explicit ?? 'unset'}, OS=${prefersDark ? 'dark' : 'light'}`)
      }
    }
  } finally {
    window.happyDOM.close()
  }
})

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
      ['mô tả', value('.dashboard-hero .dashboard-description', 'color'), 4.5],
      ['chữ nút viền', value(outline, 'color'), 4.5],
      ['focus', 'var(--av-focus)', 3],
      ['viền nút', borderColor([`.dashboard-actions ${outline}`], borderColor([outline])), 3],
    ]
    for (const [label, ink, minimum] of pairs) {
      const color = heroPaint(ink, scheme)
      assert.ok(contrastRatio(color, panel) >= minimum, `${scheme} · ${label} trên fallback`)
      assert.ok(minimumContrastOnGradient(color, bounds) >= minimum, `${scheme} · ${label} trên gradient/lưới`)
    }
    const outlineHover = resolve(value(`${outline}:hover`, 'background'), scheme)
    const ring = resolve(value('button:focus-visible', 'outline').split(' ').at(-1), scheme)
    const demoPanel = resolve(value('.dashboard-demo', 'background'), scheme)
    const demoCue = resolve(value('.dashboard-demo-text', 'fill'), scheme)
    assert.ok(contrastRatio(demoCue, demoPanel) >= 3, `${scheme}: dấu đổi chỗ dưới biểu đồ`)

    for (const { name, hover, focus } of contrastStates) {
      const text = resolve(value(outline, 'color'), scheme)
      const border = resolve(borderColor(
        hover ? [`.dashboard-actions ${outline}`, `${outline}:hover`] : [`.dashboard-actions ${outline}`],
        borderColor([outline])), scheme)
      const label = `${scheme}/${name} CTA phụ`
      assert.ok(contrastRatio(text, hover ? outlineHover : panel) >= 4.5, `${label}: chữ trên nền đặc`)
      if (!hover) assert.ok(minimumContrastOnGradient(text, bounds) >= 4.5, `${label}: chữ trên gradient/lưới`)
      assert.ok(contrastRatio(border, panel) >= 3, `${label}: viền trên fallback`)
      assert.ok(minimumContrastOnGradient(border, bounds) >= 3, `${label}: viền trên gradient/lưới`)
      if (focus) {
        assert.ok(contrastRatio(ring, panel) >= 3, `${label}: focus trên fallback`)
        assert.ok(minimumContrastOnGradient(ring, bounds) >= 3, `${label}: focus trên gradient/lưới`)
      }
    }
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

function heroPaint(paint, scheme) {
  const property = /^var\((--hero-[\w-]+)\)$/.exec(paint)?.[1]
  if (!property) return resolve(paint, scheme)
  return resolve(value(scheme === 'dark' ? explicitDarkHero : heroSelector, property), scheme)
}

function gradientBounds(scheme) {
  const gradient = value(heroSelector, 'background-image')
  assert.equal(gradient, heroGradient)
  const [blue, purple, start, end] = [...gradient.matchAll(/var\(--hero-[\w-]+\)/g)]
    .map(([paint]) => heroPaint(paint, scheme))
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
