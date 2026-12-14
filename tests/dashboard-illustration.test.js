import test from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'
import { readFile } from 'node:fs/promises'
import { generateBubbleSortSteps } from '../src/algorithms/bubbleSort.js'
import { readStyle, parseStylesheet, rootTokens } from './helpers/css-tokens.js'
import { contrastRatio, parseHex } from './helpers/contrast.js'

// Dashboard demo.
{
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
}

// Dashboard.
{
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
    const lift = ':is(button.dashboard-card, button.algorithm-card, button.structure-card):not(:disabled, [aria-disabled=true]):hover'
    const media = '@media (prefers-reduced-motion: reduce)'
    assert.equal(value(lift, 'translate', '@media (hover: hover) and (pointer: fine)'), '0 var(--fx-lift)')
    assert.equal(value(':root', '--fx-lift'), '-3px')
    assert.equal(value(':root', '--fx-lift', media), '0px')
    assert.ok(value('*', 'transition-duration', media)?.includes('!important'))
    assert.equal(value(':root[data-motion]', '--fx-lift'), '0px')
    assert.equal(value('.dashboard-binary', 'min-height'), '44px')
    assert.equal(value('.bento-diagram', 'width'), '100%')
    assert.equal(value('.bento-copy', 'min-width'), '0')
    assert.equal(value('.bento-art', 'min-width'), '0')
    assert.equal(value('.dashboard-card', 'grid-template-columns', '@media (max-width: 440px)'), 'minmax(0, 1fr) minmax(0, min(36%, 100px))')
  })
}
