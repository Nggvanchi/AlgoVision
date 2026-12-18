import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setImmediate as nextTurn } from 'node:timers/promises'
import { runInNewContext } from 'node:vm'
import { Window } from 'happy-dom'
import { bootApp } from '../src/bootstrap.js'
import { initTheme } from '../src/theme.js'
import { withFullApp, SCREENS, template } from './helpers/app-dom.js'
import { BASE_DELAY } from '../src/step-tools.js'
import { blend, contrastRatio } from './helpers/contrast.js'
import { declarationValues, parseStylesheet, readStyle, rootTokens, countVarUses, stripComments } from './helpers/css-tokens.js'
import { initLearningPanels } from '../src/learning-panel.js'

// Theme.
{
  const template = readFileSync(new URL('../public/templates/app.html', import.meta.url), 'utf8')
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8')

  function choose(document, value) {
    const button = document.getElementById('theme-toggle')
    const status = document.getElementById(button.getAttribute('aria-labelledby'))
    button.click()
    assert.equal(document.documentElement.getAttribute('data-theme') ?? 'system', value)
    assert.equal(status.textContent, { light: 'Giao diện sáng', dark: 'Giao diện tối', system: 'Giao diện theo hệ thống' }[value])
    assert.equal(button.title, status.textContent)
  }

  test('Retry chỉ khởi tạo theme một lần và URL lưu lựa chọn qua reload', async () => {
    const window = new Window({ url: 'https://algovision.test/#/algorithms/binary-search' })
    const { document } = window
    const reload = new Window()
    try {
      document.write(index)
      reload.document.write(index)
      let attempts = 0
      let starts = 0
      const boot = (target, fetchImpl, start) => bootApp(target.querySelector('#app'), { fetchImpl, start })
      const ok = () => ({ ok: true, text: async () => template })

      await boot(document, async () => ++attempts < 3 ? { ok: false, status: 503 } : ok(), () => {
        starts++
        initTheme(document)
      })

      const retry = document.querySelector('.load-error-retry')
      assert.ok(retry)
      assert.equal(starts, 0)
      retry.click()
      await nextTurn()
      assert.equal(starts, 0)
      retry.click()
      await nextTurn()
      assert.equal(starts, 1)
      assert.equal(attempts, 3)

      const root = document.documentElement
      const system = document.getElementById('theme-toggle')
      assert.equal(system.title, 'Giao diện theo hệ thống')
      assert.equal(document.getElementById('theme-status').getAttribute('role'), 'status')
      assert.equal(root.getAttribute('data-theme'), null)

      const writes = []
      const set = root.setAttribute.bind(root)
      root.setAttribute = (name, value) => {
        if (name === 'data-theme') writes.push(value)
        set(name, value)
      }
      choose(document, 'light')
      assert.equal(root.getAttribute('data-theme'), 'light')
      assert.equal(window.location.search, '?theme=light')
      choose(document, 'dark')
      assert.equal(root.getAttribute('data-theme'), 'dark')
      assert.equal(window.location.search, '?theme=dark')
      choose(document, 'system')
      assert.equal(root.getAttribute('data-theme'), null)
      assert.equal(window.location.search, '')
      assert.deepEqual(writes, ['light', 'dark'])
      choose(document, 'light')
      choose(document, 'dark')

      assert.equal(window.location.hash, '#/algorithms/binary-search')
      const startTheme = readFileSync(new URL('../public/theme-preference.js', import.meta.url), 'utf8')
      runInNewContext(startTheme, { document: reload.document, location: window.location, URLSearchParams })
      await boot(reload.document, ok, () => initTheme(reload.document))
      assert.equal(reload.document.getElementById('theme-toggle').title, 'Giao diện tối')
      assert.equal(reload.document.documentElement.getAttribute('data-theme'), 'dark')
    } finally {
      await window.happyDOM.close()
      await reload.happyDOM.close()
    }
  })

  test('đổi theme và thu gọn/mở rộng sidebar khi Bubble Sort đang chạy hoặc tạm dừng giữ trạng thái và focus', async () => {
    await withFullApp(({ document, scheduler }) => {
      initTheme(document)
      SCREENS.find(({ name }) => name === 'sorting-detail').open(document)

      const find = (selector) => document.querySelector(selector)
      const themeToggle = find('#theme-toggle')
      const motion = find('#motion-toggle')
      const size = find('#array-size')
      const speed = find('input[name="sort-speed"][value="2"]')
      const slider = find('#sort-step-slider')
      const bars = find('#array-bars')
      const picker = find('#sorting-section [data-learning-select]')
      const collapse = find('#nav-algorithms')
      const layout = find('.app-layout')
      size.value = '8'
      find('#start-button').click()
      picker.value = 'complexity'
      picker.dispatchEvent(new document.defaultView.Event('change', { bubbles: true }))
      speed.click()
      assert.equal(bars.children.length, 8)
      assert.ok(speed.checked)

      const snapshot = () => ({
        size: size.value,
        speed: speed.checked,
        slider: [slider.value, slider.max, slider.getAttribute('aria-valuetext')],
        bars: bars.innerHTML,
        trace: find('#learning-pseudocode').innerHTML,
        learning: [picker.value, picker.closest('.visualizer-panel').innerHTML],
        counters: ['#comparison-count', '#swap-count', '#shift-count', '#step-count', '#simulation-message']
          .map((id) => find(id).textContent),
        timer: [scheduler.pendingCount, scheduler.cancelCount, [...scheduler.scheduledDelays]],
        title: document.title,
        breadcrumb: find('.topbar .breadcrumb').textContent,
        active: [...document.querySelectorAll('#sidebar [aria-current]')]
          .map((item) => [item.dataset.sortNav, item.getAttribute('aria-current')]),
      })

      const elements = () => [
        find('#theme-toggle'), motion, find('#array-size'), find('input[name="sort-speed"][value="2"]'),
        find('#sort-step-slider'), find('#array-bars'), find('#sorting-section [data-learning-select]'),
        collapse, find('#sidebar .nav-subitem[aria-current="page"]'), ...bars.children,
      ]

      function assertPreserved(control, action) {
        control.focus()
        const before = snapshot()
        const previous = elements()
        action()
        assert.deepEqual(snapshot(), before)
        const current = elements()
        assert.ok(previous.length === current.length && previous.every((element, index) => element === current[index]),
          'DOM giữ nguyên định danh')
        assert.ok(document.activeElement === control, `focus vẫn ở #${control.id}`)
      }

      function assertSidebarToggle() {
        const expanded = collapse.getAttribute('aria-expanded')
        assert.ok(expanded === 'true' || expanded === 'false')
        const theme = document.documentElement.getAttribute('data-theme')
        const themeTitle = themeToggle.title
        const before = snapshot()
        collapse.focus()
        collapse.click()
        assert.deepEqual(snapshot(), before)
        assert.equal(document.activeElement, expanded === 'true' ? collapse : find('#nav-algorithms-panel [aria-current="page"]'))
        assert.equal(collapse.getAttribute('aria-expanded'), expanded === 'true' ? 'false' : 'true')
        assert.equal(layout.classList.contains('is-sidebar-collapsed'), true)
        assert.equal(document.documentElement.getAttribute('data-theme'), theme)
        assert.equal(themeToggle.title, themeTitle)
      }

      assert.deepEqual(snapshot().active, [['bubble', 'page']])
      find('#run-sort').click()
      assert.equal(scheduler.pendingCount, 1)
      assertPreserved(themeToggle, () => choose(document, 'light'))
      assertPreserved(themeToggle, () => choose(document, 'dark'))
      assertPreserved(motion, () => motion.click())
      assert.equal(motion.getAttribute('aria-pressed'), 'true')
      assertSidebarToggle()
      assertSidebarToggle()
      const step = slider.value
      scheduler.advance(BASE_DELAY / 2)
      assert.notEqual(slider.value, step, 'timer tiếp tục từ bước đang chạy')
      find('#pause-sort').click()
      assert.equal(scheduler.pendingCount, 0)
      assertPreserved(themeToggle, () => choose(document, 'system'))
      assertPreserved(themeToggle, () => choose(document, 'light'))
      assertPreserved(motion, () => motion.click())
      assert.equal(motion.getAttribute('aria-pressed'), 'false')
      assertSidebarToggle()
      assertSidebarToggle()
      assertPreserved(themeToggle, () => choose(document, 'dark'))
      assertPreserved(themeToggle, () => choose(document, 'system'))
      find('#run-sort').click()
      assert.equal(scheduler.pendingCount, 1)
    })
  })

  test('Motion tôn trọng OS reduce, giữ lựa chọn riêng trong phiên và phản ánh trạng thái hiệu lực', async () => {
    await withFullApp(({ document, window }) => {
      const media = new window.EventTarget()
      media.matches = true
      window.matchMedia = (query) => {
        assert.equal(query, '(prefers-reduced-motion: reduce)')
        return media
      }
      initTheme(document)
      const motion = document.querySelector('#motion-toggle')
      const root = document.documentElement
      motion.focus()
      assert.equal(motion.getAttribute('aria-pressed'), 'true')
      assert.match(motion.getAttribute('aria-label'), /theo hệ thống/)
      motion.click()
      assert.equal(root.hasAttribute('data-motion'), false)
      assert.ok(document.activeElement === motion)
      media.matches = false
      media.dispatchEvent(new window.Event('change'))
      assert.equal(motion.getAttribute('aria-pressed'), 'false')
      motion.click()
      assert.equal(root.hasAttribute('data-motion'), true)
      media.matches = true
      media.dispatchEvent(new window.Event('change'))
      motion.click()
      assert.equal(root.hasAttribute('data-motion'), true)
      media.matches = false
      media.dispatchEvent(new window.Event('change'))
      assert.equal(motion.getAttribute('aria-pressed'), 'true')
      motion.click()
      assert.equal(motion.getAttribute('aria-pressed'), 'false')
    })
  })
}

// Theme css.
{
  const css = readStyle()
  const rules = parseStylesheet(css).rules
  const { tokens } = rootTokens(css)
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8')
  const template = readFileSync(new URL('../public/templates/app.html', import.meta.url), 'utf8')

  const enhancements = rules.filter(({ media }) => media?.startsWith('@supports (color: light-dark('))
  const themed = new Map(enhancements
    .filter(({ selectors }) => selectors.length === 1 && selectors[0] === ':root')
    .flatMap(({ declarations }) => declarations.map(({ property, value }) => [property, value])))

  function resolve(value, scheme) {
    const pair = /^light-dark\((#[\da-f]+), (#[\da-f]+)\)$/i.exec(value)
    if (pair) return pair[scheme === 'dark' ? 2 : 1]
    const alias = /^var\((--[\w-]+)\)$/.exec(value)
    return alias ? resolve(themed.get(alias[1]) ?? tokens.get(alias[1]), scheme) : value
  }

  const color = (name, scheme = 'dark') => resolve(`var(${name})`, scheme)

  test('khai báo System sớm và có fallback Light khi thiếu light-dark()', () => {
    assert.match(index, /<head>\s*<meta charset="UTF-8"\s*\/>\s*<meta name="color-scheme" content="light dark"\s*\/>/)
    assert.match(index, /<html lang="vi">/)
    assert.equal(rules.find(({ selectors }) => selectors[0] === ':root').declarations
      .find(({ property }) => property === 'color-scheme').value, 'light')
    assert.equal(themed.get('color-scheme'), 'light dark')
    for (const scheme of ['light', 'dark']) {
      assert.ok(enhancements.some(({ selectors, declarations }) => selectors.includes(`:root[data-theme="${scheme}"]`) &&
        declarations.some(({ property, value }) => property === 'color-scheme' && value === scheme)))
    }
  })

  test('Một nút theme và nút motion sau breadcrumb, giữ kích thước và focus', () => {
    const topbar = template.match(/<div class="page-shell">\s*<header class="topbar">([\s\S]*?)<\/header>/)?.[1]
    assert.ok(topbar)
    assert.match(topbar, /<ol class="breadcrumb">[\s\S]*?<\/ol>[\s\S]*?<\/nav>\s*<div class="topbar-actions">[\s\S]*?id="global-search-open"[\s\S]*?<button type="button" id="theme-toggle" aria-labelledby="theme-status"/)
    assert.equal([...template.matchAll(/id="theme-toggle"/g)].length, 1)
    assert.match(topbar, /id="theme-status"[^>]*role="status"/)
    for (const [theme, icon] of [['light', 'sun'], ['dark', 'moon'], ['system', 'monitor']]) {
      assert.match(topbar, new RegExp(`<svg data-theme-icon="${theme}" aria-hidden="true"[^>]*><use href="#icon-${icon}"`))
    }
    assert.equal([...template.matchAll(/id="motion-toggle"/g)].length, 1)
    assert.match(topbar, /<button type="button" id="motion-toggle" aria-label="[^"]+"/)
    assert.deepEqual(declarationValues(css, '#theme-toggle', 'height'), ['var(--ui-icon-control)'])
    assert.deepEqual(declarationValues(css, '#theme-toggle', 'width'), ['var(--ui-icon-control)'])
    const ui = readFileSync(new URL('../src/lessons/styles.css', import.meta.url), 'utf8')
    assert.deepEqual(declarationValues(ui, ':root', '--ui-icon-control'), ['var(--ui-control-height)'])
    assert.deepEqual(declarationValues(css, ':focus-visible', 'outline'), ['2px solid var(--av-focus)'])
    assert.match(main, /function startApp\(\)\s*\{[^}]*\binitTheme\(document\)/)
    assert.match(main, /bootApp\([^\n]*\{ start: startApp \}\)/)
  })

  test('giá trị Light giữ đúng palette BASE khi hỗ trợ light-dark()', () => {
    const light = {
      '--av-bg': '#f1f5f9', '--av-sidebar': '#ffffff', '--av-surface-1': '#ffffff',
      '--av-surface-2': '#f8fafc', '--av-surface-3': '#e2e8f0', '--av-border': '#cbd5e1',
      '--av-text': '#0f172a', '--av-text-muted': '#334155', '--av-text-subtle': '#475569',
      '--av-primary': '#6d28d9', '--av-primary-hover': '#5b21b6', '--av-primary-text': '#6d28d9',
      '--av-primary-line': '#6d28d9', '--av-focus': '#6d28d9', '--av-accent': '#1d4ed8',
      '--av-accent-text': '#1d4ed8', '--av-success': '#166534', '--av-warning': '#a16207',
      '--av-danger': '#b91c1c', '--av-nav-active-text': '#6d28d9', '--av-nav-active-bg': '#ede9fe',
      '--state-active': '#a16207', '--bar-cue': '#0d0f15',
    }
    for (const [name, value] of Object.entries(light)) assert.equal(color(name, 'light').toLowerCase(), value, name)
  })

  test('Dark đạt AA cho chữ, viền điều khiển, focus và cue của các mô phỏng', () => {
    const panel = color('--av-surface-1')
    assert.notEqual(panel, color('--av-surface-1', 'light'), 'Dark phải áp dụng palette riêng')
    const value = (selector, property) => declarationValues(css, selector, property).at(-1)
    const pairs = [
      ['chữ chính/nền', color('--av-text'), color('--av-bg'), 4.5],
      ['chữ phụ/nền', color('--av-text-muted'), color('--av-surface-3'), 4.5],
      ['chữ nhỏ/nền', color('--av-text-subtle'), color('--av-surface-3'), 4.5],
      ['mục điều hướng đang chọn', color('--av-nav-active-text'), color('--av-nav-active-bg'), 4.5],
      ['chữ nút chính', resolve(value('.primary-button', 'color'), 'dark'), color('--av-primary'), 4.5],
      ['chữ nút chính khi hover', resolve(value('.primary-button', 'color'), 'dark'), color('--av-primary-hover'), 4.5],
      ['viền select', color('--border-control'), panel, 3],
      ['vòng focus', color('--av-focus'), color('--av-surface-3'), 3],
      ['Sorting cue so sánh', color('--bar-cue'), value('.array-bar.is-comparing', 'background'), 3],
      ['Sorting cue đổi chỗ', color('--bar-cue'), value('.array-bar.is-swapped', 'background').split(' ').at(-1), 3],
      ['Sorting cue hoàn tất', color('--bar-cue'), value('.array-bar.is-sorted', 'background'), 3],
      ['Searching đang xét', value('.search-cell.is-current', 'color'), value('.search-cell.is-current', 'background'), 4.5],
      ['Searching đã kiểm tra', color('--av-accent-text'), color('--av-surface-3'), 4.5],
      ['BST/Hash/Graph đường đi', color('--av-accent-text'), panel, 3],
      ['BST/Hash/Graph đang xét', color('--state-active'), panel, 3],
      ['BST/Hash/Graph hoàn tất', color('--av-success'), panel, 3],
      ['Graph dấu hoàn tất', color('--av-text'), blend(color('--av-success'), 0.22, panel), 4.5],
    ]
    for (const [selector, property] of [
      ['.search-cell.is-found', '--av-success'],
      ['.array-status', '--av-success'],
      ['.array-status[data-state="error"]', '--av-danger'],
      ['#stack-status.is-error', '--av-danger'],
      ['#linked-list-status[data-type="error"]', '--av-danger'],
    ]) {
      assert.equal(value(selector, 'color'), `var(${property})`)
      const ink = enhancements.find(({ selectors }) => selectors.includes(selector))
        ?.declarations.find((declaration) => declaration.property === property)?.value
      assert.equal(resolve(ink, 'light').toLowerCase(), tokens.get(property).toLowerCase())
      pairs.push([selector, resolve(ink, 'dark'), value(selector, 'background'), 4.5])
    }
    for (const [role, foreground, background, min] of pairs) {
      const ratio = contrastRatio(foreground, background)
      assert.ok(ratio >= min, `${role}: ${ratio.toFixed(2)}:1, yêu cầu ${min}:1`)
    }
  })

  test('Dark giữ tương phản tốc độ khi hover/checked/focus và bộ chọn Learning Panel', () => {
    const value = (selector, property) => declarationValues(css, selector, property).at(-1)
    const paint = (selector, property) => resolve(value(selector, property), 'dark')
    const hover = paint(':where(.adaptive-visualizer) .speed-option input:hover:not(:checked):not(:disabled) + span', 'background')
    const checkedSelector = '.speed-option input:checked + span'
    const checked = paint(checkedSelector, 'background')
    const focus = resolve(value('.speed-option input:focus-visible + span', 'outline').split(' ').at(-1), 'dark')
    const learning = '.learning-panel-picker select'
    const panel = paint(learning, 'background')
    assert.equal(panel, color('--av-surface-1'))
    for (const [foreground, background, min] of [
      [paint('.speed-option span', 'color'), hover, 4.5],
      [paint(checkedSelector, 'color'), checked, 4.5],
      [paint(checkedSelector, 'border-color'), checked, 3],
      [focus, hover, 3],
      [focus, checked, 3],
      [focus, panel, 3],
      [paint(learning, 'color'), panel, 4.5],
      [resolve(value(learning, 'border').split(' ').at(-1), 'dark'), panel, 3],
    ]) assert.ok(contrastRatio(foreground, background) >= min, `${foreground}/${background} cần đạt ${min}:1`)
  })

  test('Motion giảm transition và cuộn ở root, drawer, overlay và pseudo-elements, giữ media OS', () => {
    const preferences = rules.find(({ selectors }) => selectors.includes(':root[data-motion] *'))
    assert.deepEqual(preferences.selectors, [':root[data-motion]', ':root[data-motion] *', ':root[data-motion] *::before', ':root[data-motion] *::after'])
    const os = rules.find(({ media, selectors }) => media === '@media (prefers-reduced-motion: reduce)' && selectors.includes('*'))
    assert.deepEqual(preferences.declarations, os.declarations)
  })

  test('Bề mặt Palette, Dashboard và Graph giữ tương phản ở Light/Dark', () => {
    const value = (selector, property) => declarationValues(css, selector, property).at(-1)
    for (const scheme of ['light', 'dark']) {
      const canvas = resolve(value('.graph-frame', 'background'), scheme)
      const panel = color('--panel', scheme)
      const page = color('--av-bg', scheme)
      const palette = resolve(value('#global-search', 'background'), scheme)
      const input = resolve(value('.library-search-input', 'background'), scheme)
      const hero = resolve(value('.dashboard-hero', 'background'), scheme)
      const focus = color('--av-focus', scheme)
      const pairs = [
        ['chữ hộp thoại', value('#global-search', 'color'), palette, 4.5],
        ['trạng thái kết quả', value('#global-search [role="status"]', 'color'), palette, 4.5],
        ['nút kết quả', value('.dashboard-chip', 'color'), palette, 4.5],
        ['nút kết quả hover', value('.dashboard-chip', 'color'), color('--av-surface-2', scheme), 4.5],
        ['viền ô tìm', value('.library-search-input', 'border').split(' ').at(-1), input, 3],
        ['gợi ý nhập', value('.library-search-input::placeholder', 'color'), input, 4.5],
        ['focus hộp thoại', focus, palette, 3],
        ['focus opener', focus, page, 3],
        ['mô tả Dashboard', value('.dashboard-description', 'color'), hero, 4.5],
        ['CTA Dashboard', value('.dashboard-primary-button', 'color'), color('--av-primary', scheme), 4.5],
        ['focus CTA Dashboard', focus, hero, 3],
        ['chữ kết quả Graph', value('.stat-card strong', 'color'), panel, 4.5],
        ['viền canvas Graph', value('.graph-frame', 'border-color'), panel, 3],
        ['nhãn canvas Graph', value('.graph-vertex-label', 'fill'), color('--panel-hover', scheme), 4.5],
        ['Graph trống', value('.graph-empty', 'fill'), canvas, 4.5],
        ['dấu đỉnh đang xét', value('.graph-vertex-marker', 'fill'), canvas, 4.5],
        ['cạnh Graph', value('.graph-edge', 'stroke'), canvas, 3],
        ['cạnh Graph đang xét', value('.graph-edge.is-current', 'stroke'), canvas, 3],
        ['vòng Graph hoàn tất', value('.graph-vertex-ring', 'stroke'), canvas, 3],
      ]
      for (const [role, foreground, background, minimum] of pairs) {
        const ratio = contrastRatio(resolve(foreground, scheme), background)
        assert.ok(ratio >= minimum, `${scheme} ${role}: ${ratio.toFixed(2)}:1 < ${minimum}:1`)
      }
    }
  })

  test('UI5 Sorting/Searching: bề mặt thẻ và ô trung tính giữ tương phản, control giữ focus', () => {
    const value = (selector, property) => declarationValues(css, selector, property).at(-1)
    const scope = ':where(#sorting-section, #search-section)'
    const stat = `${scope} .stat-card`
    const picker = `${scope} .learning-panel-picker`
    const controlRadius = 'var(--av-radius-control)'
    for (const selector of ['.size-control select', '.search-toolbar input', '#search-algorithm', '.search-cell', stat]) {
      assert.equal(value(selector, 'border-radius'), controlRadius, selector)
    }
    assert.equal(value('.search-cell', 'background'), 'var(--av-surface-2)')
    assert.equal(value(stat, 'background'), 'var(--av-surface-2)')

    for (const scheme of ['light', 'dark']) {
      const paint = (selector, property) => resolve(value(selector, property), scheme)
      const panel = color('--panel', scheme)
      const cell = paint('.search-cell', 'background')
      const statSurface = paint(stat, 'background')
      const edge = resolve(value('.search-cell', 'border').split(' ').at(-1), scheme)
      const focus = resolve(value(':focus-visible', 'outline').split(' ').at(-1), scheme)
      for (const [foreground, background, min] of [
        [color('--text', scheme), cell, 4.5],
        [color('--muted', scheme), statSurface, 4.5],
        [color('--text', scheme), statSurface, 4.5],
        [paint(picker, 'color'), panel, 4.5],
        [edge, cell, 3],
        [edge, panel, 3],
        [focus, panel, 3],
      ]) assert.ok(contrastRatio(foreground, background) >= min, `${scheme}: ${foreground}/${background} cần đạt ${min}:1`)
    }
  })

  test('UI5 Searching: viền kép của kết quả và mẫu chú giải dùng cùng cue, không cần quầng ngoài', () => {
    const value = (selector, property) => declarationValues(css, selector, property).at(-1)
    const cell = value('.search-cell.is-found', 'box-shadow')
    assert.equal(cell, value('.search-legend-dot.is-found', 'box-shadow'))
    const rings = cell.split(',').map((ring) => ring.trim())
    assert.equal(rings.length, 2)
    for (const ring of rings) assert.match(ring, /^inset /)
    assert.match(value('.search-cell.is-eliminated', 'border'), /\bdashed\b/)
    assert.equal(value('.search-cell.is-checked', 'border-style'), 'dashed')
  })

  test('Studio: bề mặt dữ liệu và playback giữ tương phản focus, nhãn và viền control', () => {
    const value = (selector, property) => declarationValues(css, selector, property).at(-1)
    const focus = value(':focus-visible', 'outline').split(' ').at(-1)
    const border = value('#search-algorithm', 'border').split(' ').at(-1)
    for (const surface of ['.studio-input', '.studio-playback']) {
      const background = value(surface, 'background')
      assert.equal(background, 'var(--av-surface-2)')
      for (const scheme of ['light', 'dark']) {
        const bg = resolve(background, scheme)
        for (const [paint, ratio] of [[focus, 3], [border, 3], ['var(--av-text-muted)', 4.5]]) {
          assert.ok(contrastRatio(resolve(paint, scheme), bg) >= ratio, `${surface} ${scheme}: ${paint}`)
        }
      }
    }
    for (const selector of ['.primary-button', '.control-button', '.size-control select', '.search-toolbar input', '#search-algorithm', '.speed-option span', '.learning-panel-picker select']) {
      assert.ok(Number.parseFloat(value(selector, 'min-height')) >= 44, selector)
    }
    assert.equal(value('.step-slider input[type="range"]', 'height'), '44px')
  })

  test('Studio dùng đúng gradient R4 cho Light, Dark và System trong mọi canvas', () => {
    // Lab dùng surface phẳng. System lấy color-scheme từ trình duyệt, Light và Dark có ưu tiên rõ ràng.
    assert.equal(tokens.get('--studio-canvas'), 'var(--av-surface-1)')
    assert.equal(color('--av-surface-1', 'light'), '#ffffff')
    assert.equal(color('--av-surface-1'), '#1e293b')
    assert.equal(color('--av-primary'), '#a78bfa')
    assert.equal(declarationValues(css, ':root[data-theme="light"]', 'color-scheme').at(-1), 'light')
    assert.equal(declarationValues(css, ':root[data-theme="dark"]', 'color-scheme').at(-1), 'dark')
    assert.ok(declarationValues(css, ':root', 'color-scheme').includes('light dark'))
    assert.ok(contrastRatio(color('--av-text'), color('--av-surface-1')) >= 4.5)
    for (const canvas of ['.array-bars', '.search-array', '.bst-tree-frame', '.hash-table-frame', '.graph-frame',
      '.studio-workspace > .visualizer-stage:is(.array-panel, .stack-panel, .queue-panel, .linked-list-panel)']) {
      assert.ok(rules.some(({ selectors, declarations }) => selectors.includes(canvas)
        && declarations.some(({ property, value }) => property === 'background-color' && value === 'var(--studio-canvas)')), canvas)
    }
  })

  test('Lab semantic palette: từng trạng thái có vai trò màu và cue hình học trên Light/Dark', () => {
    const value = (selector, property) => declarationValues(css, selector, property).at(-1)
    assert.equal(value('.search-cell.is-checked', 'border-style'), 'dashed')
    assert.equal(value('.search-cell.is-eliminated', 'color'), 'var(--av-text)')
    assert.equal(value('.hash-entry.is-path .hash-entry-box', 'stroke-dasharray'), '3 2')
    assert.equal(value('.graph-vertex.is-visited .graph-vertex-ring', 'stroke-dasharray'), '6 3')
    assert.equal(value('.graph-vertex-ring', 'stroke'), 'var(--av-success)')
    assert.equal(value('.array-bar.is-swapped', 'background').split(' ').at(-1), '#e9a8ef')

    for (const scheme of ['light', 'dark']) {
      const surface = color('--av-surface-1', scheme)
      const accent = color('--av-accent-text', scheme)
      assert.notEqual(accent, color('--av-primary-text', scheme), 'đường đã thăm dùng Blue riêng')
      assert.notEqual(accent, color('--av-success', scheme), 'đường đã thăm khác hoàn tất')
      for (const token of ['--av-accent-text', '--av-warning', '--av-success', '--av-danger']) {
        assert.ok(contrastRatio(color(token, scheme), surface) >= 3, `${scheme} ${token}`)
      }
      assert.ok(contrastRatio(accent, color('--av-surface-3', scheme)) >= 4.5)
    }
  })
}

// Typography.
{
  const css = readStyle()
  const sheet = parseStylesheet(css)
  const { tokens } = rootTokens(css)

  const tablet = '@media (min-width: 768px) and (max-width: 1279px)'
  const mobile = '@media (max-width: 767px)'

  function value(selector, property, scope = null) {
    return sheet.rules
      .filter(({ selectors, media }) => selectors.includes(selector) && media === scope)
      .flatMap(({ declarations }) => declarations.filter((item) => item.property === property))
      .at(-1)?.value
  }

  function resolved(input) {
    const token = input?.match(/^var\((--[\w-]+)\)$/)?.[1]
    return token ? tokens.get(token) : input
  }

  function size(selector, target, scope = null) {
    assert.equal(resolved(value(selector, 'font-size', scope)), target, `${selector} phải có cỡ chữ ${target}`)
  }

  test('thang cỡ chữ UI4-TY và token sidebar có đúng giá trị', () => {
    const scale = {
      display: 40, hero: 34, page: 28, h2: 24, h3: 18, card: 16,
      body: 16, 'body-sm': 14, caption: 13, label: 12, code: 14,
    }
    for (const [key, pixels] of Object.entries(scale)) {
      assert.equal(tokens.get(`--av-fs-${key}`), `${pixels}px`, `Token --av-fs-${key}`)
    }
    for (const [key, pixels] of [['xs', 12], ['sm', 13], ['md', 14]]) {
      assert.equal(tokens.get(`--fs-${key}`), `${pixels}px`)
    }
  })

  test('giữ bốn font face tự host, fallback và mười nơi dùng mono', () => {
    assert.equal(tokens.get('--font-ui'), "'Plus Jakarta Sans', system-ui, sans-serif")
    assert.equal(tokens.get('--font-mono'), "'JetBrains Mono', ui-monospace, monospace")
    assert.equal(countVarUses(css, '--font-mono'), 10)
    assert.deepEqual(sheet.imports, [])
    assert.equal(sheet.fontFaces.length, 4)
    for (const [family, slug, weight] of [
      ['Plus Jakarta Sans', 'plus-jakarta-sans', '200 800'],
      ['JetBrains Mono', 'jetbrains-mono', '400 800'],
    ]) {
      for (const [subset, range] of [['latin', 'U+0000-00FF'], ['vietnamese', 'U+1EA0-1EF9']]) {
        const src = `url('/fonts/${slug}-${subset}-variable.woff2') format('woff2')`
        const faces = sheet.fontFaces.map((face) => Object.fromEntries(face.map(({ property, value }) => [property, value])))
        const face = faces.find((item) => item.src === src)
        assert.ok(face, `Thiếu font tự host ${slug}/${subset}`)
        assert.equal(face['font-family'], `'${family}'`)
        assert.equal(face['font-style'], 'normal')
        assert.equal(face['font-display'], 'swap')
        assert.equal(face['font-weight'], weight)
        assert.ok(face['unicode-range'].split(/,\s*/).includes(range))
      }
    }
    assert.doesNotMatch(stripComments(css), /url\(\s*['"]?(?:https?:)?\/\//i)
  })

  test('body 16px có line-height 1.65 và các đoạn compact giữ ngoại lệ', () => {
    for (const selector of ['.page-description', '.learning-heading p', '.learning-block p']) {
      size(selector, '16px')
      assert.equal(value(selector, 'line-height'), '1.65', `${selector} line-height`)
    }
    size(':where(.adaptive-visualizer) .visualizer-placeholder p', '14px')
    assert.equal(value(':where(.adaptive-visualizer) .visualizer-placeholder p', 'line-height'), '1.8')
    size('.array-operation-card p', '14px')
    size('.dashboard-description', '15px')
    assert.equal(value('.dashboard-description', 'line-height'), '1.65')
  })

  test('control chính dùng cỡ 14px, vẫn có vùng chạm và focus', () => {
    for (const selector of ['.primary-button', '.control-button', '.back-button']) {
      size(selector, '14px')
      assert.equal(value(selector, 'line-height'), '1.5', `${selector} line-height`)
      assert.equal(value(selector, 'min-height'), '44px', `${selector} vùng chạm`)
    }
    assert.deepEqual(declarationValues(css, ':focus-visible', 'outline'), ['2px solid var(--av-focus)'])
    assert.equal(value('.library-chip[aria-pressed="true"]', 'font-weight'), '700')
    assert.equal(value('.speed-option input:checked + span', 'font-weight'), '700')
    assert.ok(Number(value('.nav-item', 'font-weight')) < Number(value('.nav-item.active', 'font-weight')))
    assert.ok(Number(value('.nav-item.active', 'font-weight')) >= 600)
  })

  test('mã giả mono 14px có line-height 1.65 và vẫn cuộn ngang', () => {
    const selector = '.learning-block pre code'
    size(selector, '14px')
    assert.equal(value(selector, 'line-height'), '1.65')
    assert.equal(value(selector, 'font-family'), 'var(--font-mono)')
    assert.equal(value(selector, 'white-space'), 'pre')
    assert.equal(value('.learning-block pre', 'overflow-x'), 'auto')
  })

  test('heading, nhãn và metadata dùng đúng cấp typography', () => {
    for (const [selector, pixels] of [
      ['.learning-block h4', 16], ['.learning-heading h3', 18],
      ['.array-operation-card label', 14], ['.stack-operations .array-operation-card label', 14],
      ['.array-status', 14], ['.array-cell-index', 13], ['.complexity-card p', 14],
      ['.complexity-card > span', 12], ['.complexity-heading span', 12], ['.stat-card span', 12],
      ['.page-footer', 12], ['.eyebrow', 12],
    ]) size(selector, `${pixels}px`)
    assert.equal(value('.learning-heading h3', 'font-weight'), '600')
    assert.equal(value('.learning-heading h3', 'line-height'), '1.35')
    assert.equal(value('.learning-block h4', 'font-weight'), '600')
    assert.equal(value('.learning-block h4', 'line-height'), '1.4')
  })

  test('hero, tiêu đề trang và section theo đúng các ngưỡng shell', () => {
    size('.dashboard-hero h2', 'clamp(30px, 4.4vw, 55px)')
    size('.dashboard-hero h2', 'clamp(30px, 8vw, 44px)', mobile)
    assert.equal(value('.dashboard-hero h2', 'font-weight'), '800')
    assert.equal(value('.dashboard-hero h2', 'line-height'), '1.13')
    assert.equal(value('.dashboard-hero h2', 'letter-spacing'), '-.055em')
    size('.page-heading h2', '28px')
    size('.page-heading h2', '24px', tablet)
    size('.page-heading h2', '24px', mobile)
    for (const selector of ['.section-heading :is(h2, h3)', '.visualizer-heading h2', '.visualizer-header h2']) {
      size(selector, '24px')
      size(selector, '20px', mobile)
    }
  })

  test('giữ cỡ giá trị kỹ thuật và geometry của các visualizer', () => {
    for (const [selector, pixels] of [
      ['.array-cell-value', 22], ['.stack-cell-value', 20], ['.queue-cell-value', 20],
      ['.linked-list-node-value', 22], ['.bar-value', 12], ['.bst-node-label', 13],
      ['.hash-entry-label', 13], ['.graph-vertex-label', 14], ['.hash-row-index', 12], ['.graph-matrix', 13],
      ['.algorithm-symbol', 20], ['.structure-card-icon', 20], ['.stat-card strong', 21],
    ]) size(selector, `${pixels}px`)
    assert.equal(value('.array-cell-value', 'font-weight'), '700')
    assert.deepEqual(declarationValues(css, '.bar-value', 'font-size'), ['12px'])
    assert.equal(value('.array-matrix-row', 'grid-template-columns'), 'repeat(3, minmax(0, 1fr))')
    assert.equal(value('.stack-cell-value', 'overflow-wrap'), 'anywhere')
    assert.equal(value('.linked-list-node', 'flex'), '0 0 124px')
    assert.equal(value('.queue-cell', 'flex'), '0 0 88px')
  })

  test('chỉ marker cố định và nhãn kỹ thuật của Graph được dưới 12px', () => {
    const allowed = [
      ['.search-cell-marker', '10px'],
      ['.bst-node-height', '10px'], ['.graph-entry-marker', '10px'],
      ['.graph-bfs-queue-tag', '11px'], ['.graph-dfs-stack-time', '11px'], ['.graph-dfs-stack-tag', '11px'],
    ]
    const actual = sheet.rules.flatMap(({selectors, declarations}) => declarations
      .filter(({property, value: declaration}) => property === 'font-size' && /^(?:[1-9]|1[01])px$/.test(resolved(declaration)))
      .flatMap(({value: declaration}) => selectors.map((selector) => [selector, resolved(declaration)])))
    assert.deepEqual(actual.sort(), allowed.sort())
  })

  async function withStyledTemplate(check) {
    const window = new Window({ settings: { disableCSSFileLoading: true } })
    try {
      const { document } = window
      document.body.innerHTML = template
      const style = document.createElement('style')
      style.textContent = css
      document.head.append(style)
      check((selector) => {
        const element = document.querySelector(selector)
        assert.ok(element, `Thiếu phần tử ${selector} trong template`)
        return window.getComputedStyle(element)
      }, window)
    } finally {
      await window.happyDOM.close()
    }
  }

  test('B04: đoạn Learning Panel thắng cascade placeholder trong template thật', async () => {
    await withStyledTemplate((computed, window) => {
      const { document } = window
      initLearningPanels(document)
      for (const id of ['sorting', 'search', 'bst', 'hash-table', 'graph']) {
        const picker = document.querySelector(`#${id}-section [data-learning-select]`)
        const pane = document.querySelector(`#${id}-section [data-learning-pane="knowledge"]`)
        assert.ok(picker && pane?.hidden, `Pane kiến thức ${id} ban đầu ẩn`)
        picker.value = 'knowledge'
        picker.dispatchEvent(new window.Event('change', { bubbles: true }))
        assert.equal(pane.hidden, false, `Pane kiến thức ${id} được chọn`)
        for (const paragraph of ['.learning-heading p', '.learning-block p']) {
          const selector = `#${id}-learning ${paragraph}`
          const { fontSize, lineHeight, maxWidth } = computed(selector)
          assert.deepEqual([fontSize, lineHeight, maxWidth], ['16px', '1.65', 'none'], selector)
        }
      }
      const { fontSize, lineHeight } = computed('#visualizer-description')
      assert.deepEqual([fontSize, lineHeight], ['14px', '1.8'], 'Đoạn mô tả trong placeholder')
    })
  })

  test('B05: ô tìm kiếm, nhãn bước và trạng thái Queue đều có typography 14px/1.5', async () => {
    await withStyledTemplate((computed) => {
      const selectors = [
        '#search-target', '#sorting-section .step-label', '#queue-status', 'label[for="search-step-slider"]',
      ]
      const actual = selectors.map((selector) => {
        const { fontSize, lineHeight, fontWeight } = computed(selector)
        return { selector, fontSize, lineHeight, fontWeight }
      })
      assert.deepEqual(actual, [
        { selector: '#search-target', fontSize: '14px', lineHeight: '1.5', fontWeight: 'normal' },
        { selector: '#sorting-section .step-label', fontSize: '14px', lineHeight: '1.5', fontWeight: '600' },
        { selector: '#queue-status', fontSize: '14px', lineHeight: '1.5', fontWeight: 'normal' },
        { selector: 'label[for="search-step-slider"]', fontSize: '14px', lineHeight: '1.5', fontWeight: 'normal' },
      ])
    })
    assert.equal(value('.search-toolbar input', 'min-height'), '44px')
    assert.equal(value('.step-label', 'min-width'), '84px')
    assert.equal(value('.queue-status', 'min-height'), '24px')
  })
}
