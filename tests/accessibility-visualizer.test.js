import test from 'node:test'
import assert from 'node:assert/strict'
import { readStyle, rootTokens, declarationValues, stripComments, parseStylesheet } from './helpers/css-tokens.js'
import { contrastRatio, blend } from './helpers/contrast.js'

// Canvas colors.
{
  const css = readStyle()
  const code = stripComments(css)

  test('R6b: màu canvas BST/Hash/Graph dùng token --av-primary-text; không còn --purple hay #9b82ff', () => {
    assert.ok(!code.includes('var(--purple)'), 'còn var(--purple)')
    assert.ok(!/#9b82ff/i.test(code), 'còn #9b82ff')
    assert.ok(!rootTokens(css).tokens.has('--purple'), 'alias --purple phải được gỡ khỏi :root')
  })

  test('R6b: các chỗ canvas trước đây dùng --purple nay dùng var(--av-primary-text) (đường viền nút, viền đứt khung rỗng, mũi tên)', () => {
    assert.ok((code.match(/var\(--av-primary-text\)/g) ?? []).length >= 13, 'cần >= 13 chỗ dùng token chữ nhấn (13 chỗ canvas + chỗ cũ)')
    assert.match(code, /border: 2px dashed var\(--av-primary-text\)/)
    assert.deepEqual(declarationValues(css, '.graph-legend-open', 'border'), ['3px dotted var(--av-accent-text)'])
  })

  const CONTROL_RULES = [
    ['.size-control select', 'border'],
    ['.search-toolbar input', 'border'],
    ['#search-algorithm', 'border'],
    ['.array-operation-card input', 'border'],
    ['.bst-toolbar select', 'border'],
    ['.bst-toolbar input', 'border'],
  ]

  for (const [selector, property] of CONTROL_RULES) {
    test(`R6b: viền điều khiển ${selector} dùng --border-control (WCAG 1.4.11 >= 3:1), không hex hay --border`, () => {
      const values = declarationValues(css, selector, property)

      assert.ok(values.length > 0, `không tìm thấy ${selector}`)
      assert.ok(values.some((value) => value === '1px solid var(--border-control)'), `${selector}: ${JSON.stringify(values)}`)
    })
  }
}

// Control button css.
{
  const css = readStyle()
  const sheet = parseStylesheet(css)
  const values = (selector, property) => declarationValues(css, selector, property)

  test('.control-button cao tối thiểu 44px và giữ nguyên trạng thái tương tác', () => {
    assert.deepEqual(values('.control-button', 'min-height'), ['44px'])
    assert.deepEqual(values('.control-button:focus-visible', 'outline'), ['2px solid var(--av-focus)'])
    assert.deepEqual(values('.control-button:focus-visible', 'outline-offset'), ['2px'])
    assert.deepEqual(values('button:disabled', 'opacity'), ['1'])
    assert.deepEqual(values('button:disabled', 'color'), ['var(--av-text-subtle)'])
    assert.deepEqual(values('button:disabled', 'background'), ['var(--av-surface-3)'])
    assert.deepEqual(values('.control-button:hover', 'background'), [])
    assert.deepEqual(values('.control-button:hover:not(:disabled)', 'background'), ['var(--av-primary-hover)'])
  })

  test('nhóm nút thao tác vẫn giữ hai cột ở mobile', () => {
    const operationRules = sheet.rules.filter((rule) => rule.selectors.includes('.array-operations'))
    const baseColumns = operationRules
      .filter((rule) => rule.media === null)
      .flatMap((rule) => rule.declarations.filter((declaration) => declaration.property === 'grid-template-columns').map((declaration) => declaration.value))
    const mobileColumns = operationRules
      .filter((rule) => rule.media === '@media (max-width: 700px)')
      .flatMap((rule) => rule.declarations.filter((declaration) => declaration.property === 'grid-template-columns').map((declaration) => declaration.value))

    assert.deepEqual(baseColumns, ['repeat(2, minmax(0, 1fr))'])
    assert.deepEqual(mobileColumns, [], 'mobile không được ghi đè cấu trúc hai cột của .array-operations')
  })
}

// Primary button css.
{
  const css = readStyle()
  const sheet = parseStylesheet(css)
  const values = (selector, property) => declarationValues(css, selector, property)
  const rule = (selector, media = null) => sheet.rules.find((item) => item.media === media && item.selectors.includes(selector))
  const value = (selector, property, media = null) => rule(selector, media)?.declarations.find((declaration) => declaration.property === property)?.value

  test('.primary-button có vùng chạm 44px và giữ nguyên các declaration tương tác', () => {
    assert.equal(value('.primary-button', 'min-height'), '44px')
    assert.equal(value('.primary-button', 'padding'), '11px 16px')
    const press = ':where(.app-layout, .le-tools) :is(button, summary):not(:disabled, [aria-disabled=true]):active'
    const disabled = ':where(.app-layout, .le-tools) button:is(:disabled, [aria-disabled=true])'
    assert.equal(value(press, 'translate'), '0 var(--fx-press)')
    assert.equal(values(':root[data-motion]', '--fx-press').at(-1), '0px')
    assert.equal(value(disabled, 'translate'), 'none')
    assert.equal(value('.primary-button:hover:not(:disabled)', 'background'), 'var(--av-primary-hover)')
    assert.equal(value('button:disabled', 'opacity'), '1')
    assert.equal(value('button:disabled', 'cursor'), 'not-allowed')
    assert.equal(value('.primary-button:hover', 'transform'), undefined)
    assert.equal(value('button:disabled', 'background'), 'var(--av-surface-3)')
    assert.equal(value('.array-operation-card .control-button:disabled', 'background'), 'var(--av-surface-3)')
  })

  test('.primary-button thừa hưởng focus-visible chung và không làm đổi nút dashboard', () => {
    assert.equal(value('button:focus-visible', 'outline'), '2px solid var(--av-focus)')
    assert.equal(value('button:focus-visible', 'outline-offset'), '2px')
    assert.equal(rule('.primary-button:focus-visible'), undefined)
    assert.equal(value('.array-toolbar .primary-button', 'flex-shrink'), '0')
    assert.equal(value('.dashboard-primary-button', 'min-height'), '44px')
  })
}

// Touch targets css.
{
  const css = readStyle()
  const sheet = parseStylesheet(css)

  function minimumHeights(selector) {
    return sheet.rules
      .filter((rule) => rule.selectors.includes(selector))
      .flatMap((rule) => rule.declarations
        .filter((declaration) => declaration.property === 'min-height')
        .map((declaration) => Number.parseFloat(declaration.value)))
  }

  test('các control thao tác ở Array, Searching, BST, Hash Table và Graph đạt tối thiểu 44px', () => {
    const selectors = [
      '.back-button',
      '.size-control select',
      '.search-toolbar input',
      '#search-algorithm',
      '.array-operation-card input',
      '.bst-toolbar input',
      '.bst-toolbar select',
    ]

    for (const selector of selectors) {
      const heights = minimumHeights(selector)
      assert.ok(heights.length > 0, `${selector}: thiếu min-height`)
      assert.ok(heights.every((height) => height >= 44), `${selector}: min-height ${heights.join(', ')}px nhỏ hơn 44px`)
    }
  })
}

// Visualizer contrast.
{
  const css = readStyle()
  const tokens = rootTokens(css).tokens
  const latest = (selector, property) => declarationValues(css, selector, property).at(-1)
  const tokenColor = (name) => tokens.get(name)
  const resolve = (value) => {
    const name = /^var\((--[\w-]+)\)$/.exec(value)?.[1]
    return name ? resolve(tokenColor(name)) : value
  }

  const AA_TEXT = 4.5
  const NON_TEXT = 3
  const panel = tokenColor('--av-surface-1')

  test('R6c: dấu ✓ trong Graph dùng chữ chính và đạt AA trên nền trạng thái đã hoàn tất', () => {
    const checkColor = latest('.graph-vertex-check', 'fill')
    const completedFill = blend(tokenColor('--av-success'), 0.22, panel)

    assert.equal(checkColor, 'var(--av-text)')
    assert.ok(contrastRatio(tokenColor('--av-text'), completedFill) >= AA_TEXT)
  })

  test('R6c: văn bản trạng thái tìm kiếm đạt AA trên từng nền trạng thái', () => {
    const pairs = ['.search-cell.is-current', '.search-cell.is-found', '.search-cell.is-checked', '.search-cell.is-eliminated']
      .map((selector) => [selector, resolve(latest(selector, 'color')), resolve(latest(selector, 'background'))])

    for (const [state, foreground, background] of pairs) {
      assert.ok(contrastRatio(foreground, background) >= AA_TEXT, `${state}: ${contrastRatio(foreground, background).toFixed(2)}:1`)
    }
  })

  test('R6c: placeholder Array và nút chính ở trạng thái hover đạt AA cho chữ thường', () => {
    const placeholder = latest('.array-operation-card input::placeholder', 'color')
    const buttonColor = latest('.primary-button', 'color')
    const hoverBackground = latest('.primary-button:hover:not(:disabled)', 'background')
    const resolvedButtonColor = buttonColor === 'white' ? '#ffffff' : resolve(buttonColor)
    const resolvedHoverBackground = tokenColor(hoverBackground.match(/--[\w-]+/)?.[0])

    assert.ok(contrastRatio(resolve(placeholder), resolve(latest('.array-operation-card input', 'background'))) >= AA_TEXT, 'placeholder trên nền input')
    assert.ok(contrastRatio(resolvedButtonColor, tokenColor('--av-primary')) >= AA_TEXT, 'nút chính bình thường')
    assert.ok(contrastRatio(resolvedButtonColor, resolvedHoverBackground) >= AA_TEXT, 'nút chính khi hover')
  })

  test('R6c: trạng thái tìm kiếm không làm giảm tương phản chữ bằng opacity hoặc grayscale', () => {
    for (const selector of ['.search-cell.is-checked', '.search-cell.is-eliminated']) {
      assert.equal(latest(selector, 'opacity'), undefined, `${selector} không dùng opacity để quyết định tương phản chữ`)
      assert.equal(latest(selector, 'filter'), undefined, `${selector} không áp grayscale lên chữ`)
    }

    assert.equal(latest('.search-cell.is-eliminated', 'color'), 'var(--av-text)')
    assert.equal(latest('.search-cell.is-eliminated', 'background'), 'var(--av-surface-2)')
    assert.equal(latest('.search-cell.is-checked', 'color'), 'var(--av-accent-text)')
  })

  test('R6c: viền trạng thái tìm kiếm và chỉ báo vị trí Queue đạt tương phản phi văn bản 3:1', () => {
    const checkedBorder = latest('.search-cell.is-checked', 'border-color')
    const eliminatedBorder = latest('.search-cell.is-eliminated', 'border').split(' ').at(-1)

    assert.ok(contrastRatio(resolve(checkedBorder), resolve(latest('.search-cell.is-checked', 'background'))) >= NON_TEXT, 'viền trạng thái đã kiểm tra trên nền')
    assert.ok(contrastRatio(resolve(eliminatedBorder), resolve(latest('.search-cell.is-eliminated', 'background'))) >= NON_TEXT, 'viền trạng thái đã loại trên nền')

    const queueLabels = [
      ['.queue-front-label', 'var(--av-success)'],
      ['.queue-rear-label', 'var(--av-accent)'],
    ]
    for (const [selector, foreground] of queueLabels) {
      assert.equal(latest(selector, 'color'), foreground)
      assert.ok(contrastRatio(resolve(foreground), panel) >= AA_TEXT, `${selector} trên panel phải đạt AA cho chữ nhỏ`)
    }
  })

  test('R6c: màu trạng thái trực quan hóa giữ tương phản phi văn bản tối thiểu 3:1 trên panel sáng', () => {
    const resolveColor = (value) => value.startsWith('var(')
      ? tokenColor(value.match(/--[\w-]+/)[0])
      : value
    const pairs = [
      ['đang xét / pseudocode', latest('.pseudocode-line.is-active', 'border-left-color'), panel],
      ['đường đi BST/Hash/Graph', latest('.bst-edge.is-path', 'stroke'), panel],
      ['đỉnh hoàn tất BST/Hash/Graph', latest('.bst-node-ring', 'stroke'), panel],
      ['cạnh kế tiếp BST', latest('.bst-node.is-successor .bst-node-circle', 'stroke'), panel],
      ['cột đã đổi chỗ', latest('.array-bar.is-swapped', 'border-color'), panel],
      ['cột đã sắp xếp', latest('.array-bar.is-sorted', 'border-color'), panel],
    ]

    for (const [state, color, background] of pairs) {
      const foreground = resolveColor(color)

      assert.ok(contrastRatio(foreground, background) >= NON_TEXT, `${state}: ${contrastRatio(foreground, background).toFixed(2)}:1`)
    }
  })
}
