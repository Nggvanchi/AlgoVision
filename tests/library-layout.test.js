import test from 'node:test'
import assert from 'node:assert/strict'
import { readStyle, parseStylesheet, rootTokens, declarationValues } from './helpers/css-tokens.js'
import { contrastRatio } from './helpers/contrast.js'

// Library css.
{
  // R5a commit 4: CSS của thanh tab Thư viện, panel Giải thuật và nhãn kiểu của thẻ duyệt đồ thị.
  // happy-dom không tính CSS nên đọc thẳng src/style.css và giải token về giá trị thật.
  const css = readStyle()
  const sheet = parseStylesheet(css)
  const { tokens } = rootTokens(css)

  function lastValue(selector, property, media = null) {
    return sheet.rules.filter((rule) => rule.media === media && rule.selectors.includes(selector))
      .flatMap((rule) => rule.declarations.filter((declaration) => declaration.property === property).map((declaration) => declaration.value)).at(-1)
  }

  function resolve(value) {
    let current = value

    for (let depth = 0; depth < 6; depth++) {
      const match = /^var\((--[a-z0-9-]+)\)$/.exec(current)

      if (!match) break
      current = tokens.get(match[1])
    }

    return current
  }

  test('thanh tab: hàng flex có đường kẻ chân; mỗi tab cao >= 44px, nền trong suốt, viền chân 2px trong suốt', () => {
    assert.equal(lastValue('.library-tabs', 'display'), 'flex')
    assert.equal(lastValue('.library-tabs', 'border-bottom'), '1px solid var(--border)')
    assert.equal(lastValue('.library-tab', 'min-height'), '44px')
    assert.equal(lastValue('.library-tab', 'border-bottom'), '2px solid transparent')
    assert.equal(lastValue('.library-tab', 'background'), 'transparent')
  })

  test('tab đang chọn (aria-selected) có gạch chân --av-primary-line và chữ --text, không chỉ dựa vào màu chữ; không dùng outline: none', () => {
    assert.equal(lastValue('.library-tab[aria-selected="true"]', 'border-bottom-color'), 'var(--av-primary-line)')
    assert.equal(lastValue('.library-tab[aria-selected="true"]', 'color'), 'var(--text)')
    assert.equal(lastValue('.library-tab', 'color'), 'var(--muted)')
    const outlineRules = sheet.rules.filter((rule) => rule.selectors.some((selector) => selector.includes('.library-tab')))
      .flatMap((rule) => rule.declarations.filter((declaration) => declaration.property.startsWith('outline')))

    assert.deepEqual(outlineRules, [], 'giữ vòng focus chung (:focus-visible), không luật nào của .library-tab đổi outline')
  })

  test('mobile (<= 700px): hai tab chia đôi hàng (flex: 1)', () => {
    assert.equal(lastValue('.library-tab', 'flex', '@media (max-width: 700px)'), '1')
  })

  test('panel Giải thuật xếp ba section theo cột, cách nhau 28px', () => {
    assert.equal(lastValue('#algorithm-panel', 'display'), 'flex')
    assert.equal(lastValue('#algorithm-panel', 'flex-direction'), 'column')
    assert.equal(lastValue('#algorithm-panel', 'gap'), '28px')
  })

  test('nhãn kiểu của thẻ duyệt đồ thị (.algorithm-card-kind): chữ --muted cỡ --av-fs-caption', () => {
    assert.equal(lastValue('.algorithm-card-kind', 'color'), 'var(--muted)')
    assert.equal(lastValue('.algorithm-card-kind', 'font-size'), 'var(--av-fs-caption)')
  })

  const PAIRS = [
    ['tab chưa chọn (--muted) trên nền trang', '--muted', '--av-bg', 4.5],
    ['tab chọn (--text) trên nền trang', '--text', '--av-bg', 4.5],
    ['gạch chân tab chọn (--av-primary-line) trên nền trang', '--av-primary-line', '--av-bg', 3],
    ['nhãn kiểu thẻ (--muted) trên nền thẻ', '--muted', '--panel', 4.5],
  ]

  for (const [name, foreground, background, minimum] of PAIRS) {
    test(`tương phản: ${name} >= ${minimum}:1`, () => {
      const ratio = contrastRatio(resolve(`var(${foreground})`), resolve(`var(${background})`))

      assert.ok(ratio >= minimum, `${foreground} trên ${background} chỉ ${ratio.toFixed(2)}:1`)
    })
  }
}

// Library card css.
{
  // R5c commit 4: CSS của chữ ẩn thị giác, ký hiệu độ khó, thanh 5 đoạn và ghi chú. happy-dom không tính CSS nên đọc thẳng src/style.css.
  const css = readStyle()
  const sheet = parseStylesheet(css)
  const { tokens } = rootTokens(css)

  function lastValue(selector, property, media = null) {
    return sheet.rules.filter((rule) => rule.media === media && rule.selectors.includes(selector))
      .flatMap((rule) => rule.declarations.filter((declaration) => declaration.property === property).map((declaration) => declaration.value)).at(-1)
  }

  function resolve(value) {
    let current = value

    for (let depth = 0; depth < 6; depth++) {
      const match = /^var\((--[a-z0-9-]+)\)$/.exec(current)

      if (!match) break
      current = tokens.get(match[1])
    }

    return current
  }

  const token = (name) => resolve(`var(${name})`)

  test('.visually-hidden ẩn khỏi mắt nhưng vẫn có trong cây trợ năng: cắt còn 1x1px, KHÔNG display: none hay visibility: hidden', () => {
    assert.equal(lastValue('.visually-hidden', 'position'), 'absolute')
    assert.equal(lastValue('.visually-hidden', 'width'), '1px')
    assert.equal(lastValue('.visually-hidden', 'height'), '1px')
    assert.equal(lastValue('.visually-hidden', 'overflow'), 'hidden')
    assert.equal(lastValue('.visually-hidden', 'clip'), 'rect(0 0 0 0)')
    assert.equal(lastValue('.visually-hidden', 'white-space'), 'nowrap')
    assert.equal(lastValue('.visually-hidden', 'display'), undefined)
    assert.equal(lastValue('.visually-hidden', 'visibility'), undefined)
  })

  test('ký hiệu độ khó dùng font mã (--font-mono) và cách chữ 4px', () => {
    assert.equal(lastValue('.difficulty-symbol', 'font-family'), 'var(--font-mono)')
    assert.equal(lastValue('.difficulty-symbol', 'margin-right'), '4px')
  })

  test('thanh 5 đoạn: hàng flex gap 4px; mỗi đoạn flex 1, cao 6px, bo 3px, nền --border; đoạn đầy (.on) nền --av-primary-line', () => {
    assert.equal(lastValue('.complexity-bar', 'display'), 'flex')
    assert.equal(lastValue('.complexity-bar', 'gap'), '4px')
    assert.equal(lastValue('.complexity-bar > span', 'flex'), '1')
    assert.equal(lastValue('.complexity-bar > span', 'height'), '6px')
    assert.equal(lastValue('.complexity-bar > span', 'border-radius'), '3px')
    assert.equal(lastValue('.complexity-bar > span', 'background'), 'var(--border)')
    assert.equal(lastValue('.complexity-bar > .on', 'background'), 'var(--av-primary-line)')
  })

  test('ghi chú thanh 5 đoạn: chiếm hàng riêng cuối thanh lọc, chữ --muted cỡ --av-fs-caption', () => {
    assert.equal(lastValue('.library-legend', 'flex'), '1 1 100%')
    assert.equal(lastValue('.library-legend', 'order'), '4')
    assert.equal(lastValue('.library-legend', 'color'), 'var(--muted)')
    assert.equal(lastValue('.library-legend', 'font-size'), 'var(--av-fs-caption)')
  })

  const PAIRS = [
    ['đoạn đầy của thanh (--av-primary-line, đồ họa) trên nền thẻ (--panel)', token('--av-primary-line'), token('--panel'), 3],
    ['ghi chú (--muted) trên nền trang', token('--muted'), token('--av-bg'), 4.5],
    ['badge CƠ BẢN (chữ + ký hiệu) trên nền badge', lastValue('.difficulty.easy', 'color'), lastValue('.difficulty.easy', 'background'), 4.5],
    ['badge TRUNG BÌNH (chữ + ký hiệu) trên nền badge', lastValue('.difficulty.medium', 'color'), lastValue('.difficulty.medium', 'background'), 4.5],
  ]

  for (const [name, foreground, background, minimum] of PAIRS) {
    test(`tương phản: ${name} >= ${minimum}:1`, () => {
      const ratio = contrastRatio(resolve(foreground), resolve(background))

      assert.ok(ratio >= minimum, `chỉ ${ratio.toFixed(2)}:1`)
    })
  }
}

// Library filter css.
{
  // R5b commit 3: CSS của ô tìm, chip phân loại, bộ đếm, trạng thái rỗng. Viền điều khiển dùng --border-control (quyết định 12 và 13:
  // ô tìm của Thư viện là chỗ áp đầu tiên cho ô nhập). happy-dom không tính CSS nên đọc thẳng src/style.css.
  const css = readStyle()
  const sheet = parseStylesheet(css)
  const { tokens } = rootTokens(css)

  function lastValue(selector, property, media = null) {
    return sheet.rules.filter((rule) => rule.media === media && rule.selectors.includes(selector))
      .flatMap((rule) => rule.declarations.filter((declaration) => declaration.property === property).map((declaration) => declaration.value)).at(-1)
  }

  function resolve(value) {
    let current = value

    for (let depth = 0; depth < 6; depth++) {
      const match = /^var\((--[a-z0-9-]+)\)$/.exec(current)

      if (!match) break
      current = tokens.get(match[1])
    }

    return current
  }

  const token = (name) => resolve(`var(${name})`)

  test('ô tìm: cao >= 44px, viền --border-control, bo --av-radius-control, nền --panel, chữ --text, placeholder --muted', () => {
    assert.equal(lastValue('.library-search-input', 'min-height'), '44px')
    assert.equal(lastValue('.library-search-input', 'border'), '1px solid var(--border-control)')
    assert.equal(lastValue('.library-search-input', 'border-radius'), 'var(--av-radius-control)')
    assert.equal(lastValue('.library-search-input', 'background'), 'var(--panel)')
    assert.equal(lastValue('.library-search-input', 'color'), 'var(--text)')
    assert.equal(lastValue('.library-search-input::placeholder', 'color'), 'var(--muted)')
  })

  test('không luật nào của ô tìm hay chip đổi outline (giữ vòng focus chung)', () => {
    const outlines = sheet.rules.filter((rule) => rule.selectors.some((selector) => /\.library-(search-input|chip|empty)/.test(selector)))
      .flatMap((rule) => rule.declarations.filter((declaration) => declaration.property.startsWith('outline')))

    assert.deepEqual(outlines, [])
  })

  test('chip: cao >= 44px, viền --border-control, bo tròn; chip đang chọn (aria-pressed) có nền, chữ và viền khác chip thường', () => {
    assert.equal(lastValue('.library-chip', 'min-height'), '44px')
    assert.equal(lastValue('.library-chip', 'border'), '1px solid var(--border-control)')
    assert.equal(lastValue('.library-chip', 'border-radius'), '999px')
    assert.equal(lastValue('.library-chip[aria-pressed="true"]', 'background'), 'var(--av-nav-active-bg)')
    assert.equal(lastValue('.library-chip[aria-pressed="true"]', 'color'), 'var(--av-nav-active-text)')
    assert.equal(lastValue('.library-chip[aria-pressed="true"]', 'border-color'), 'var(--av-primary-line)')
  })

  test('thanh lọc: ô tìm và bộ đếm trên một hàng, nhóm chip xuống hàng riêng và tự xuống dòng', () => {
    assert.equal(lastValue('.library-filters', 'display'), 'flex')
    assert.equal(lastValue('.library-filters', 'flex-wrap'), 'wrap')
    assert.equal(lastValue('.library-chips', 'display'), 'flex')
    assert.equal(lastValue('.library-chips', 'flex-wrap'), 'wrap')
    assert.equal(lastValue('.library-chips', 'flex'), '1 1 100%')
  })

  test('.is-filtered-out ẩn section hết thẻ bằng display: none', () => {
    assert.equal(lastValue('.is-filtered-out', 'display'), 'none')
  })

  test('trạng thái rỗng: khung nét đứt, chữ giữa; nút "Xóa bộ lọc" cao >= 44px, viền --border-control', () => {
    assert.equal(lastValue('.library-empty', 'border'), '1px dashed var(--av-border-dashed)')
    assert.equal(lastValue('.library-empty', 'text-align'), 'center')
    assert.equal(lastValue('.library-empty button', 'min-height'), '44px')
    assert.equal(lastValue('.library-empty button', 'border'), '1px solid var(--border-control)')
  })

  test('mobile (<= 700px): ô tìm rộng hết hàng (không giới hạn max-width)', () => {
    assert.equal(lastValue('.library-search-input', 'max-width', '@media (max-width: 700px)'), 'none')
  })

  const PAIRS = [
    ['placeholder ô tìm (--muted) trên nền --panel', token('--muted'), token('--panel'), 4.5],
    ['chữ ô tìm (--text) trên nền --panel', token('--text'), token('--panel'), 4.5],
    ['bộ đếm (--muted) trên nền trang', token('--muted'), token('--av-bg'), 4.5],
    ['chữ chip thường (--text) trên nền trang', token('--text'), token('--av-bg'), 4.5],
    ['chip chọn: --av-nav-active-text trên nền chọn (--av-primary-line alpha 0,18 trên nền trang)', token('--av-nav-active-text'), token(lastValue('.library-chip[aria-pressed="true"]', 'background').slice(4, -1)), 4.5],
    ['viền ô tìm (--border-control) trên nền --panel', token('--border-control'), token('--panel'), 3],
    ['viền chip (--border-control) trên nền trang', token('--border-control'), token('--av-bg'), 3],
  ]

  for (const [name, foreground, background, minimum] of PAIRS) {
    test(`tương phản: ${name} >= ${minimum}:1`, () => {
      const ratio = contrastRatio(foreground, background)

      assert.ok(ratio >= minimum, `chỉ ${ratio.toFixed(2)}:1`)
    })
  }
}

// Dashboard library.
{
  const css = readStyle()
  const sheet = parseStylesheet(css)
  const tokens = rootTokens(css).tokens
  const value = (selector, property, media = null) => sheet.rules
    .filter((rule) => rule.media === media && rule.selectors.includes(selector))
    .flatMap((rule) => rule.declarations.filter((d) => d.property === property).map((d) => d.value)).at(-1)
  const resolve = (v) => /^var\((--[\w-]+)\)$/.test(v) ? resolve(tokens.get(v.slice(4, -1))) : v
  const grid = 'repeat(auto-fit, minmax(min(100%, max(260px, calc((100% - 32px) / 3))), 1fr))'

  test('Bento: lưới 3/2/1 cột, Sorting chiếm hai cột khi đủ chỗ; thư viện độc lập', () => {
    const tablet = '@media (max-width: 767px)'
    const narrow = '@media (max-width: 440px)'
    assert.equal(value('.dashboard-grid', 'grid-template-columns'), 'repeat(3, minmax(0, 1fr))')
    assert.equal(value('.dashboard-grid', 'gap'), '16px')
    assert.equal(value('.dashboard-grid', 'grid-template-columns', tablet), 'repeat(2, minmax(0, 1fr))')
    assert.equal(value('.dashboard-grid', 'gap', tablet), '10px')
    assert.equal(value('.dashboard-grid', 'grid-template-columns', narrow), 'minmax(0, 1fr)')
    assert.equal(value('.bento-sorting', 'grid-column'), 'span 2')
    assert.equal(value('.bento-sorting', 'grid-column', narrow), 'auto')
    assert.equal(value('.dashboard-card', 'min-height'), '216px')
    assert.equal(value('.dashboard-card', 'min-height', tablet), '180px')
    assert.equal(value('.dashboard-card', 'min-height', narrow), '160px')
    assert.equal(value('.bento-sorting', 'min-height'), '253px')
    assert.equal(value('.bento-sorting', 'min-height', tablet), '210px')
    assert.equal(value('.bento-diagram', 'height'), '104px')
    assert.equal(value('.bento-diagram', 'height', tablet), '85px')
    assert.equal(value('.bento-sorting .bento-diagram', 'height'), '150px')
    assert.equal(value('.bento-sorting .bento-diagram', 'height', tablet), '105px')
    for (const media of ['@media (max-width: 700px)', '@media (max-width: 900px)', '@media (max-width: 1100px)']) {
      assert.equal(value('.dashboard-grid', 'grid-template-columns', media), undefined)
    }
  })

  for (const selector of ['.algorithm-grid', '.structure-grid']) {
    test(`v2-2: ${selector} dùng diện tích thật, tối đa ba cột; mobile một cột`, () => {
      assert.equal(value(selector, 'grid-template-columns'), grid)
      assert.equal(value(selector, 'gap'), '16px')
      assert.equal(value(selector, 'grid-template-columns', '@media (max-width: 767px)'), 'minmax(0, 1fr)')
      for (const media of ['@media (max-width: 700px)', '@media (max-width: 900px)', '@media (max-width: 1100px)']) {
        assert.equal(value(selector, 'grid-template-columns', media), undefined, 'không để luật viewport cũ ép số cột')
      }
    })
  }

  const shellInset = ':is(.main-content, .topbar, .narrow-viewport-notice)'

  test('Bento: shell 768–900px có đủ bề rộng tĩnh cho ba thẻ và vùng nhấn', () => {
    const width = Number.parseFloat(tokens.get('--sidebar-width-collapsed'))
    const pad = Number.parseFloat(value(shellInset, 'padding-inline', '@media (max-width: 1100px)'))
    const gap = Number.parseFloat(value('.dashboard-grid', 'gap'))
    const cardPadding = Number.parseFloat(value('.dashboard-card', 'padding'))
    assert.equal(width, 72)
    assert.equal(pad, 28)

    // Dự trừ scrollbar 24px; đây là phép kiểm hình học CSS, không đo kích thước browser.
    for (const viewport of [768, 820, 900]) {
      const track = (viewport - width - 2 * pad - 24 - 2 * gap) / 3
      const usable = track - 2 * cardPadding - 2
      const sortingUsable = 2 * track + gap - 2 * cardPadding - 2
      assert.ok(usable >= 140 && (sortingUsable * 0.62 - 8) >= 196, `${viewport}px: chỗ cho nội dung Bento`)
    }
  })

  test('v2-2: phép tính ngưỡng grid không bó card, không sinh cột thứ tư', () => {
    // Số dò tay: hai thẻ 260 + gap 16 = 536; ba thẻ + hai gap = 812.
    assert.equal(value('.algorithm-grid', 'grid-template-columns'), grid)
    for (const [width, expected] of [[240, 1], [535, 1], [536, 2], [811, 2], [812, 3], [1600, 3]]) {
      const minimum = Math.min(width, Math.max(260, (width - 32) / 3))
      const columns = Math.floor((width + 16) / (minimum + 16) + 1e-9)
      assert.equal(columns, expected, `nội dung ${width}px`)
      assert.ok((width - (columns - 1) * 16) / columns >= Math.min(260, width))
    }
  })

  test('v2-2: wrapper ô tìm co giãn; input không ép chiều rộng nội tại', () => {
    assert.equal(value('.library-search', 'flex'), '1 1 280px')
    assert.equal(value('.library-search', 'min-width'), '0')
    assert.equal(value('.library-search-input', 'width'), '100%')
    assert.equal(value('.library-search-input', 'min-width'), '0')
  })

  test('v2-2: chip Dashboard/Library chung hợp đồng, trạng thái chọn không chỉ đổi màu', () => {
    const shared = sheet.rules.find((r) => r.selectors.includes('.dashboard-chip') && r.selectors.includes('.library-chip'))
    assert.ok(shared, 'chip phải dùng chung luật thay vì sao chép')
    for (const selector of ['.dashboard-chip', '.library-chip']) {
      assert.equal(value(selector, 'min-height'), '44px')
      assert.equal(value(selector, 'border'), '1px solid var(--border-control)')
    }
    assert.equal(value('.library-chip[aria-pressed="true"]', 'font-weight'), '700')
  })

  test('v2-2: card thống nhất padding/bo góc; hero và CTA có reflow', () => {
    for (const selector of ['.algorithm-card', 'button.structure-card']) {
      assert.equal(value(selector, 'padding'), '20px')
      assert.equal(value(selector, 'border-radius'), '16px')
    }
    assert.equal(value('.dashboard-card', 'padding'), '22px')
    assert.equal(value('.dashboard-card', 'border-radius'), '22px')
    assert.equal(value('.dashboard-card', 'padding', '@media (max-width: 767px)'), '14px')
    assert.equal(value('.dashboard-card', 'border-radius', '@media (max-width: 767px)'), '16px')
    assert.equal(value('.dashboard-hero h2', 'text-wrap'), 'balance')
    assert.equal(value('.dashboard-primary-button', 'flex'), '1 1 180px')
    assert.equal(value('.dashboard-outline-button', 'flex'), '1 1 180px')
  })

  test('v2-2: chữ, viền control, focus và chip chọn giữ ngưỡng WCAG trên nền thật', () => {
    for (const [fg, bg, minimum] of [
      ['--av-text', '--av-surface-1', 4.5], ['--av-text-muted', '--av-surface-1', 4.5],
      ['--border-control', '--av-surface-1', 3], ['--av-focus', '--av-nav-active-bg', 3],
    ]) assert.ok(contrastRatio(resolve(`var(${fg})`), resolve(`var(${bg})`)) >= minimum)
    assert.ok(contrastRatio(resolve(value('.library-chip[aria-pressed="true"]', 'color')),
      resolve(value('.library-chip[aria-pressed="true"]', 'background'))) >= 4.5)
    assert.deepEqual(declarationValues(css, ':focus-visible', 'outline'), ['2px solid var(--av-focus)'])
    assert.equal(value('.library-empty', 'background'), 'var(--panel)')
  })
}
