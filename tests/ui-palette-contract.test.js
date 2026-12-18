import test from 'node:test'
import assert from 'node:assert/strict'
import { readStyle, rootTokens, declarationValues, parseStylesheet } from './helpers/css-tokens.js'
import { contrastRatio } from './helpers/contrast.js'
import { readFile } from 'node:fs/promises'

// Foundation.
{
  const css = readStyle()
  const tokens = rootTokens(css).tokens
  const last = (selector, property) => declarationValues(css, selector, property).at(-1)
  const resolve = (value) => {
    if (value === 'white') return '#ffffff'
    const name = /^var\((--[\w-]+)\)$/.exec(value)?.[1]
    return name ? resolve(tokens.get(name)) : value
  }

  test('v2: viền ô dữ liệu Hash Table đạt 3:1 trên nền ô và khung', () => {
    const edge = resolve(last('.hash-cell', 'stroke'))
    for (const background of [last('.hash-cell', 'fill'), last('.hash-table-frame', 'background')]) {
      assert.ok(contrastRatio(edge, resolve(background)) >= 3, 'viền ô Hash Table phải đạt 3:1')
    }
  })

  for (const surface of ['--av-bg', '--av-sidebar', '--av-surface-1', '--av-surface-2']) {
    test(`v2: chữ, control và focus tương phản trên ${surface}`, () => {
      const bg = resolve(tokens.get(surface))
      for (const name of ['--av-text', '--av-text-muted', '--av-text-subtle']) {
        assert.ok(contrastRatio(resolve(tokens.get(name)), bg) >= 4.5, `${name} trên ${surface}`)
      }
      for (const name of ['--border-control', '--av-focus']) {
        assert.ok(contrastRatio(resolve(tokens.get(name)), bg) >= 3, `${name} trên ${surface}`)
      }
    })
  }

  for (const selector of ['.search-cell.is-checked', '.search-cell.is-eliminated', '.search-cell.is-current', '.search-cell.is-found']) {
    test(`v2: ${selector} đọc được và cue phân biệt trên canvas trắng`, () => {
      const bg = resolve(last(selector, 'background'))
      assert.ok(contrastRatio(resolve(last(selector, 'color')), bg) >= 4.5)
      const edge = last(selector, 'border-color') || last(selector, 'border')?.split(' ').at(-1)
      assert.ok(contrastRatio(resolve(edge), bg) >= 3)
      assert.ok(contrastRatio(resolve(edge), tokens.get('--av-surface-1')) >= 3)
    })
  }

  test('v2: nền cũ đã thay và nhãn nhỏ ở shell/canvas/Queue đạt AA', () => {
    for (const selector of ['.brand-title', '.bar-value', '.queue-front-label', '.queue-rear-label']) {
      assert.ok(contrastRatio(resolve(last(selector, 'color')), tokens.get('--av-surface-1')) >= 4.5, selector)
    }
    assert.equal(last('.visualizer-placeholder', 'background'), 'var(--panel)')
    assert.equal(last('.array-operation-card input', 'background'), 'var(--panel)')
  })

  test('v2: focus rõ trên nav đang chọn; nút chính trắng đạt AA cả hover', () => {
    assert.ok(contrastRatio(tokens.get('--av-focus'), tokens.get('--av-nav-active-bg')) >= 3)
    for (const name of ['--av-primary', '--av-primary-hover']) {
      assert.ok(contrastRatio('#ffffff', tokens.get(name)) >= 4.5)
    }
  })

  test('v2: disabled vẫn đọc được, không làm mờ chữ và có cursor phù hợp', () => {
    assert.equal(last('button:disabled', 'opacity'), '1')
    assert.equal(last('button:disabled', 'cursor'), 'not-allowed')
    assert.ok(contrastRatio(resolve(last('button:disabled', 'color')), resolve(last('button:disabled', 'background'))) >= 4.5)
    assert.equal(last('.array-operation-card .control-button:disabled', 'background'), last('button:disabled', 'background'))
  })

  for (const state of ['comparing', 'swapped', 'sorted']) {
    test(`v2: cột ${state} có biên 3:1 trên nền cột và canvas`, () => {
      const selector = `.array-bar.is-${state}`
      const edge = resolve(last(selector, 'border-color'))
      // Hai gradient nét đứt giữ nguyên cue; nền cuối của swapped là màu pastel.
      const bg = last(selector, 'background').match(/#[\da-f]{6}\s*$/i)?.[0].trim()
      assert.ok(bg, `${selector} thiếu nền pastel`)
      assert.ok(contrastRatio(edge, bg) >= 3)
      assert.ok(contrastRatio(edge, tokens.get('--av-surface-1')) >= 3)
      assert.ok(contrastRatio(tokens.get('--bar-cue'), bg) >= 3)
    })
  }
}

// P3b.
{
  const css = readStyle()
  const sheet = parseStylesheet(css)

  function lastValue(selector, property, media = null) {
    return sheet.rules.filter((rule) => rule.media === media && rule.selectors.includes(selector))
      .flatMap((rule) => rule.declarations.filter((declaration) => declaration.property === property).map((declaration) => declaration.value)).at(-1)
  }

  test('UI5-P3B: Command Palette (#global-search) có header .global-search-head chứa tiêu đề và nút Đóng', async () => {
    const html = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')
    const dialog = html.match(/<dialog id="global-search"[\s\S]*?<\/dialog>/u)?.[0] ?? ''
    assert.match(dialog, /<div class="global-search-head">[\s\S]*?id="global-search-title"[\s\S]*?id="global-search-close"[\s\S]*?<\/div>/u)
    assert.equal(lastValue('.global-search-head', 'display'), 'flex')
    assert.equal(lastValue('.global-search-head', 'justify-content'), 'space-between')
    assert.equal(lastValue('#global-search', 'border-radius'), 'var(--ui-card-radius)')
    assert.equal(lastValue('#global-search-results button', 'width'), '100%')
    assert.equal(lastValue('#global-search-open kbd', 'font-size'), 'var(--av-fs-label)')
  })

  test('UI5-P3B: Library filters dùng bề mặt Soft Bento và thẻ có shadow + reduced-motion', () => {
    assert.equal(lastValue('.library-filters', 'border-radius'), 'var(--ui-card-radius)')
    assert.equal(lastValue('.library-filters', 'background'), 'var(--av-surface-1)')
    assert.equal(lastValue('.library-filters', 'box-shadow'), 'var(--shadow-card)')
    assert.equal(lastValue('.algorithm-card', 'box-shadow'), 'var(--shadow-card)')
    const cards = ':is(button.dashboard-card, button.algorithm-card, button.structure-card):not(:disabled, [aria-disabled=true]):hover'
    assert.equal(lastValue(cards, 'translate', '@media (hover: hover) and (pointer: fine)'), '0 var(--fx-lift)')
    assert.equal(lastValue(':root', '--fx-lift', '@media (prefers-reduced-motion: reduce)'), '0px')
    assert.equal(lastValue(':root[data-motion]', '--fx-lift'), '0px')
  })

  test('UI5-P3B: Sidebar .brand có đường phân cách đáy đồng bộ footer', () => {
    assert.equal(lastValue('.brand', 'border-bottom'), '1px solid var(--border)')
  })


  const { tokens } = rootTokens(css)
  const themed = new Map(sheet.rules.filter(({ media, selectors }) =>
    media === '@supports (color: light-dark(white, black))' && selectors.length === 1 && selectors[0] === ':root'
  ).flatMap(({ declarations }) => declarations.map(({ property, value }) => [property, value])))

  function resolveColor(value, scheme) {
    const token = /^var\((--[\w-]+)\)$/.exec(value)
    if (token) return resolveColor(themed.get(token[1]) ?? tokens.get(token[1]), scheme)
    const pair = /^light-dark\((#[\da-f]+), (#[\da-f]+)\)$/i.exec(value)
    return pair ? pair[scheme === 'dark' ? 2 : 1] : value
  }

  test('UI5-P3B: viền kết quả nhận diện được trong hai theme và mọi trạng thái', () => {
    const result = '#global-search-results button'
    const border = lastValue(result, 'border') ?? lastValue('.dashboard-chip', 'border')
    assert.equal(border, '1px solid var(--border-control)')
    const dialog = lastValue('#global-search', 'background')
    const normal = lastValue(result, 'background')
    const focus = lastValue('button:focus-visible', 'outline').split(' ').at(-1)
    for (const scheme of ['light', 'dark']) {
      const check = (foreground, background, minimum) => {
        const ratio = contrastRatio(resolveColor(foreground, scheme), resolveColor(background, scheme))
        assert.ok(ratio >= minimum, `${scheme} ${foreground}/${background}: ${ratio.toFixed(3)}:1 < ${minimum}:1`)
      }
      check('var(--border-control)', dialog, 3)
      check('var(--border-control)', normal, 3)
      check(lastValue(result, 'color') ?? lastValue('.dashboard-chip', 'color'), normal, 4.5)
      for (const state of [':hover', ':focus-visible']) {
        const selector = result + state
        const active = lastValue(selector, 'background')
        check(lastValue(selector, 'border-color'), dialog, 3)
        check(lastValue(selector, 'border-color'), active, 3)
        check(lastValue(selector, 'color'), active, 4.5)
      }
      check(focus, dialog, 3)
    }
  })

  test('UI5-P3B: nền hover của nút mở Palette thắng nền mặc định của ID', () => {
    assert.equal(lastValue('#global-search-open', 'background'), 'var(--ui-workspace)')
    assert.equal(lastValue('#global-search-open:hover', 'background'), 'var(--ui-lavender)')
    assert.equal(lastValue('#global-search-open:hover', 'border-color'), 'var(--ui-primary)')
  })
}

// Av tokens.
{
  // UI v2: hợp đồng Light Minimal tại docs/design/v2-foundation.md; Spec v1 giữ làm lịch sử.
  // Bảng dưới là hợp đồng của Spec; giá trị Light v2 không đặt tên và chưa dùng ở R2 thì CHƯA khai báo.

  const { tokens, duplicates } = rootTokens(readStyle())

  const SPEC_TOKENS = {
    '--av-bg': '#F7F8FC',
    '--av-sidebar': '#FFFFFF',
    '--av-surface-1': '#FFFFFF',
    '--av-surface-2': '#F1F3F8',
    '--av-surface-3': '#E8ECF3',
    '--av-border': '#DDE2EB',
    '--av-border-strong': '#7C879B',
    '--av-border-dashed': '#7C879B',
    '--av-text': '#172033',
    '--av-text-muted': '#526075',
    '--av-text-subtle': '#5B677A',
    '--av-primary': '#6D28D9',
    '--av-primary-hover': '#5B21B6',
    '--av-primary-text': '#6D28D9',
    '--av-primary-line': '#6D28D9',
    '--av-accent': '#1D4ED8',
    '--av-accent-text': '#1D4ED8',
    '--av-success': '#166534',
    '--av-warning': '#A16207',
    '--av-danger': '#B91C1C',
    '--av-focus': '#6D28D9',
    '--av-nav-active-text': '#6D28D9',
    // Nền mềm của mục nav đang mở (Spec mục 12): lavender đặc #EDE9FE theo Light v2. Thay --purple-active (R3).
    '--av-nav-active-bg': '#EDE9FE',
    // Bo góc 10px của nút/input/select/nav item (Spec mục 5). Spec không đặt tên token bo góc: tên do R3 chọn.
    '--av-radius-control': '10px',
    '--av-space-1': '4px',
    '--av-space-2': '8px',
    '--av-space-3': '12px',
    '--av-space-4': '16px',
    '--av-space-5': '24px',
    '--av-space-6': '32px',
    '--av-space-7': '48px',
    '--av-space-8': '64px',
    // Bảng cỡ chữ Spec mục 3 (chỉ cỡ px; đậm và line-height do từng luật quyết). Spec không đặt tên token: tên do R2 chọn.
    // Spec ghi khoảng ở 3 dòng, R2 chọn một đầu: Card 16–17 -> 16, Body nhỏ 13.5–14 -> 14, Label nhỏ 11–12 -> 12.
    '--av-fs-display': '40px',
    '--av-fs-hero': '34px',
    '--av-fs-page': '28px',
    '--av-fs-h2': '24px',
    '--av-fs-h3': '18px',
    '--av-fs-card': '16px',
    '--av-fs-body': '16px',
    '--av-fs-body-sm': '14px',
    '--av-fs-caption': '13px',
    '--av-fs-label': '12px',
    '--av-fs-code': '14px',
  }

  // Lab điều chỉnh token Light. Giá trị trong tên test giữ nguyên để đối chiếu identity.
  const LAB_COLORS = {
    '--av-bg': '#F1F5F9', '--av-surface-2': '#F8FAFC', '--av-surface-3': '#E2E8F0',
    '--av-border': '#CBD5E1', '--av-border-strong': '#64748B', '--av-border-dashed': '#64748B',
    '--av-text': '#0F172A', '--av-text-muted': '#334155', '--av-text-subtle': '#475569',
  }

  for (const [name, original] of Object.entries(SPEC_TOKENS)) {
    test(`token ${name} có trong :root và đúng giá trị Light v2 ${original}`, () => {
      const expected = LAB_COLORS[name] ?? original
      assert.ok(tokens.has(name), `${name} chưa được khai báo trong :root`)
      assert.equal(tokens.get(name).toLowerCase(), expected.toLowerCase(), `${name} sai giá trị Lab`)
    })
  }

  test('không có token --av-* ngoài danh sách Spec (giá trị Light v2 không tên chưa dùng thì chưa khai báo)', () => {
    const extra = [...tokens.keys()].filter((name) => name.startsWith('--av-') && !(name in SPEC_TOKENS))
    assert.deepEqual(extra, [], `token --av-* ngoài hợp đồng: ${extra.join(', ')}`)
  })

  // Đối chiếu khai báo token và giá trị px mong đợi, gồm các control 14px theo UI4-TY.
  const FONT_SIZE_APPLIED = [
    ['.algorithm-card h4', '--av-fs-card', '16px'],
    ['.structure-card-title', '--av-fs-card', '16px'],
    ['.array-panel-heading h4', '--av-fs-card', '16px'],
    ['.array-operation-card h4', '--av-fs-card', '16px'],
    ['.primary-button', '--av-fs-body-sm', '14px'],
    ['.control-button', '--av-fs-body-sm', '14px'],
    ['.back-button', '--av-fs-body-sm', '14px'],
    ['.stack-operations .array-operation-card label', '--av-fs-body-sm', '14px'],
    ['.dashboard-card-title', '--av-fs-h3', '18px'],
    // R4: .dashboard-card-link và .dashboard-card-status bị gỡ cùng khối thẻ cũ; hai luật tương đương của Dashboard mới thay vào chỗ.
    ['.dashboard-text-link', '--av-fs-body-sm', '14px'],
    ['.dashboard-card-kind', '--av-fs-caption', '13px'],
  ]

  // Bỏ qua vì cỡ hiện tại LỆCH token gần nhất: áp sẽ đổi diện mạo, để R3-R6 quyết theo từng màn hình. [selector, cỡ hiện tại, lý do]
  const FONT_SIZE_SKIPPED = [
    ['.algorithm-symbol', '20px', 'không có bậc 20 trong Spec (H3 18, H2 24)'],
    ['.structure-card-icon', '20px', 'như trên'],
    ['.stat-card strong', '21px', 'không có bậc 21 trong Spec'],
  ]

  const updatedControls = new Set([
    '.primary-button', '.control-button', '.back-button', '.stack-operations .array-operation-card label',
  ])

  for (const [selector, token, pixels] of FONT_SIZE_APPLIED) {
    const name = updatedControls.has(selector)
      ? `${selector} { font-size } dùng var(${token}) cho ${pixels} theo UI4-TY`
      : `${selector} { font-size } dùng var(${token}) thay cho ${pixels} (giá trị token y hệt nên không đổi diện mạo)`
    test(name, () => {
      assert.deepEqual(declarationValues(readStyle(), selector, 'font-size'), [`var(${token})`])
      assert.equal(tokens.get(token), pixels)
    })
  }

  test('luật bị bỏ qua khi áp token cỡ chữ vẫn viết px cũ và đúng là lệch mọi token (danh sách không thừa, không thiếu)', () => {
    const pxTokens = new Set([...tokens].filter(([name]) => name.startsWith('--av-fs-')).map(([, value]) => value))

    for (const [selector, size, reason] of FONT_SIZE_SKIPPED) {
      assert.deepEqual(declarationValues(readStyle(), selector, 'font-size'), [size], `${selector} phải còn ${size}`)
      assert.ok(reason.length > 5, 'mỗi mục bỏ qua phải có lý do')
    }

    for (const [selector, token, pixels] of [
      ['.complexity-card > span', '--av-fs-label', '12px'],
      ['.complexity-card p', '--av-fs-body-sm', '14px'],
    ]) {
      assert.deepEqual(declarationValues(readStyle(), selector, 'font-size'), [`var(${token})`], selector)
      assert.equal(tokens.get(token), pixels, selector)
    }

    // Cỡ icon 20px và số liệu 21px là ngoại lệ ngoài thang token.
    assert.deepEqual(FONT_SIZE_SKIPPED.map(([, size]) => size).filter((size) => pxTokens.has(size)), [])
  })

  test(':root không khai báo trùng token --av-*', () => {
    assert.deepEqual(duplicates.filter((name) => name.startsWith('--av-')), [])
  })
}
