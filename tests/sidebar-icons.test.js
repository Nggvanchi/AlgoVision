import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

import { withFullApp } from './helpers/app-dom.js'
import { readStyle, parseStylesheet } from './helpers/css-tokens.js'

// Icon nét Soft Violet dùng chung một sprite SVG nội tuyến.
// <symbol> ở đầu template; mỗi nơi dùng là <svg aria-hidden focusable="false"><use href="#icon-..."/></svg>. Mục con do JS sinh
// chỉ ghép id từ data-structure-target, nên danh sách icon không có bản thứ hai trong JS.
const css = readStyle()
const sheet = parseStylesheet(css)
const valueOf = (selector, property) => sheet.rules
  .filter(rule => rule.selectors.includes(selector))
  .flatMap(rule => rule.declarations)
  .findLast(declaration => declaration.property === property)?.value

const STRUCTURES = ['array', 'static-array', 'dynamic-array', 'matrix', 'stack', 'queue', 'circular-queue', 'deque', 'priority-queue', 'linked-list', 'doubly-linked-list', 'circular-linked-list', 'bst', 'hash-table', 'graph', 'binary-heap', 'avl-tree', 'trie', 'red-black-tree', 'hash-table-expansion']
const SYMBOLS = [
  'icon-house', 'icon-menu', 'icon-close', 'icon-home', 'icon-sort', 'icon-search', 'icon-structures',
  ...STRUCTURES.map((target) => `icon-structure-${target}`),
  'icon-chevron', 'icon-sun', 'icon-moon', 'icon-monitor', 'icon-reset', 'icon-motion',
  'icon-play', 'icon-pause', 'icon-previous', 'icon-next', 'icon-arrow', 'icon-book', 'icon-bulb',
]
const NAV_ICON_OWNERS = [
  ['.rail-item[data-page="home"]', 'icon-house'],
  ['.rail-item[data-page="dashboard"]', 'icon-home'],
  ['.rail-item[data-page="algorithms"]', 'icon-book'],
  ['#nav-structures', 'icon-structures'],
  ['#nav-algorithms', 'icon-structure-graph'],
  ['#nav-tools', 'icon-bulb'],
  ['#sidebar-open', 'icon-menu'],
  ['#sidebar-collapse', 'icon-close'],
]

const hrefOf = (use) => use?.getAttribute('href') ?? null
const symbolOf = (document, id) => document.querySelector(`symbol[id="${id}"]`)

test('đúng một sprite .icon-sprite: <svg> aria-hidden, focusable="false", không focus được, nằm trong .app-layout', async () => {
  await withFullApp(({ document }) => {
    const sprites = document.querySelectorAll('.icon-sprite')

    assert.equal(sprites.length, 1)
    assert.equal(sprites[0].tagName.toLowerCase(), 'svg')
    assert.equal(sprites[0].getAttribute('aria-hidden'), 'true')
    assert.equal(sprites[0].getAttribute('focusable'), 'false')
    assert.ok(sprites[0].closest('.app-layout') !== null)
    assert.equal(sprites[0].hasAttribute('hidden'), false, 'không dùng hidden: luật [hidden] toàn cục là display: none')
  })
})

test('sprite chỉ chứa <symbol> và mọi id symbol là duy nhất, trong toàn tài liệu không id nào trùng', async () => {
  await withFullApp(({ document }) => {
    const symbols = [...document.querySelectorAll('.icon-sprite > symbol')]
    const ids = symbols.map((symbol) => symbol.id)
    assert.deepEqual([...ids].sort(), [...SYMBOLS].sort())

    assert.equal(document.querySelectorAll('.icon-sprite > *:not(symbol)').length, 0)
    assert.equal(new Set(ids).size, ids.length, `id symbol trùng: ${ids.join(', ')}`)

    const everyId = [...document.querySelectorAll('[id]')].map((element) => element.id)
    assert.equal(new Set(everyId).size, everyId.length, 'có id trùng trong template')
  })
})

test('Every sprite symbol has valid geometry, safe paint and no embedded text', async () => {
  await withFullApp(({ document }) => {
    for (const id of SYMBOLS) {
      const symbol = symbolOf(document, id)

      assert.ok(symbol !== null, `thiếu <symbol id="${id}"> trong sprite`)
      assert.equal(symbol.getAttribute('viewBox'), '0 0 24 24')
      assert.deepEqual(symbol.getAttributeNames().sort(), ['id', 'viewBox'])
      for (const path of symbol.children) {
        assert.equal(path.localName, 'path')
        assert.deepEqual(path.getAttributeNames(), ['d'])
        assert.match(path.getAttribute('d'), /^[MmZzLlHhVvCcSsQqTtAaEe0-9.,+\-\s]+$/u)
        assert.equal(path.childNodes.length, 0)
      }
      assert.ok(symbol.querySelectorAll('path, circle, rect, ellipse, line, polyline').length >= 1, 'symbol rỗng')
      assert.equal(symbol.textContent.trim(), '', 'icon không mang chữ')
      assert.ok(!/(stroke|fill)="(?!none|currentColor)/i.test(symbol.innerHTML), 'màu phải đến từ currentColor của CSS, không gõ chết trong symbol')
    }
  })
})
test('Mọi symbol có hình vẽ khác nhau từng đôi một', async () => {
  await withFullApp(({ document }) => {
    const shapes = new Map()

    for (const id of SYMBOLS) {
      // Sắp xếp các hình con: hai symbol vẽ cùng tập hình theo thứ tự khác nhau vẫn là CÙNG một hình.
      const shape = [...(symbolOf(document, id)?.children ?? [])].map((child) => child.outerHTML.replace(/\s+/g, ' ').trim()).sort().join('')

      assert.ok(shape !== '', `${id} rỗng hoặc thiếu`)
      assert.ok(!shapes.has(shape), `${id} trùng hình với ${shapes.get(shape)}`)
      shapes.set(shape, id)
    }
  })
})

for (const [selector, id] of NAV_ICON_OWNERS) {
  test('Icon ' + selector + ' tham chiếu sprite và có tên độc lập', async () => {
    await withFullApp(({ document }) => {
      const owner = document.querySelector(selector)
      const svg = owner.querySelector('svg')
      assert.equal(hrefOf(svg.querySelector('use')), '#' + id)
      assert.ok(svg.getAttribute('aria-hidden') === 'true' || svg.closest('[aria-hidden=true]'))
      assert.ok(owner.getAttribute('aria-label') || owner.textContent.trim())
      assert.equal(symbolOf(document, id).closest('.icon-sprite')?.localName, 'svg')
    })
  })
}

test('Rail dùng sáu hình khác nhau và flyout không dùng icon riêng cho từng bài', async () => {
  await withFullApp(({ document }) => {
    assert.equal(new Set([...document.querySelectorAll('.rail-item use')].map(hrefOf)).size, 6)
    assert.equal(document.querySelectorAll('#sidebar .nav-subitem svg').length, 0)
  })
})

test('Mọi SVG use trỏ tới sprite hoặc tới hình AV Node trong favicon', async () => {
  await withFullApp(({ document }) => {
    const uses = [...document.querySelectorAll('use')]
    const favicon = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8')

    assert.ok(uses.length >= 19, `chỉ thấy ${uses.length} <use>`)

    for (const use of uses) {
      const href = hrefOf(use)

      if (href === '/favicon.svg#av-node' || href === '/favicon.svg#av-node-mark') {
        assert.match(favicon, new RegExp(`id="${href.split('#')[1]}"`))
        continue
      }
      assert.ok(href !== null && href.startsWith('#'), `<use> thiếu href cục bộ`)
      assert.ok(document.querySelector(`symbol[id="${href.slice(1)}"]`) !== null, `${href} không có symbol`)
    }
  })
})

test('mọi [data-structure-target] đều có symbol (suy từ thẻ thật, không từ danh sách gõ tay)', async () => {
  await withFullApp(({ document }) => {
    for (const card of document.querySelectorAll('[data-structure-target]')) {
      assert.ok(symbolOf(document, `icon-structure-${card.dataset.structureTarget}`) !== null, `thẻ ${card.dataset.structureTarget} chưa có symbol`)
    }
  })
})

test('SVG glyphs keep their inherited stroke and shared size', () => {
  assert.equal(valueOf('.nav-icon svg', 'fill'), 'none')
  assert.equal(valueOf('.nav-icon svg', 'stroke'), 'currentColor')
  assert.equal(valueOf('.nav-icon svg', 'inline-size'), 'var(--ui-icon-size)')
  assert.equal(valueOf('.nav-icon svg', 'block-size'), 'var(--ui-icon-size)')
})

test('.icon-sprite ẩn bằng position: absolute + 0x0 + overflow: hidden, KHÔNG display: none (display: none làm mất tham chiếu <use> ở một số trình duyệt)', () => {
  assert.equal(valueOf('.icon-sprite', 'position'), 'absolute')
  assert.equal(valueOf('.icon-sprite', 'width'), '0')
  assert.equal(valueOf('.icon-sprite', 'height'), '0')
  assert.equal(valueOf('.icon-sprite', 'overflow'), 'hidden')
  assert.equal(valueOf('.icon-sprite', 'display'), undefined)
})

test('giấy phép Phosphor MIT đúng byte nguồn đã pin', () => {
  const bytes = readFileSync(new URL('../public/licenses/Phosphor-MIT.txt', import.meta.url))
  assert.equal(bytes.length, 1071)
  assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'), '78c9810819776e135d314adc0ff26eda7bec8b38')
})
