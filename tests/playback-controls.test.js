import test from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'
import * as stepToolsModule from '../src/step-tools.js'
import { BASE_DELAY } from '../src/step-tools.js'
import { readStyle, declarationValues, parseStylesheet, countVarUses, rootTokens } from './helpers/css-tokens.js'
import { contrastRatio } from './helpers/contrast.js'
import { withFullApp } from './helpers/app-dom.js'
import { VISUALIZER_MODULES } from './helpers/visualizer-modules.js'
import { readFile } from 'node:fs/promises'
import { initLibraryFilter } from '../src/library-filter.js'
import { createFakeScheduler } from './helpers/fake-scheduler.js'
import { initNavigation } from '../src/navigation.js'

// Step tools.
{
  // Khối markup tối thiểu giống public/templates/app.html (cùng data-attribute).
  const MARKUP = `
<div data-step-tools>
  <label for="t-step">Bước</label>
  <input type="range" id="t-step" min="0" max="0" value="0" disabled data-step-slider>
  <output data-step-label>Bước 0/0</output>
  <div role="radiogroup" aria-label="Tốc độ">
    <label><input type="radio" name="t-speed" value="0.5">0,5×</label>
    <label><input type="radio" name="t-speed" value="1" checked>1×</label>
    <label><input type="radio" name="t-speed" value="2">2×</label>
    <label><input type="radio" name="t-speed" value="4">4×</label>
  </div>
</div>`

  function setup() {
    const window = new Window()
    const { document } = window

    document.body.innerHTML = MARKUP

    const seeks = []
    const root = document.querySelector('[data-step-tools]')
    const tools = stepToolsModule.createStepTools(root, { seek: (index) => seeks.push(index) })
    const slider = root.querySelector('[data-step-slider]')
    const label = root.querySelector('[data-step-label]')
    const radio = (value) => root.querySelector(`input[type="radio"][value="${value}"]`)
    const fire = (element, type) => element.dispatchEvent(new window.Event(type, { bubbles: true }))

    return { window, tools, seeks, slider, label, radio, fire, close: () => window.happyDOM.close() }
  }

  const snapshot = (stepIndex, stepCount) => ({ stepIndex, stepCount })

  test('chưa có bước: nhãn "Bước 0/0", thanh trượt bị khóa', () => {
    const ui = setup()

    ui.tools.sync(snapshot(0, 0))

    assert.equal(ui.label.textContent, 'Bước 0/0')
    assert.equal(ui.slider.disabled, true)
    assert.equal(ui.slider.max, '0')
    ui.close()
  })

  test('có bước: max = số bước - 1, value = chỉ số, nhãn và aria-valuetext là "Bước x/y" với x = chỉ số + 1', () => {
    const ui = setup()

    ui.tools.sync(snapshot(2, 7))

    assert.equal(ui.slider.disabled, false)
    assert.equal(ui.slider.min, '0')
    assert.equal(ui.slider.max, '6')
    assert.equal(ui.slider.value, '2')
    assert.equal(ui.label.textContent, 'Bước 3/7')
    assert.equal(ui.slider.getAttribute('aria-valuetext'), 'Bước 3/7')
    ui.close()
  })

  test('đồng bộ lại khi đổi bước và khi bước bị bỏ (về 0 bước thì khóa lại)', () => {
    const ui = setup()

    ui.tools.sync(snapshot(5, 7))
    ui.tools.sync(snapshot(1, 7))
    assert.equal(ui.slider.value, '1')
    assert.equal(ui.label.textContent, 'Bước 2/7')

    ui.tools.sync(snapshot(0, 0))
    assert.equal(ui.slider.disabled, true)
    assert.equal(ui.label.textContent, 'Bước 0/0')
    ui.close()
  })

  test('kéo thanh trượt (sự kiện input) chỉ đổi nhãn, KHÔNG gọi seek (không làm vùng aria-live đọc dồn dập)', () => {
    const ui = setup()

    ui.tools.sync(snapshot(0, 10))

    for (let value = 1; value <= 9; value++) {
      ui.slider.value = String(value)
      ui.fire(ui.slider, 'input')
    }

    assert.deepEqual(ui.seeks, [], 'không lần seek nào khi chỉ có input')
    assert.equal(ui.label.textContent, 'Bước 10/10', 'nhãn theo vị trí kéo')
    assert.equal(ui.slider.getAttribute('aria-valuetext'), 'Bước 10/10')
    ui.close()
  })

  test('thả thanh trượt (sự kiện change) gọi seek đúng một lần với chỉ số đã chọn', () => {
    const ui = setup()

    ui.tools.sync(snapshot(0, 10))
    ui.slider.value = '6'
    ui.fire(ui.slider, 'input')
    ui.fire(ui.slider, 'change')

    assert.deepEqual(ui.seeks, [6])
    ui.close()
  })

  test('getDelay theo nút tốc độ đang chọn: 0,5× chậm gấp đôi, 4× nhanh gấp bốn', () => {
    const ui = setup()
    const base = stepToolsModule.BASE_DELAY

    assert.equal(ui.tools.getDelay(), base, 'mặc định 1×')

    ui.radio('0.5').checked = true
    assert.equal(ui.tools.getDelay(), base * 2)

    ui.radio('2').checked = true
    assert.equal(ui.tools.getDelay(), base / 2)

    ui.radio('4').checked = true
    assert.equal(ui.tools.getDelay(), base / 4)
    ui.close()
  })

  test('không nút tốc độ nào được chọn: dùng mức 1×', () => {
    const ui = setup()

    ui.radio('1').checked = false

    assert.equal(ui.tools.getDelay(), stepToolsModule.BASE_DELAY)
    ui.close()
  })

  test('nhóm tốc độ có role radiogroup, tên "Tốc độ" và 4 lựa chọn 0,5 / 1 / 2 / 4', () => {
    const ui = setup()
    const group = ui.window.document.querySelector('[role="radiogroup"]')

    assert.equal(group.getAttribute('aria-label'), 'Tốc độ')
    assert.deepEqual(
      [...group.querySelectorAll('input[type="radio"]')].map((input) => input.value),
      ['0.5', '1', '2', '4'],
    )
    ui.close()
  })
}

// Step tools css.
{
  const css = readStyle()
  const sheet = parseStylesheet(css)
  const tokens = rootTokens(css).tokens
  const resolve = (value) => {
    const name = /^var\((--[\w-]+)\)$/.exec(value)?.[1]
    return name ? resolve(tokens.get(name)) : value
  }

  const value = (selector, property) => declarationValues(css, selector, property).at(-1)

  test('thanh trượt bước cao 44 px (vùng chạm WCAG/Spec mục 13), nền trong suốt để tự vẽ rãnh', () => {
    assert.equal(value('.step-slider input[type="range"]', 'height'), '44px')
    assert.equal(value('.step-slider input[type="range"]', 'background'), 'transparent')
  })

  test('nút tốc độ cao tối thiểu 44 px, viền --border-control', () => {
    assert.equal(value('.speed-option span', 'min-height'), '44px')
    assert.equal(value('.speed-option span', 'border'), '1px solid var(--border-control)')
  })

  test('rãnh thanh trượt dùng --border-control ở cả WebKit và Firefox (cặp tương phản đồ họa >= 3:1)', () => {
    assert.equal(value('.step-slider input[type="range"]::-webkit-slider-runnable-track', 'background'), 'var(--border-control)')
    assert.equal(value('.step-slider input[type="range"]::-moz-range-track', 'background'), 'var(--border-control)')

    // Giá trị thật của token trên nền khung (surface-1) phải đạt 3:1 (WCAG 1.4.11).
    const background = resolve(value('.visualizer-placeholder', 'background'))
    for (const pseudo of ['::-webkit-slider-runnable-track', '::-moz-range-track']) {
      const track = resolve(value(`.step-slider input[type="range"]${pseudo}`, 'background'))
      assert.ok(contrastRatio(track, background) >= 3, `${pseudo} trên nền Visualizer phải đạt 3:1`)
    }
  })

  test('núm kéo dùng màu chữ nhấn --av-primary-text, viền màu nền, ở cả WebKit và Firefox', () => {
    for (const selector of ['::-webkit-slider-thumb', '::-moz-range-thumb']) {
      assert.equal(value(`.step-slider input[type="range"]${selector}`, 'background'), 'var(--av-primary-text)')
      assert.equal(value(`.step-slider input[type="range"]${selector}`, 'border'), '2px solid var(--av-bg)')
    }
  })

  test('nút tốc độ được chọn khác biệt không chỉ bằng màu: có dấu ✓, chữ đậm, viền và nền riêng', () => {
    assert.equal(value('.speed-option input:checked + span', 'font-weight'), '700')
    assert.equal(value('.speed-option input:checked + span', 'border-color'), 'var(--av-primary-line)')
    assert.equal(value('.speed-option input:checked + span', 'background'), 'var(--av-nav-active-bg)')
    assert.match(value('.speed-option input:checked + span::before', 'content'), /✓/)
  })

  test('vòng focus chung (2px --av-focus, offset 2px) cho thanh trượt và nút tốc độ', () => {
    for (const selector of ['.step-slider input[type="range"]:focus-visible', '.speed-option input:focus-visible + span']) {
      assert.equal(value(selector, 'outline'), '2px solid var(--av-focus)', selector)
      assert.equal(value(selector, 'outline-offset'), '2px', selector)
    }
  })

  test('radio thật nằm phủ lên nút (không display:none) nên nhận Tab và mũi tên', () => {
    assert.equal(value('.speed-option input', 'position'), 'absolute')
    assert.equal(value('.speed-option input', 'opacity'), '0')
    assert.equal(declarationValues(css, '.speed-option input', 'display').length, 0)
  })

  test('CSS tốc độ cũ đã gỡ: .speed-control, .search-speed-control, #search-speed-value, --accent-color', () => {
    for (const old of ['.speed-control', '.search-speed-control', '#search-speed-value', '--accent-color']) {
      assert.ok(!css.includes(old), `còn ${old} trong style.css`)
    }
  })

  test('mobile (<= 700px): thanh trượt và nhóm tốc độ chiếm cả hàng, mỗi nút chia đều', () => {
    const mobile = sheet.rules.filter((rule) => rule.media !== null && /max-width:\s*700px/.test(rule.media))
    const flexBasis = (selector) => mobile
      .filter((rule) => rule.selectors.includes(selector))
      .flatMap((rule) => rule.declarations)
      .find((declaration) => declaration.property === 'flex-basis')?.value

    assert.equal(flexBasis('.step-slider'), '100%')
    assert.equal(flexBasis('.speed-group'), '100%')
    assert.equal(mobile.some((rule) => rule.selectors.includes('.speed-option') && rule.declarations.some((d) => d.property === 'flex' && d.value === '1')), true)
  })

  test('không dùng màu hex mới: toàn bộ khối bước dùng var(--av-*) hoặc --border-control', () => {
    const start = css.indexOf('/* Thanh bước dùng chung (R6a)')
    const end = css.indexOf('/* Bảng phân tích thuật toán */')
    const block = css.slice(start, end)

    assert.ok(start >= 0 && end > start)
    assert.ok(!/#[0-9a-f]{3,8}\b/i.test(block), 'khối bước không được có hex cứng')
    assert.ok(countVarUses(block, '--border-control') >= 3)
  })
}

// Step tools wiring.
{
  // Thanh bước dùng chung phải được nối vào cả 5 module: thanh trượt theo bước, nhãn "Bước x/y", tốc độ qua radiogroup.

  for (const module of VISUALIZER_MODULES) {
    test(`${module.name}: thanh trượt bước, nhãn "Bước x/y" và aria-valuetext theo bước hiện tại`, async () => {
      await withFullApp(({ document }) => {
        module.start(document)

        const section = document.querySelector(module.section)
        const slider = section.querySelector('[data-step-slider]')
        const label = section.querySelector('[data-step-label]')
        const nextButton = document.querySelector(module.next)
        let clicks = 0

        while (!nextButton.disabled) {
          nextButton.click()
          clicks++

          const total = Number(slider.max) + 1

          assert.equal(slider.value, String(clicks), `giá trị thanh trượt sau ${clicks} lần bấm`)
          assert.equal(label.textContent, `Bước ${clicks + 1}/${total}`)
          assert.equal(slider.getAttribute('aria-valuetext'), `Bước ${clicks + 1}/${total}`)
        }

        assert.ok(clicks >= 2, 'cần đủ bước')
        assert.equal(slider.disabled, false)
        assert.equal(slider.min, '0')
        assert.equal(slider.max, String(clicks), 'max = số bước - 1 = chỉ số bước cuối')
        assert.equal(slider.value, String(clicks))
      })
    })

    test(`${module.name}: nút tốc độ điều khiển độ trễ giữa các bước (1× mặc định, 2× nhanh gấp đôi)`, async () => {
      await withFullApp(({ document, scheduler }) => {
        module.start(document)

        const section = document.querySelector(module.section)
        const radio = (value) => section.querySelector(`input[name="${module.speedName}"][value="${value}"]`)

        assert.ok(radio('1').checked, '1× được chọn mặc định')

        // Tìm kiếm chỉ sinh bước ở lần bấm đầu tiên.
        document.querySelector(module.next).click()
        document.querySelector(module.run).click()
        assert.equal(scheduler.scheduledDelays.at(-1), BASE_DELAY)
        document.querySelector(module.pause).click()

        radio('2').checked = true
        document.querySelector(module.run).click()
        assert.equal(scheduler.scheduledDelays.at(-1), BASE_DELAY / 2)
        document.querySelector(module.pause).click()
      })
    })

    test(`${module.name}: khi chạy tự động, thanh trượt và nhãn đi theo từng tick`, async () => {
      await withFullApp(({ document, scheduler }) => {
        module.start(document)

        const section = document.querySelector(module.section)
        const slider = section.querySelector('[data-step-slider]')
        const label = section.querySelector('[data-step-label]')

        document.querySelector(module.run).click()

        // Mỗi tick tiến đúng một bước: thanh trượt luôn bằng nhãn trừ 1 và tăng dần.
        let previous = Number(slider.value)

        for (let tick = 0; tick < 2; tick++) {
          scheduler.advance(BASE_DELAY)

          const current = Number(slider.value)

          assert.equal(current, previous + 1, `tick ${tick + 1}: thanh trượt tiến một bước`)
          assert.equal(label.textContent, `Bước ${current + 1}/${Number(slider.max) + 1}`)
          previous = current
        }

        document.querySelector(module.pause).click()
      })
    })

    test(`${module.name}: ngay sau khi mở: Sắp xếp đã có mảng nên thanh trượt mở, màn hình khác chưa có bước nên bị khóa ("Bước 0/0")`, async () => {
      await withFullApp(({ document }) => {
        const section = document.querySelector(module.section)
        const slider = section.querySelector('[data-step-slider]')
        const label = section.querySelector('[data-step-label]')

        if (module.name === 'Sắp xếp') {
          assert.equal(slider.disabled, false)
          assert.match(label.textContent, /^Bước 1\/\d+$/)
        } else {
          assert.equal(slider.disabled, true)
          assert.equal(label.textContent, 'Bước 0/0')
        }
      })
    })
  }

  test('mỗi thanh trượt có nhãn <label for> khớp id; tên nhóm radio khác nhau giữa 5 màn hình (BFS và DFS dùng chung màn Đồ thị)', async () => {
    await withFullApp(({ document }) => {
      const roots = [...document.querySelectorAll('[data-step-tools]')]

      assert.equal(roots.length, 5, 'đúng 5 khối thanh bước')

      const names = new Set()

      for (const root of roots) {
        const slider = root.querySelector('[data-step-slider]')

        assert.ok(slider.id !== '', 'thanh trượt phải có id')
        assert.ok(root.querySelector(`label[for="${slider.id}"]`) !== null, `thiếu <label for="${slider.id}">`)
        assert.equal(root.querySelectorAll('input[type="radio"]').length, 4)
        names.add(root.querySelector('input[type="radio"]').name)
      }

      assert.equal(names.size, 5, 'tên radio trùng nhau thì chọn tốc độ ở màn này đổi màn khác')
    })
  })

  // Các đường làm mất bước (controller.load([])) phải đưa thanh trượt về trạng thái khóa.
  const CLEARS = [
    {
      name: 'Tìm kiếm: Đặt lại',
      module: 'Tìm kiếm',
      clear: (document) => document.querySelector('#search-reset').click(),
    },
    {
      name: 'BST: đổi thao tác',
      module: 'BST',
      clear: (document, window) => {
        document.querySelector('#bst-operation').dispatchEvent(new window.Event('change', { bubbles: true }))
      },
    },
    {
      name: 'Bảng băm: đổi thao tác',
      module: 'Bảng băm',
      clear: (document, window) => {
        document.querySelector('#hash-table-operation').dispatchEvent(new window.Event('change', { bubbles: true }))
      },
    },
  ]

  for (const clearCase of CLEARS) {
    test(`${clearCase.name}: bỏ hết bước thì thanh trượt bị khóa và nhãn về "Bước 0/0"`, async () => {
      await withFullApp(({ document, window }) => {
        const module = VISUALIZER_MODULES.find((candidate) => candidate.name === clearCase.module)

        module.start(document)
        document.querySelector(module.next).click()

        const section = document.querySelector(module.section)
        const slider = section.querySelector('[data-step-slider]')

        assert.equal(slider.disabled, false, 'trước khi xóa phải đang có bước')

        clearCase.clear(document, window)

        assert.equal(slider.disabled, true)
        assert.equal(section.querySelector('[data-step-label]').textContent, 'Bước 0/0')
      })
    })
  }

  for (const module of VISUALIZER_MODULES) {
    test(`Lab PlaybackBar ${module.name}: một điểm focus, phát/tạm dừng và tiếp tục giữ nguyên bước`, async () => {
      await withFullApp(({ document, scheduler }) => {
        module.start(document)
        const $ = (selector) => document.querySelector(selector)
        const section = $(module.section)
        const toggles = section.querySelectorAll('.studio-playback button[data-playback-toggle]')
        assert.equal(toggles.length, 1)
        const [toggle] = toggles
        assert.equal($(module.run).hidden, true)
        assert.equal($(module.pause).hidden, true)
        const slider = section.querySelector('[data-step-slider]')
        toggle.focus()
        const initial = slider.value
        toggle.click()
        assert.equal(toggle.textContent, 'Tạm dừng')
        assert.equal(scheduler.pendingCount, 1)
        assert.equal(document.activeElement === toggle, true)
        scheduler.advance(BASE_DELAY)
        assert.notEqual(slider.value, initial)
        toggle.click()
        assert.equal(toggle.textContent, 'Tiếp tục')
        assert.equal(scheduler.pendingCount, 0)
        const paused = slider.value
        scheduler.advance(BASE_DELAY * 2)
        assert.equal(slider.value, paused)
        toggle.click()
        assert.equal(scheduler.pendingCount, 1)
        assert.equal(slider.value, paused)
        toggle.click()
      })
    })
  }
}

// Live announcements.
{
  const template = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')

  test('R7c Library: nhập dồn chỉ giữ một timer, quay lại không lộ announcement cũ', () => {
    const window = new Window()
    const { document } = window
    const scheduler = createFakeScheduler()
    try {
      document.body.innerHTML = template
      initNavigation(document)
      initLibraryFilter(document, { scheduler })
      const $ = (selector) => document.querySelector(selector)
      const go = (page) => $(`.nav-item[data-page="${page}"]`).click()
      const type = (value) => {
        $('.library-search-input').value = value
        $('.library-search-input').dispatchEvent(new window.Event('input'))
      }
      go('structures')
      for (const value of ['d', 'do', 'do t', 'do thi']) {
        type(value)
        assert.equal(scheduler.pendingCount, 1, 'nhập dồn chỉ giữ timer cuối')
        scheduler.advance(30)
      }
      scheduler.advance(275)
      assert.equal(scheduler.pendingCount, 0)
      assert.equal($('.library-announcement').textContent, 'Hiển thị 1 mục')
      type('khong ton tai')
      go('dashboard')
      assert.equal(scheduler.pendingCount, 0, 'điều hướng thật hủy debounce')
      assert.equal($('.library-announcement').textContent, '', 'rời Library xóa announcement cũ')
      scheduler.advance(500)
      go('structures')
      assert.equal($('.library-filters').hidden, false)
      assert.equal($('.library-count').textContent, 'Hiển thị 0 mục')
      const onReturn = $('.library-announcement').textContent
      assert.equal(scheduler.pendingCount, 1)
      scheduler.advance(275)
      assert.equal($('.library-announcement').textContent, 'Hiển thị 0 mục')
      assert.equal(scheduler.pendingCount, 0)
      assert.equal(onReturn, '', 'quay lại chờ debounce mới, không giữ announcement cũ')
    } finally { window.happyDOM.close() }
  })

  test('Library: lọc tức thời, debounce riêng live, bỏ trùng và hủy khi rời màn', () => {
    const window = new Window()
    const { document } = window
    const scheduler = createFakeScheduler()
    try {
      document.body.innerHTML = template
      const $ = (selector) => document.querySelector(selector)
      $('.library-tabs').hidden = false
      initLibraryFilter(document, { scheduler })
      const navigate = (page) => document.dispatchEvent(new window.CustomEvent('algovision:viewchange', { detail: { page } }))
      const type = (value) => {
        $('.library-search-input').value = value
        $('.library-search-input').dispatchEvent(new window.Event('input'))
      }
      navigate('structures')
      $('.library-search-input').focus()
      type('do')
      scheduler.advance(200)
      type('do thi')
      assert.equal($('.library-count').textContent, 'Hiển thị 1 mục', 'số lượng đổi ngay')
      scheduler.advance(274)
      assert.equal($('.library-announcement').textContent, '', 'chưa đủ debounce')
      scheduler.advance(1)
      assert.equal($('.library-announcement').textContent, 'Hiển thị 1 mục')
      const observer = new window.MutationObserver(() => {})
      observer.observe($('.library-announcement'), { childList: true, subtree: true, characterData: true })
      type('Đồ thị')
      scheduler.advance(275)
      assert.equal(observer.takeRecords().length, 0, 'không ghi lại thông điệp trùng')
      observer.disconnect()
      type('khong ton tai')
      navigate('dashboard')
      assert.equal(scheduler.pendingCount, 0, 'rời màn hủy thông báo chờ')
      scheduler.advance(500)
      assert.equal($('.library-announcement').textContent, '', 'không giữ hoặc phát kết quả cũ muộn')
      assert.ok(document.activeElement === $('.library-search-input'), 'không đổi focus bằng mã')
    } finally { window.happyDOM.close() }
  })

  test('Queue: chỉ status là live region, vùng vẽ vẫn có tên và focus bàn phím', () => {
    const window = new Window()
    try {
      window.document.body.innerHTML = template
      const visualizer = window.document.querySelector('#queue-visualizer')
      assert.ok(!visualizer.hasAttribute('aria-live'), 'vùng vẽ không đọc lại cả Queue')
      assert.equal(visualizer.getAttribute('role'), 'group')
      assert.equal(visualizer.getAttribute('tabindex'), '0')
      assert.equal(window.document.querySelector('#queue-status').getAttribute('role'), 'status')
    } finally { window.happyDOM.close() }
  })
}
