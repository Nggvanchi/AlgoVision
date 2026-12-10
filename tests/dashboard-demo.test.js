import test from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'
import { readFile } from 'node:fs/promises'
import { generateBubbleSortSteps } from '../src/algorithms/bubbleSort.js'
import { readStyle, parseStylesheet, rootTokens } from './helpers/css-tokens.js'
import { contrastRatio, parseHex } from './helpers/contrast.js'

// R4: bảng minh họa Bubble Sort ở hero Dashboard là SVG tĩnh trong template. Mọi số trên đó phải KHỚP generateBubbleSortSteps
// (quy tắc sản phẩm: không số giả) và bảng phải gắn nhãn "Minh họa".

const template = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')
const INPUT = [5, 3, 8, 1, 6, 2]
const STEP_NUMBER = 3 // bước hiển thị (đếm từ 1) = chỉ số 2: bước đổi chỗ đầu tiên
const UNIT = 19 // Chiều cao mặt trước giữ tỉ lệ với mỗi giá trị.
const BASELINE = 228

const steps = generateBubbleSortSteps(INPUT)
const step = steps[STEP_NUMBER - 1]

function withDemo(run) {
  const window = new Window()
  const { document } = window

  try {
    document.body.innerHTML = template
    run(document.querySelector('.dashboard-demo'))
  } finally {
    window.happyDOM.close()
  }
}

test('generator cho bước 3 của [5,3,8,1,6,2] là lần đổi chỗ đầu tiên (nền của số liệu trong bảng minh họa)', () => {
  assert.deepEqual(step.array, [3, 5, 8, 1, 6, 2])
  assert.deepEqual(step.swapped, [0, 1])
})

test('bảng minh họa có trong Dashboard, nằm trong hero', () => {
  withDemo((demo) => {
    assert.ok(demo, 'thiếu figure.dashboard-demo')
    assert.ok(demo.closest('.dashboard-hero') !== null, 'bảng minh họa phải nằm trong .dashboard-hero')
  })
})

test('chú thích bảng ghi "Bubble Sort · Bước 3/<tổng số bước của generator>" và nhãn "Minh họa"', () => {
  withDemo((demo) => {
    assert.match(demo.querySelector('figcaption span').textContent, new RegExp(`^Bubble Sort · Bước ${STEP_NUMBER}/${steps.length}$`))
    assert.equal(demo.querySelector('.dashboard-demo-badge')?.textContent.trim(), 'Minh họa')
  })
})

test('cột: đúng số cột, chiều cao tỷ lệ giá trị, đáy chung và giá trị khớp step.array', () => {
  withDemo((demo) => {
    const bars = [...demo.querySelectorAll('rect.demo-bar')]

    assert.equal(bars.length, step.array.length)

    bars.forEach((bar, index) => {
      const height = Number(bar.getAttribute('height'))

      assert.equal(height, step.array[index] * UNIT, `cột ${index} phải cao ${step.array[index] * UNIT}`)
      assert.equal(Number(bar.getAttribute('y')) + height, BASELINE, `cột ${index} phải có đáy ở y=${BASELINE}`)
    })
  })
})

test('cột đổi chỗ (is-swapped) đúng bằng step.swapped, và có ký hiệu ▣ dưới đúng các cột đó', () => {
  withDemo((demo) => {
    const bars = [...demo.querySelectorAll('rect.demo-bar')]
    const swapped = bars.flatMap((bar, index) => (bar.classList.contains('is-swapped') ? [index] : []))

    assert.deepEqual(swapped, step.swapped)

    const glyphX = [...demo.querySelectorAll('text')].filter((text) => text.textContent === '▣').map((text) => Number(text.getAttribute('x')))
    const swappedCenters = swapped.map((index) => Number(bars[index].getAttribute('x')) + Number(bars[index].getAttribute('width')) / 2)

    assert.deepEqual(glyphX, swappedCenters)
  })
})

test('số ghi trên đầu cột khớp step.array, theo thứ tự', () => {
  withDemo((demo) => {
    const values = [...demo.querySelectorAll('text')].map((text) => text.textContent).filter((text) => /^\d+$/.test(text)).map(Number)

    assert.deepEqual(values, step.array)
  })
})

test('SVG có role="img" và aria-label nêu đúng bước, mảng và các cột vừa đổi chỗ', () => {
  withDemo((demo) => {
    const svg = demo.querySelector('svg')
    const label = svg.getAttribute('aria-label')

    assert.equal(svg.getAttribute('role'), 'img')
    assert.equal(svg.getAttribute('viewBox'), '0 0 450 300')
    assert.equal(label, `Minh họa Bubble Sort, bước ${STEP_NUMBER} trên ${steps.length}: mảng ${step.array.join(', ')}; hai cột đầu vừa đổi chỗ.`)
    assert.ok(label.includes(`bước ${STEP_NUMBER} trên ${steps.length}`), label)
    assert.ok(label.includes(step.array.join(', ')), label)
    assert.ok(label.startsWith('Minh họa'), label)
  })
})

test('chú giải có đủ ba ký hiệu ■ Đang so sánh, ▣ Đã đổi chỗ, ◆ Đã sắp xếp', () => {
  withDemo((demo) => {
    const legend = demo.querySelector('.dashboard-demo-legend').textContent.replace(/\s+/g, ' ')

    for (const item of ['■ Đang so sánh', '▣ Đã đổi chỗ', '◆ Đã sắp xếp']) assert.ok(legend.includes(item), item)
  })
})

// CSS của hero (happy-dom không tính CSS nên đọc thẳng src/style.css).
const sheet = parseStylesheet(readStyle())

function lastValue(selector, property, media = null) {
  const values = sheet.rules.filter((rule) => rule.media === media && rule.selectors.includes(selector))
    .flatMap((rule) => rule.declarations.filter((declaration) => declaration.property === property).map((declaration) => declaration.value))

  return values.at(-1)
}

test('nút viền "Mở Bubble Sort": nền trong suốt và vùng chạm tối thiểu 44px', () => {
  assert.equal(lastValue('.dashboard-outline-button', 'border-color'), 'var(--border-control)')
  assert.equal(lastValue('.dashboard-actions .dashboard-outline-button', 'border-color'), 'var(--av-primary-line)')
  assert.equal(lastValue('.dashboard-outline-button', 'background'), 'transparent')
  assert.equal(lastValue('.dashboard-outline-button', 'min-height'), '44px')
})

test('Hero hai cột trên desktop và rail, một cột trên mobile với minh họa còn hiện', () => {
  const rail = '@media (min-width: 768px) and (max-width: 1120px)'
  const mobile = '@media (max-width: 767px)'
  const narrow = '@media (max-width: 440px)'
  assert.equal(lastValue('.dashboard-hero', 'grid-template-columns'), 'minmax(0, 1.1fr) minmax(0, .9fr)')
  assert.equal(lastValue('.dashboard-hero', 'min-height'), '345px')
  assert.equal(lastValue('.dashboard-hero', 'min-height', rail), '300px')
  assert.equal(lastValue('.dashboard-hero', 'padding'), 'clamp(24px, 4vw, 45px)')
  assert.equal(lastValue('.dashboard-hero', 'gap'), '22px')
  assert.equal(lastValue('.dashboard-hero', 'border-radius'), '28px')
  assert.equal(lastValue('.dashboard-hero', 'grid-template-columns', mobile), 'minmax(0, 1fr)')
  assert.equal(lastValue('.dashboard-hero', 'border-radius', mobile), '21px')
  assert.equal(lastValue('.dashboard-demo-chart', 'max-width'), '450px')
  assert.equal(lastValue('.dashboard-demo-chart', 'max-height', mobile), '220px')
  assert.ok(!sheet.rules.some(({ selectors, declarations }) =>
    selectors.some((selector) => selector === '.dashboard-demo' || selector === '.dashboard-demo-chart') &&
    declarations.some(({ property, value }) => property === 'display' && value === 'none')))
  assert.equal(lastValue('.dashboard-actions', 'grid-template-columns', narrow), 'minmax(0, 1fr)')
  for (const selector of ['.dashboard-primary-button', '.dashboard-outline-button']) {
    assert.equal(lastValue(selector, 'flex'), '1 1 180px')
    assert.equal(lastValue(selector, 'min-height', '@media (max-width: 700px)'), '48px')
  }
})

test('Hero giữ CTA native theo thứ tự, đích cũ và bỏ hẳn mũi tên ở CTA chính', () => {
  withDemo((demo) => {
    const hero = demo.closest('.dashboard-hero')
    assert.equal(hero.querySelector('h2 span').textContent, 'chuyển động.')
    assert.equal(hero.querySelector('.eyebrow').textContent, 'AlgoVision Lab · Phòng thí nghiệm thuật toán')
    const buttons = [...hero.querySelectorAll('.dashboard-actions > button')]
    assert.deepEqual(buttons.map((button) => [
      button.type, button.textContent.trim(), button.dataset.dashboardTarget, button.dataset.dashboardOpen,
    ]), [
      ['button', 'Khám phá thư viện', 'algorithms', undefined],
      ['button', 'Mở Bubble Sort', undefined, 'sorting:bubble'],
    ])
    assert.equal(buttons[0].children.length, 0, 'CTA chính chỉ chứa nội dung chữ')
    assert.equal(lastValue('.dashboard-actions .dashboard-primary-button', 'gap'), '0')
    assert.ok(!sheet.rules.some(({ selectors }) =>
      selectors.some((selector) => /dashboard-primary-button.*::(?:before|after)/.test(selector))))
    assert.ok(buttons.every((button) => !button.disabled && button.tabIndex === 0))
  })
})

test('minh họa 3D giữ ba mặt, màu đổi chỗ và khoảng trống trên nhãn số 8', () => {
  withDemo((demo) => {
    const columns = [...demo.querySelectorAll('.dashboard-demo-column')]
    assert.equal(columns.length, step.array.length)
    columns.forEach((column, index) => {
      const front = column.querySelector('rect.demo-bar')
      assert.ok(column.querySelector('.demo-bar-side'))
      assert.ok(column.querySelector('.demo-bar-top'))
      const paint = step.swapped.includes(index) ? 'gold' : 'violet'
      assert.equal(front.getAttribute('fill'), `url(#dashboard-bar-${paint})`)
    })
    for (const [id, stops] of [['violet', ['#b6a2ff', '#5a4cd4']], ['gold', ['#ffe6aa', '#d49a30']]]) {
      assert.deepEqual([...demo.querySelectorAll(`#dashboard-bar-${id} stop`)]
        .map((node) => node.getAttribute('stop-color')), stops)
    }
    const label = [...demo.querySelectorAll('.dashboard-demo-text text')].find((node) => node.textContent === '8')
    assert.ok(label, 'SVG có nhãn 8')
    const y = Number(label.getAttribute('y'))
    assert.ok(y >= 18 && y < BASELINE - 8 * UNIT - 10, 'Nhãn 8 có khoảng trống so với viewBox và mặt trên')
  })
})

test('R4: đường biên SVG của sáu cột đủ tương phản với fill và nền theo theme', (t) => {
  const scope = '.dashboard-demo-chart .demo-boundary'
  const explicitDark = ':root[data-theme="dark"] ' + scope
  const systemDark = ':root:not([data-theme]) ' + scope
  const mediaDark = '@media (prefers-color-scheme: dark)'
  const backdrop = '--demo-boundary-backdrop'
  const upper = '--demo-boundary-top'
  const palette = [backdrop, upper]
  const properties = ['stroke', 'stroke-width', 'stroke-linejoin', 'outline', 'outline-offset', 'paint-order']
  const bands = Object.fromEntries(['inner', 'backdrop', 'top', 'side'].map((part) =>
    [part, lastValue(scope + '-' + part, 'fill')]))
  assert.deepEqual(bands, { inner: '#000', backdrop: `var(${backdrop})`, top: `var(${upper})`, side: '#f0f2fa' })
  const colorFields = (row) => row.declarations.filter(({ property }) => palette.includes(property))
  const colorRules = sheet.rules.filter((row) => colorFields(row).length)
  assert.deepEqual(colorRules.map(({ selectors, media }) => [selectors, media]), [
    [[scope], null], [[explicitDark], null], [[systemDark], mediaDark],
  ])
  assert.deepEqual(colorRules.map((row) => colorFields(row).map(({ value }) => value)),
    [['#000', '#000'], ['#f0f2fa', '#666'], ['#f0f2fa', '#666']])
  assert.ok(!sheet.rules.some(({ selectors, declarations }) =>
    selectors.some((selector) => /\.demo-(?:bar|boundary)/.test(selector))
    && declarations.some(({ property }) => properties.includes(property))))
  assert.deepEqual(sheet.rules.filter(({ selectors, declarations }) =>
    selectors.some((selector) => selector.includes('.demo-boundary'))
    && declarations.some(({ property }) => property === 'fill')).map(({ selectors, media }) => [selectors, media]),
  ['backdrop', 'top', 'side', 'inner'].map((part) => [[scope + '-' + part], null]))
  const stroke = bands.inner

  const { tokens } = rootTokens(readStyle())
  const themed = new Map(sheet.rules.filter(({ selectors, media }) =>
    selectors.includes(':root') && media === '@supports (color: light-dark(white, black))')
    .flatMap(({ declarations }) => declarations.map(({ property, value }) => [property, value])))
  function resolve(paint, scheme) {
    const variable = /^var\((--[\w-]+)\)$/.exec(paint)
    if (variable) return resolve(themed.get(variable[1]) ?? tokens.get(variable[1]), scheme)
    const pair = /^light-dark\((#[\da-f]+), (#[\da-f]+)\)$/i.exec(paint)
    return pair ? pair[scheme === 'dark' ? 2 : 1] : paint
  }
  // Composite alpha at the extrema, then round outward per sRGB channel.
  function composite(foreground, alpha, background) {
    return foreground.map((channel, i) => channel * alpha + background[i] * (1 - alpha))
  }
  function envelope(colors, upper) {
    const limit = upper ? Math.max : Math.min
    const round = upper ? Math.ceil : Math.floor
    return '#' + [0, 1, 2].map((i) =>
      round(limit(...colors.map((color) => color[i]))).toString(16).padStart(2, '0')).join('')
  }
  const themes = []
  const receipt = []
  withDemo((demo) => {
    const svg = demo.querySelector('.dashboard-demo-chart')
    const doc = svg.ownerDocument
    const faces = [...svg.querySelectorAll('rect.demo-bar')]
    assert.equal(faces.length, 6)
    for (const part of ['', '-inner', '-backdrop', '-top', '-side']) {
      const nodes = [...doc.querySelectorAll(scope + part)]
      assert.equal(nodes.length, 6)
      assert.ok(nodes.every((node) => svg.contains(node)), 'Chỉ áp dụng lớp viền trong SVG Hero')
    }
    assert.equal(svg.querySelectorAll('.demo-bar-top').length, 6)
    assert.equal(svg.querySelectorAll('.demo-bar-side').length, 6)
    assert.equal(svg.getAttribute('viewBox'), '0 0 450 300')
    const [aura, orbit, plane] = svg.querySelector('.dashboard-demo-plane').children
    const auraStops = [...svg.querySelectorAll('#dashboard-chart-aura stop')]
    const auraPaint = auraStops[0].getAttribute('stop-color')
    assert.equal(aura.getAttribute('fill'), 'url(#dashboard-chart-aura)')
    assert.deepEqual(auraStops.map((stop) => Number(stop.getAttribute('stop-opacity'))), [.32, 0])
    const orbitAlpha = Number(orbit.getAttribute('stroke-opacity'))
    assert.equal(orbitAlpha, .35)
    for (const explicit of [null, 'light', 'dark']) {
      if (explicit) doc.documentElement.setAttribute('data-theme', explicit)
      else doc.documentElement.removeAttribute('data-theme')
      for (const os of ['light', 'dark']) {
        const matched = colorRules.filter(({ selectors, media }) =>
          (!media || os === 'dark') && selectors.some((selector) => doc.querySelector(selector) !== null))
        const [outside, upperBand] = colorFields(matched.at(-1)).map(({ value }) => value)
        const scheme = explicit ?? os
        assert.deepEqual([outside, upperBand], scheme === 'dark' ? ['#f0f2fa', '#666'] : ['#000', '#000'])
        themes.push({ explicit, os, scheme, outside, upperBand })
      }
    }
    for (const scheme of ['light', 'dark']) {
      const dark = scheme === 'dark'
      const { outside, upperBand } = themes.find((row) => row.explicit === scheme && row.os === 'light')
      const panel = parseHex(resolve(lastValue('.dashboard-demo', 'background'), scheme))
      const auraRange = [panel, composite(parseHex(auraPaint), .32, panel)]
      const orbitPaint = parseHex(resolve(orbit.getAttribute('stroke'), scheme))
      const orbitRange = auraRange.map((color) => composite(orbitPaint, orbitAlpha, color))
      const planePaint = parseHex(resolve(plane.getAttribute('fill'), scheme))
      const gridPaint = parseHex(resolve(svg.querySelector('#dashboard-chart-grid path').getAttribute('stroke'), scheme))
      const backdrop = [
        ['panel', [panel]], ['aura', auraRange], ['orbit over aura', [...auraRange, ...orbitRange]],
        ['plane and grid', [planePaint, gridPaint]],
      ].map(([region, colors]) => {
        const bound = envelope(colors, dark)
        return { region, bound, ratio: contrastRatio(outside, bound) }
      })
      assert.ok(backdrop.every(({ ratio }) => ratio >= 3), scheme + ': lớp ngoài so với tất cả nền')
      for (const outer of [outside, upperBand, bands.side]) {
        if (outer !== stroke) assert.ok(contrastRatio(stroke, outer) >= 3, 'Hai dải khác màu phải tách nhau')
      }
      for (const [index, bar] of faces.entries()) {
        const kind = step.swapped.includes(index) ? 'gold' : 'violet'
        const stops = [...svg.querySelectorAll('#dashboard-bar-' + kind + ' stop')].map((node) => node.getAttribute('stop-color'))
        assert.deepEqual(stops, kind === 'gold' ? ['#ffe6aa', '#d49a30'] : ['#b6a2ff', '#5a4cd4'])
        assert.deepEqual(parseHex(stops[0]).map((value, i) => value >= parseHex(stops[1])[i]), [true, true, true])
        const ratios = stops.map((stop) => contrastRatio(stroke, stop))
        assert.ok(ratios.every((ratio) => ratio >= 3), scheme + ': lớp trong so với mọi màu nội suy')
        assert.equal(bar.getAttribute('fill'), 'url(#dashboard-bar-' + kind + ')')
        const height = Number(bar.getAttribute('height'))
        const radius = Number(bar.getAttribute('rx'))
        assert.equal(height, step.array[index] * UNIT)
        assert.equal(radius, 3)
        assert.ok(height - 2 * radius >= 13, 'Mép thẳng mặt trước dài ít nhất 13 đơn vị SVG')
        const [sidePaint, topPaint] = [...bar.parentElement.querySelectorAll('.demo-bar-top, .demo-bar-side')]
          .map((face) => face.getAttribute('fill'))
        assert.deepEqual([sidePaint, topPaint], kind === 'gold' ? ['#9b632e', '#fff1c5'] : ['#4943a9', '#d9cbff'])
        const edgePairs = [
          ['left', Math.min(...backdrop.map(({ ratio }) => ratio))],
          ['bottom', Math.min(...backdrop.map(({ ratio }) => ratio))],
          ['top', contrastRatio(upperBand, topPaint)],
          ['right', contrastRatio(bands.side, sidePaint)],
        ]
        for (const [edge, ratio] of edgePairs) assert.ok(ratio >= 3, `${scheme} · cột ${index + 1} · cạnh ${edge}`)
        const cornerPairs = [
          ['upperLeft', outside, upperBand],
          ['upperRight', upperBand, bands.side],
          ['lowerRight', bands.side, outside],
          ['lowerLeft', outside, outside],
        ].map(([corner, a, b]) => {
          const ratio = a === b ? null : contrastRatio(a, b)
          if (ratio !== null) assert.ok(ratio >= 3, `${scheme} · cột ${index + 1} · góc ${corner}`)
          return { corner, a, b, ratio }
        })
        receipt.push({ theme: scheme, index, value: step.array[index], kind, innerToFillMinimum: Math.min(...ratios),
          edgePairs, cornerPairs, backdrop, upperBand, sideBand: bands.side })
      }
    }
  })
  assert.equal(themes.length, 6)
  assert.equal(receipt.length, 12)
  if (process.env.ALGO_UI5_R7D_RECEIPT === '1') t.diagnostic('UI5-R7D-STATIC ' + JSON.stringify({ themes, receipt }))
})

test('R7d: biên chia vùng theo đúng đa giác mặt kề và giữ footprint của sáu cột', () => {
  withDemo((demo) => {
    const svg = demo.querySelector('.dashboard-demo-chart')
    const columns = [...svg.querySelectorAll('.dashboard-demo-column')]
    const clips = [...svg.querySelectorAll('defs clipPath')]
    const rectGeometry = (node) => ['x', 'y', 'width', 'height', 'rx'].map((key) => Number(node.getAttribute(key)))
    const ids = new Set()
    assert.equal(columns.length, 6)
    assert.equal(clips.length, columns.length, 'Mỗi cột cần một vùng cắt riêng theo mặt kề')
    for (const [index, column] of columns.entries()) {
      const [side, top, boundary, front] = column.children
      const [clip] = clips[index].children
      const [outer, inner] = boundary.children
      const [backdrop, topBand, sideBand] = outer.children
      assert.equal(boundary.getAttribute('class'), 'demo-boundary')
      assert.equal(boundary.getAttribute('aria-hidden'), 'true')
      assert.equal(side.getAttribute('class'), 'demo-bar-side')
      assert.equal(top.getAttribute('class'), 'demo-bar-top')
      assert.ok(front.matches('rect.demo-bar'), 'Mặt trước gốc phải được vẽ cuối để giữ toàn bộ fill')
      assert.equal(column.children.length, 4)
      assert.equal(boundary.children.length, 2)
      assert.equal(outer.children.length, 3)
      assert.equal(clips[index].children.length, 1)
      assert.equal(clips[index].getAttribute('clipPathUnits'), 'userSpaceOnUse')
      assert.match(clips[index].id, /^dashboard-boundary-[1-6]$/)
      assert.equal(outer.getAttribute('clip-path'), `url(#${clips[index].id})`)
      assert.ok(!ids.has(clips[index].id), 'Mỗi clip phải dùng một ID duy nhất')
      ids.add(clips[index].id)
      assert.equal(svg.ownerDocument.querySelectorAll(`[id="${clips[index].id}"]`).length, 1)
      assert.ok(clip.matches('rect'))
      assert.ok(backdrop.matches('rect.demo-boundary-backdrop'))
      assert.ok(topBand.matches('path.demo-boundary-top'))
      assert.ok(sideBand.matches('path.demo-boundary-side'))
      assert.ok(inner.matches('rect.demo-boundary-inner'))
      assert.deepEqual(rectGeometry(backdrop).slice(0, 4), [0, 0, 450, 300])
      const [x, y, width, height, radius] = rectGeometry(front)
      assert.deepEqual([x, y, width, height, radius], [53 + 60 * index, BASELINE - step.array[index] * UNIT, 38, step.array[index] * UNIT, 3])
      assert.deepEqual(rectGeometry(inner), [x - 3, y - 3, width + 6, height + 6, radius + 3])
      assert.deepEqual(rectGeometry(clip), [x - 6, y - 6, width + 12, height + 12, radius + 6])
      assert.equal(top.getAttribute('d'), `M${x} ${y}l14-10h38l-14 10Z`)
      assert.equal(side.getAttribute('d'), `M${x + width} ${y}l14-10v${height}l-14 10Z`)
      // Hai lớp màu dùng đúng đường phân vùng mặt trên / mặt bên của BASE.
      // Các seam ở ba góc cùng đi theo véc-tơ (14, -10), không tạo mép tiếp giáp chéo.
      assert.equal(topBand.getAttribute('d'), top.getAttribute('d'))
      assert.equal(sideBand.getAttribute('d'), side.getAttribute('d'))
      assert.deepEqual([topBand, sideBand].map((node) => node.getAttributeNames().sort()), [['class', 'd'], ['class', 'd']])
      assert.ok(x - 6 >= 0 && x + width + 14 <= 450 && y - 10 >= 0 && y + height + 6 <= 300)
      if (index + 1 < columns.length) {
        const nextX = Number(columns[index + 1].querySelector('rect.demo-bar').getAttribute('x'))
        assert.equal(nextX - 6 - Math.max(x + width + 14, x + width + 6), 2)
      }
      const label = svg.querySelectorAll('.dashboard-demo-text text')[index]
      // Ink nhô tối đa 0.18 đơn vị dưới baseline ở font JetBrains Mono 18px/600.
      assert.ok(y - 10 - Number(label.getAttribute('y')) - 0.18 >= 7.82 - 1e-6)
    }
    assert.equal(svg.querySelectorAll('.demo-bar, .demo-bar-top, .demo-bar-side').length, 18)
  })
})
