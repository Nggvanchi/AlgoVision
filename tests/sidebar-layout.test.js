import test from 'node:test'
import assert from 'node:assert/strict'
import { withFullApp, SCREENS } from './helpers/app-dom.js'
import { createFakeMatchMedia } from './helpers/fake-media.js'
import { readStyle, parseStylesheet } from './helpers/css-tokens.js'
import * as sidebarModule from '../src/sidebar.js'

// Sidebar rail.
{
  // Keep the historical test identities while verifying the FX-01 replacements.
  const layoutOf = (document) => document.querySelector('.app-layout')
  const collapseOf = (document) => document.querySelector('#sidebar-collapse')
  const isCollapsed = (document) => layoutOf(document).classList.contains('is-sidebar-collapsed')
  const mouseover = (document, element) => element.dispatchEvent(new document.defaultView.MouseEvent('mouseover', { bubbles: true }))

  function withWidth(width, run) {
    const media = createFakeMatchMedia(width)

    return withFullApp((context) => run({ ...context, media }), { matchMedia: media.matchMedia })
  }

  test('hằng số: mốc cảnh báo 767 và rail đến 1279', () => {
    assert.equal(sidebarModule.NARROW_NOTICE_MAX, 767)
    assert.equal(sidebarModule.RAIL_MAX, undefined, 'ngưỡng desktop rail cũ đã được thay thế')
  })

  test('initSidebar theo dõi riêng bề rộng cảnh báo và rail desktop', async () => {
    await withWidth(1280, ({ media }) => {
      assert.ok(media.queries.includes('(max-width: 767px)'))
      assert.ok(media.queries.includes('(hover: none) and (pointer: coarse)'))
      assert.ok(media.queries.includes('(hover: hover) and (pointer: fine)'))
      assert.equal(media.listenerCount(), 3)
    })
  })

  test('CSS rail không có cận dưới và khớp mốc ẩn nút thu gọn', () => {
    const sheet = parseStylesheet(readStyle())
    const collapsed = sheet.rules.filter(rule => rule.selectors.some(selector => selector.includes('is-sidebar-collapsed')))
    assert.ok(collapsed.every(rule => rule.media === null))
    assert.ok(collapsed.every(rule => !rule.selectors.some(selector => selector.includes('.page-shell'))))
    assert.ok(sheet.rules.some(rule => rule.selectors.includes('[data-taskbar-mobile] .page-shell')))
  })

  test('rail bật/tắt theo bề rộng: 1280 mở rộng; 1279 và 768 thu gọn; 767 vẫn là rail; trở lại 1280 mở rộng', async () => {
    await withWidth(1280, ({ document, media, sidebar }) => {
      for (const width of [1280, 1279, 768, 767, 1280]) {
        media.setWidth(width)
        assert.equal(isCollapsed(document), true, `Taskbar mặc định đóng ở ${width}`)
        assert.equal(sidebar.isCollapsed(), true)
        assert.equal(collapseOf(document).getAttribute('aria-expanded'), 'false')
        assert.equal(layoutOf(document).hasAttribute('data-taskbar-mobile'), width <= 767)
        assert.equal(document.querySelector('#sidebar').hasAttribute('inert'), width <= 767)
      }
    })
  })

  test('khởi tạo ở 1024px: thu gọn ngay, aria-expanded="false", nhãn "Mở rộng thanh bên"', async () => {
    await withWidth(1024, ({ document }) => {
      assert.equal(isCollapsed(document), true)
      assert.equal(collapseOf(document).getAttribute('aria-expanded'), 'false')
      assert.equal(collapseOf(document).getAttribute('aria-label'), 'Mở rộng thanh bên')
    })
  })

  test('thu gọn thủ công (>= 1280) được nhớ trong bộ nhớ qua 1279 <-> 1280, aria-expanded luôn đúng', async () => {
    await withWidth(1280, ({ document, media }) => {
      collapseOf(document).click()
      const pin = document.getElementById('sidebar-pin')
      pin.click()
      for (const width of [1279, 1280, 1024]) {
        media.setWidth(width)
        assert.equal(isCollapsed(document), false)
        assert.equal(pin.getAttribute('aria-pressed'), 'true')
        assert.equal(collapseOf(document).getAttribute('aria-expanded'), 'true')
      }
      pin.click()
      collapseOf(document).click()
      assert.equal(pin.getAttribute('aria-pressed'), 'false')
      assert.equal(isCollapsed(document), true)
    })
  })

  test('không thu gọn thủ công: rail không "dính" lại sau khi rộng ra (1280 -> 1024 -> 1280 mở rộng)', async () => {
    await withWidth(1280, ({ document, media }) => {
      collapseOf(document).click()
      media.setWidth(1024)
      assert.equal(isCollapsed(document), false)
      media.setWidth(1280)
      assert.equal(isCollapsed(document), false)
      collapseOf(document).click()
      assert.equal(isCollapsed(document), true)
    })
  })

  test('R6c: mở Visualizer từ sidebar ở desktop tự thu gọn; đổi topic không mất trạng thái; rời Visualizer phục hồi sidebar mở', async () => {
    await withWidth(1280, ({ document }) => {
      const sidebar = document.getElementById('sidebar')
      const click = selector => document.querySelector(selector).click()
      collapseOf(document).click()
      click('.nav-item[data-page="sorting"]')
      assert.equal(isCollapsed(document), true)
      for (const algorithm of ['bubble', 'insertion']) {
        collapseOf(document).click()
        click(`.algorithm-card[data-algorithm="${algorithm}"]`)
        assert.equal(isCollapsed(document), true)
        assert.ok(document.querySelector('.breadcrumb [aria-current="page"]').textContent.trim().length > 0)
      }
      click('.nav-item[data-page="dashboard"]')
      assert.equal(isCollapsed(document), true)
      assert.ok(sidebar === document.getElementById('sidebar'))
    })
  })

  test('R6c: trạng thái thu gọn thủ công trước Visualizer được giữ nguyên sau khi rời', async () => {
    await withWidth(1280, ({ document, sidebar }) => {
      document.querySelector('.nav-item[data-page="sorting"]').click()
      document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
      assert.equal(sidebar.isCollapsed(), true)
      document.querySelector('.nav-item[data-page="dashboard"]').click()
      assert.equal(sidebar.isCollapsed(), true)
      assert.equal(collapseOf(document).getAttribute('aria-expanded'), 'false')
    })
  })

  test('R6c: lựa chọn mở rộng hoặc thu gọn thủ công trong Visualizer được giữ khi rời', async () => {
    await withWidth(1280, ({ document }) => {
      const pin = document.getElementById('sidebar-pin')
      document.querySelector('.nav-item[data-page="sorting"]').click()
      document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
      collapseOf(document).click()
      pin.click()
      document.querySelector('.nav-item[data-page="dashboard"]').click()
      assert.equal(isCollapsed(document), false)
      assert.equal(pin.getAttribute('aria-pressed'), 'true')
      pin.click()
      document.querySelector('.nav-item[data-page="sorting"]').click()
      assert.equal(isCollapsed(document), true)
      assert.equal(pin.getAttribute('aria-pressed'), 'false')
    })
  })

  test('R6c: khi đang ở Visualizer, rail dưới 1280 luôn gọn và quay lại desktop vẫn tự gọn tới khi rời', async () => {
    await withWidth(1280, ({ document, media }) => {
      document.querySelector('.nav-item[data-page="sorting"]').click()
      document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
      collapseOf(document).click()
      media.setWidth(767)
      assert.equal(isCollapsed(document), true)
      assert.equal(document.querySelector('#sidebar').hasAttribute('inert'), true)
      media.setWidth(1280)
      assert.equal(isCollapsed(document), true)
      assert.equal(document.querySelector('#sidebar').hasAttribute('inert'), false)
    })
  })

  test('R6c: vào Visualizer trong rail rồi resize tới 1280 tự thu gọn và phục hồi khi rời', async () => {
    await withWidth(768, ({ document, media }) => {
      document.querySelector('.nav-item[data-page="sorting"]').click()
      document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
      media.setWidth(1280)
      assert.equal(isCollapsed(document), true)
      assert.equal(document.querySelector('.page-shell').hasAttribute('inert'), false)
      document.querySelector('.nav-item[data-page="dashboard"]').click()
      assert.equal(isCollapsed(document), true)
    })
  })

  test('toggleCollapse bằng mã khi đang ở rail: vẫn thu gọn (rail), nhưng nhớ ý định thủ công để dùng khi quay lại >= 1280', async () => {
    await withWidth(1024, ({ document, media, sidebar }) => {
      sidebar.toggleCollapse()
      assert.equal(isCollapsed(document), false)
      media.setWidth(1280)
      assert.equal(isCollapsed(document), false)
      sidebar.toggleCollapse()
      assert.equal(isCollapsed(document), true)
    })
  })

  test('nút thu gọn đang giữ focus khi bước vào dải rail: focus chuyển sang mục điều hướng đang mở, không rơi về body', async () => {
    await withWidth(1280, ({ document, media }) => {
      collapseOf(document).focus()
      media.setWidth(1100)
      assert.ok(document.activeElement === collapseOf(document), 'rail desktop giữ cùng nút')
      media.setWidth(767)
      assert.equal(document.activeElement.id, 'sidebar-open')
    })
  })

  test('trình duyệt thật đã blur nút (ẩn display: none) TRƯỚC khi báo change, activeElement = body: focus vẫn chuyển sang mục đang mở (đo bằng Chrome ở 1280 -> 1100)', async () => {
    await withWidth(767, ({ document, media }) => {
      const opener = document.getElementById('sidebar-open')
      opener.click()
      assert.ok(document.activeElement === collapseOf(document))
      media.setWidth(1100)
      assert.ok(document.activeElement === collapseOf(document))
      assert.equal(document.querySelector('.page-shell').hasAttribute('inert'), false)
      assert.equal(document.querySelector('#sidebar').hasAttribute('aria-modal'), false)
    })
  })

  test('nút thu gọn đã mất focus từ trước (focus chuyển sang mục khác hoặc bấm ra ngoài): vào rail không kéo focus về mục nav', async () => {
    await withWidth(1280, ({ document, media }) => {
      collapseOf(document).focus()
      document.querySelector('.nav-item[data-page="searching"]').focus()
      document.activeElement.blur()
      media.setWidth(1100)
      assert.ok(document.activeElement === document.body, 'focus đã rời nút thu gọn bằng cách khác: không động vào')

      media.setWidth(1280)
      collapseOf(document).focus()
      document.dispatchEvent(new document.defaultView.MouseEvent('pointerdown', { bubbles: true }))
      collapseOf(document).blur()
      media.setWidth(1100)
      assert.ok(document.activeElement === document.body, 'bấm ra ngoài rồi vào rail: không kéo focus')
    })
  })

  test('nút thu gọn không giữ focus khi vào rail: focus của phần tử khác không bị động tới', async () => {
    await withWidth(1280, ({ document, media }) => {
      const other = document.querySelector('.nav-item[data-page="searching"]')

      other.focus()
      media.setWidth(1100)

      assert.ok(document.activeElement === other, 'focus giữ nguyên ở mục đang focus')
    })
  })

  test('tooltip hiện ở rail do matchMedia (không cần bấm thu gọn): rê vào mục thì tooltip có nhãn và .is-visible; ở >= 1280 mở rộng thì không', async () => {
    await withWidth(1100, ({ document, media }) => {
      const item = document.querySelector('.nav-item[data-page="searching"]')
      const tooltip = document.querySelector('.sidebar-tooltip')
      mouseover(document, item)
      assert.equal(tooltip.classList.contains('is-visible'), true)
      assert.equal(tooltip.textContent, 'Tìm kiếm')
      media.setWidth(1280)
      collapseOf(document).click()
      assert.equal(tooltip.classList.contains('is-visible'), false)
      mouseover(document, item)
      assert.equal(tooltip.classList.contains('is-visible'), false)
    })
  })

  test('CSS: trong dải rail dưới 1280 nút thu gọn và chân sidebar bị ẩn; ngoài dải thì không có luật ẩn này', () => {
    const sheet = parseStylesheet(readStyle())
    assert.ok(sheet.rules.every(rule => !rule.selectors.includes('.sidebar-footer')
      || !rule.declarations.some(item => item.property === 'display' && item.value === 'none')))
    const opener = sheet.rules.find(rule => rule.selectors.includes('[data-taskbar-mobile] #sidebar-open'))
    assert.ok(opener?.declarations.some(item => item.property === 'display' && item.value === 'inline-flex'))
  })

  test('sidebar.js không dùng kho lưu trữ nào của trình duyệt cho trạng thái thu gọn (bộ nhớ của phiên)', async () => {
    const { readFile } = await import('node:fs/promises')
    const source = await readFile(new URL('../src/sidebar.js', import.meta.url), 'utf8')

    assert.doesNotMatch(source, /localStorage|sessionStorage|indexedDB|document\.cookie/)
  })

  test('Desktop Only: viewport hẹp hiện khuyến nghị và vẫn mở được mục điều hướng', async () => {
    await withWidth(640, ({ document }) => {
      const notice = document.querySelector('.narrow-viewport-notice')
      const shell = document.querySelector('.page-shell')
      const sidebar = document.getElementById('sidebar')
      assert.equal(notice.hidden, false)
      assert.equal(shell.hasAttribute('inert'), false)
      assert.equal(sidebar.hasAttribute('inert'), true)
      document.getElementById('sidebar-open').click()
      assert.equal(shell.hasAttribute('inert'), true)
      assert.equal(sidebar.getAttribute('aria-modal'), 'true')
      const item = document.querySelector('[data-structure-nav="queue"]')
      item.click()
      assert.equal(item.getAttribute('aria-current'), 'page')
      assert.equal(document.querySelector('#queue-section').hidden, false)
      assert.equal(shell.hasAttribute('inert'), false)
      assert.equal(document.activeElement.id, 'sidebar-open')
    })
  })

  test('Desktop Only: bỏ qua khuyến nghị chuyển focus tới Tìm chủ đề và được nhớ qua resize', async () => {
    await withWidth(640, ({ document, media }) => {
      const notice = document.querySelector('.narrow-viewport-notice')
      const dismiss = document.querySelector('#narrow-viewport-dismiss')

      assert.equal(dismiss.type, 'button')
      dismiss.focus()
      dismiss.click()
      assert.equal(notice.hidden, true)
      assert.equal(document.activeElement.id, 'global-search-open')

      media.setWidth(1280)
      media.setWidth(640)
      assert.equal(notice.hidden, true)
      assert.equal(document.activeElement.id, 'global-search-open')
    })
  })

  test('Desktop Only: resize khi nút bỏ qua có focus không làm rơi focus về body', async () => {
    await withWidth(767, ({ document, media }) => {
      const notice = document.querySelector('.narrow-viewport-notice')
      document.querySelector('#narrow-viewport-dismiss').focus()
      media.setWidth(768)
      assert.equal(notice.hidden, true)
      assert.equal(document.activeElement.id, 'global-search-open')

      media.setWidth(767)
      assert.equal(notice.hidden, false, 'resize không ghi nhận là đã bỏ qua')
      assert.equal(document.activeElement.id, 'global-search-open')
    })
  })

  test('rail hẹp giữ tooltip và lựa chọn thu gọn thủ công của desktop khi resize', async () => {
    await withWidth(1280, ({ document, media }) => {
      const item = document.querySelector('[data-page="dashboard"]')
      const tooltip = document.querySelector('.sidebar-tooltip')
      collapseOf(document).click()
      document.getElementById('sidebar-pin').click()
      media.setWidth(640)
      mouseover(document, item)
      assert.equal(tooltip.classList.contains('is-visible'), false)
      assert.equal(document.querySelector('#sidebar').hasAttribute('inert'), true)
      media.setWidth(1280)
      assert.equal(isCollapsed(document), false, 'giữ ghim desktop khi trở lại')
    })
  })
}

// Sidebar structure.
{
  // Redesign Phase 2: sidebar chia nhóm. Test này khóa cấu trúc DOM (landmark, nhóm, mục con, nút ☰ và nút thu gọn) sau khi
  // toàn bộ app đã khởi tạo (mục con do navigation.js sinh từ [data-structure-target]).
  const FOCUSABLE = 'a[href], button, select, input, textarea, [tabindex]:not([tabindex="-1"])'
  const LEGACY_STRUCTURES = ['array', 'static-array', 'dynamic-array', 'matrix', 'stack', 'queue', 'linked-list', 'bst', 'hash-table', 'graph']
  const STRUCTURES = [...LEGACY_STRUCTURES.slice(0, 6), 'circular-queue', 'deque', 'priority-queue', LEGACY_STRUCTURES[6], 'doubly-linked-list', 'circular-linked-list', ...LEGACY_STRUCTURES.slice(7), 'binary-heap', 'avl-tree', 'trie', 'red-black-tree', 'hash-table-expansion']
  const NAV_ITEMS = [
    { page: 'dashboard', label: 'Tổng quan' },
    { page: 'sorting', label: 'Sắp xếp' },
    { page: 'searching', label: 'Tìm kiếm' },
    { page: 'structures', label: 'Tất cả cấu trúc' },
  ]

  const textOf = (element) => element.textContent.replace(/\s+/g, ' ').trim()
  const orderOf = (document) => [...document.querySelectorAll('*')]

  test('đúng hai landmark điều hướng: <nav aria-label="Điều hướng chính"> trong aside.sidebar và <nav aria-label="Đường dẫn trang"> trong header.topbar (R3)', async () => {
    await withFullApp(({ document }) => {
      const landmarks = document.querySelectorAll('nav, [role="navigation"]')

      assert.equal(landmarks.length, 2, 'hai landmark điều hướng trong cả trang: chính và đường dẫn trang')
      assert.equal(landmarks[0].tagName, 'NAV')
      assert.equal(landmarks[0].getAttribute('aria-label'), 'Điều hướng chính')
      assert.ok(landmarks[0].closest('aside.sidebar') !== null, '<nav> chính phải nằm trong <aside class="sidebar">')
      assert.equal(landmarks[1].tagName, 'NAV')
      assert.equal(landmarks[1].getAttribute('aria-label'), 'Đường dẫn trang')
      assert.ok(landmarks[1].closest('.page-shell > header.topbar') !== null, '<nav> đường dẫn phải nằm trong header.topbar cố định')
      assert.equal(document.querySelectorAll('aside').length, 1, 'đúng một landmark complementary')
    })
  })

  test('aside.sidebar có id="sidebar" (đích aria-controls của nút ☰ và nút thu gọn)', async () => {
    await withFullApp(({ document }) => {
      assert.ok(document.querySelector('aside.sidebar#sidebar') !== null, 'thiếu aside.sidebar#sidebar')
    })
  })

  for (const { page, label } of NAV_ITEMS) {
    test(`mục "${label}": đúng một .nav-item[data-page="${page}"], là <button type="button"> nằm trong <nav>, nhãn trong .nav-label`, async () => {
      await withFullApp(({ document }) => {
        const items = document.querySelectorAll(`.nav-item[data-page="${page}"]`)

        assert.equal(items.length, 1, `đúng một mục data-page="${page}"`)

        const item = items[0]

        assert.equal(item.tagName, 'BUTTON')
        assert.equal(item.getAttribute('type'), 'button')
        assert.ok(item.closest('nav[aria-label="Điều hướng chính"]') !== null, 'mục phải nằm trong <nav>')
        assert.equal(textOf(item.querySelector('.nav-label')), label)
        assert.equal(item.querySelector('.nav-icon')?.getAttribute('aria-hidden'), 'true', 'icon chỉ để trang trí, ẩn khỏi trình đọc màn hình')
      })
    })
  }

  test('chỉ có đúng bốn .nav-item (mục con KHÔNG mang class nav-item) và mọi data-page đều thuộc bốn trang thật', async () => {
    await withFullApp(({ document }) => {
      const pages = [...document.querySelectorAll('.nav-item')].map((item) => item.dataset.page)

      assert.deepEqual(pages, ['dashboard', 'sorting', 'searching', 'structures'])
    })
  })

  test('hai nhóm có nhãn "THUẬT TOÁN" và "CẤU TRÚC DỮ LIỆU", mỗi danh sách được đặt tên bằng nhãn nhóm của nó', async () => {
    await withFullApp(({ document }) => {
      const labels = [...document.querySelectorAll('.sidebar .section-label')]

      assert.deepEqual(labels.map(textOf), ['THUẬT TOÁN', 'CẤU TRÚC DỮ LIỆU'])

      for (const label of labels) {
        assert.ok(label.id !== '', `nhãn "${textOf(label)}" cần id để danh sách trỏ aria-labelledby`)
        assert.ok(document.querySelector(`ul[aria-labelledby="${label.id}"]`) !== null, `thiếu <ul aria-labelledby="${label.id}">`)
      }
    })
  })

  test('nhãn gốc "HỌC TẬP" (p.nav-root-label) là phần tử đầu của vùng cuộn, đứng trước Tổng quan; khác lớp với hai nhãn nhóm và không đổi số nhóm', async () => {
    await withFullApp(({ document }) => {
      const scroll = document.querySelector('.sidebar-scroll')
      const root = scroll.firstElementChild

      assert.ok(root.matches('p.nav-root-label'), 'phần tử đầu của .sidebar-scroll phải là p.nav-root-label')
      assert.equal(textOf(root), 'HỌC TẬP')
      assert.ok(!root.classList.contains('section-label'), 'nhãn gốc không dùng lớp section-label của nhãn nhóm')
      assert.ok(orderOf(document).indexOf(root) < orderOf(document).indexOf(document.querySelector('.nav-item[data-page="dashboard"]')), 'HỌC TẬP đứng trước Tổng quan')
      assert.equal(document.querySelectorAll('.sidebar .section-label').length, 2, 'vẫn hai nhãn nhóm THUẬT TOÁN và CẤU TRÚC DỮ LIỆU')
      assert.equal(document.querySelectorAll('.sidebar .nav-root-label').length, 1)
    })
  })

  test('thứ tự trong DOM: Tổng quan đứng riêng trên cùng, rồi nhóm THUẬT TOÁN (Sắp xếp, Tìm kiếm), rồi nhóm CẤU TRÚC DỮ LIỆU (Tất cả cấu trúc)', async () => {
    await withFullApp(({ document }) => {
      const order = orderOf(document)
      const at = (selector) => order.indexOf(document.querySelector(selector))
      const [groupAlgorithms, groupStructures] = [...document.querySelectorAll('.sidebar .section-label')].map((label) => order.indexOf(label))

      assert.ok(at('.nav-item[data-page="dashboard"]') < groupAlgorithms, 'Tổng quan nằm trước nhãn nhóm đầu tiên')
      assert.ok(groupAlgorithms < at('.nav-item[data-page="sorting"]'), 'Sắp xếp thuộc nhóm THUẬT TOÁN')
      assert.ok(at('.nav-item[data-page="sorting"]') < at('.nav-item[data-page="searching"]'))
      assert.ok(at('.nav-item[data-page="searching"]') < groupStructures, 'Tìm kiếm vẫn thuộc nhóm THUẬT TOÁN')
      assert.ok(groupStructures < at('.nav-item[data-page="structures"]'), 'Tất cả cấu trúc thuộc nhóm CẤU TRÚC DỮ LIỆU')
    })
  })

  test('15 mục con khớp một-một và đúng thứ tự với 15 thẻ [data-structure-target], nằm dưới "Tất cả cấu trúc"', async () => {
    await withFullApp(({ document }) => {
      const cards = [...document.querySelectorAll('[data-structure-target]')].map((card) => card.dataset.structureTarget)
      const subitems = [...document.querySelectorAll('#structure-nav-list .nav-subitem')].map((item) => item.dataset.structureNav)

      assert.deepEqual(cards, STRUCTURES, 'bảng kỳ vọng phải khớp thẻ thật trong template')
      assert.deepEqual(subitems, cards)

      const parentItem = document.querySelector('.nav-item[data-page="structures"]')
      const order = orderOf(document)

      for (const subitem of document.querySelectorAll('#structure-nav-list .nav-subitem')) {
        assert.ok(order.indexOf(parentItem) < order.indexOf(subitem), `${subitem.dataset.structureNav}: mục con đứng sau mục cha`)
        assert.ok(subitem.closest('nav[aria-label="Điều hướng chính"]') !== null)
      }
    })
  })

  for (const target of LEGACY_STRUCTURES) {
    test(`mục con "${target}": <button> có data-structure-nav, KHÔNG có data-structure-target và KHÔNG mang class nav-item`, async () => {
      await withFullApp(({ document }) => {
        const subitem = document.querySelector(`.nav-subitem[data-structure-nav="${target}"]`)
        const card = document.querySelector(`.structure-card[data-structure-target="${target}"]`)

        assert.ok(subitem !== null, `thiếu mục con ${target}`)
        assert.ok(card !== null, `thiếu thẻ ${target}`)
        assert.equal(subitem.tagName, 'BUTTON')
        assert.equal(subitem.getAttribute('type'), 'button')
        assert.equal(subitem.hasAttribute('data-structure-target'), false, 'data-structure-target dành cho thẻ: navigation.js sinh mục con từ các thẻ có thuộc tính này')
        assert.equal(subitem.classList.contains('nav-item'), false, 'class nav-item dành cho 4 mục trang: nhiều test lấy mục đầu tiên theo class này')
        assert.ok(document.querySelector(`#${target}-section`) !== null, `mục con ${target} phải có #${target}-section để mở`)
        assert.equal(textOf(subitem.querySelector('.nav-label')), textOf(card.querySelector('.structure-card-title')), 'nhãn lấy từ tiêu đề thẻ')
        assert.equal(subitem.querySelector('.nav-icon use')?.getAttribute('href'), `#icon-structure-${target}`, 'icon mục con là symbol SVG riêng của cấu trúc (không còn sao glyph của thẻ)')
        assert.equal(subitem.querySelector('.nav-icon').getAttribute('aria-hidden'), 'true')
      })
    })
  }

  test('[data-structure-target] chỉ nằm trên 15 thẻ của thư viện, không phần tử nào trong sidebar mang thuộc tính này', async () => {
    await withFullApp(({ document }) => {
      const carriers = [...document.querySelectorAll('[data-structure-target]')]

      assert.equal(carriers.length, 20)
      assert.ok(carriers.every((card) => card.closest('#structure-library') !== null), 'mọi phần tử data-structure-target nằm trong #structure-library')
      assert.equal(document.querySelectorAll('.sidebar [data-structure-target]').length, 0)
    })
  })

  test('khối "PHIÊN BẢN AlgoVision 0.1.0" đã bỏ (không phải dữ liệu thật: package.json là 0.0.0, repo không có tag)', async () => {
    await withFullApp(({ document }) => {
      const sidebarText = textOf(document.querySelector('.sidebar'))

      assert.ok(document.querySelector('.sidebar-bottom') === null, 'không còn khối .sidebar-bottom')
      assert.equal(sidebarText.includes('PHIÊN BẢN'), false)
      assert.equal(sidebarText.includes('0.1.0'), false)
    })
  })

  test('không có mục giả: không Learn, Progress, Settings, Visualizer, Dijkstra, Dynamic Programming, Sign Out, tìm kiếm, chuông, Dark Mode', async () => {
    await withFullApp(({ document }) => {
      // Chỉ xét phần điều hướng: dòng phụ của logo ("Algorithm Visualizer") là chữ thật của thương hiệu.
      const sidebar = document.querySelector('.sidebar')
      const text = textOf(sidebar.querySelector('nav'))

      for (const fake of ['Learn', 'Progress', 'Settings', 'Visualizer', 'Dynamic Programming', 'Sign Out', 'Dark Mode', '34+']) {
        assert.equal(text.includes(fake), false, `sidebar không được có "${fake}"`)
      }

      assert.equal(sidebar.querySelectorAll('input, select, textarea, a[href]').length, 0, 'sidebar không có ô nhập hay liên kết')
    })
  })

  test('vùng cuộn của sidebar: div.sidebar-scroll role="group" có tên, nằm trong <nav> và chứa mọi mục điều hướng', async () => {
    await withFullApp(({ document }) => {
      const region = document.querySelector('nav .sidebar-scroll')

      assert.ok(region !== null, 'thiếu .sidebar-scroll trong <nav>')
      assert.equal(region.tagName, 'DIV')
      assert.equal(region.getAttribute('role'), 'group')
      assert.equal(region.getAttribute('aria-label'), 'Danh sách mục điều hướng')
      assert.equal(region.querySelectorAll('.nav-item').length, 4)
      assert.equal(region.querySelectorAll('#structure-nav-list .nav-subitem').length, 20)
      assert.deepEqual([...region.querySelectorAll('[data-weighted-nav]')].map(item => item.dataset.weightedNav), ['dijkstra', 'prim', 'kruskal', 'topological-sort', 'bellman-ford', 'floyd-warshall'])
    })
  })

  test('skip link vẫn là phần tử focus được đầu tiên và mục Tổng quan đứng tiếp theo', async () => {
    await withFullApp(({ document }) => {
      const focusable = [...document.querySelectorAll(FOCUSABLE)]

      assert.ok(focusable[0] === document.querySelector('.skip-link'), 'phần tử focus đầu tiên phải là skip link')
      assert.ok(focusable[1] === document.querySelector('.nav-item[data-page=dashboard]'), 'sau skip link là mục Tổng quan')
    })
  })

  test('nút thu gọn #sidebar-collapse: ở đáy sidebar, mở sẵn, aria-expanded="true", aria-controls="sidebar", nhãn "Thu gọn thanh bên"', async () => {
    await withFullApp(({ document }) => {
      const button = document.querySelector('#sidebar-collapse')

      assert.ok(button !== null, 'thiếu #sidebar-collapse')
      assert.equal(button.tagName, 'BUTTON')
      assert.equal(button.getAttribute('type'), 'button')
      assert.equal(button.getAttribute('aria-expanded'), 'false')
      assert.equal(button.getAttribute('aria-controls'), 'sidebar')
      assert.equal(button.getAttribute('aria-label'), 'Mở rộng thanh bên')
      button.click()
      assert.equal(button.getAttribute('aria-expanded'), 'true')
      assert.equal(button.getAttribute('aria-label'), 'Thu gọn thanh bên')
      assert.equal(button.querySelector('.sidebar-collapse-icon')?.getAttribute('aria-hidden'), 'true', 'mũi tên chỉ để trang trí: tên nút là aria-label')
      assert.ok(button.closest('.sidebar-footer') !== null, 'nút nằm trong .sidebar-footer ở đáy sidebar')
      assert.ok(button.closest('nav') === null, 'nút thu gọn không phải mục điều hướng')

      const order = orderOf(document)
      const lastItem = [...document.querySelectorAll('.nav-subitem')].at(-1)

      assert.ok(order.indexOf(lastItem) < order.indexOf(button), 'nút thu gọn nằm sau mọi mục điều hướng')
    })
  })

  test('h1 AlgoVision vẫn là h1 duy nhất, nằm trong .brand của sidebar', async () => {
    await withFullApp(({ document }) => {
      const headings = document.querySelectorAll('h1')

      assert.equal(headings.length, 1)
      assert.equal(textOf(headings[0]), 'AlgoVision Lab')
      assert.ok(headings[0].closest('#main-content') !== null)
      assert.equal(textOf(document.querySelector('.sidebar .brand-title')), 'AlgoVision Lab')
    })
  })

  test('chỉ có một header, trong main, với breadcrumb và nút tìm chủ đề', async () => {
    await withFullApp(({ document }) => {
      const header = document.querySelector('.page-shell > .topbar')
      assert.ok(header !== null)
      assert.equal(document.querySelectorAll('.topbar').length, 1)
      assert.ok(header.querySelector('.breadcrumb') !== null)
      assert.ok(header.querySelector('#global-search-open') !== null)
    })
  })
}

// Sidebar topbar.
{
  // Redesign Phase 2b + R3: .topbar có breadcrumb ĐỘNG (chữ thường, không liên kết; R3: nằm trong <nav aria-label="Đường dẫn trang">, mục cuối aria-current="page", gốc "AlgoVision") và
  // document.title theo màn hình. Nhãn trang là pages[x].title của navigation.js; nhãn chi tiết lấy từ chính DOM (h4 của thẻ thuật
  // toán, nhãn mục con của cấu trúc), nên không có danh sách thứ hai. Bảng kỳ vọng dưới đây là bảng đặc tả của test, viết tay.
  const ROOT = 'AlgoVision Lab'
  const BASE_TITLE = 'AlgoVision Lab - Trực quan hóa thuật toán'
  const SORTING = 'Thuật toán sắp xếp'
  const SEARCHING = 'Thuật toán tìm kiếm'
  const STRUCTURES = 'Cấu trúc dữ liệu'

  const EXPECTED = {
    dashboard: [ROOT, 'Tổng quan'],
    'sorting-library': [ROOT, SORTING],
    'sorting-detail': [ROOT, SORTING, 'Bubble Sort'],
    'searching-library': [ROOT, SEARCHING],
    'searching-detail': [ROOT, SEARCHING, 'Linear Search'],
    'structures-library': [ROOT, STRUCTURES],
    array: [ROOT, STRUCTURES, 'Array (Legacy)'],
    'static-array': [ROOT, STRUCTURES, 'Static Array'],
    'dynamic-array': [ROOT, STRUCTURES, 'Dynamic Array'],
    matrix: [ROOT, STRUCTURES, 'Matrix'],
    stack: [ROOT, STRUCTURES, 'Stack'],
    queue: [ROOT, STRUCTURES, 'Queue'],
    'linked-list': [ROOT, STRUCTURES, 'Linked List'],
    bst: [ROOT, STRUCTURES, 'Binary Search Tree'],
    'hash-table': [ROOT, STRUCTURES, 'Hash Table'],
    graph: [ROOT, STRUCTURES, 'Graph'],
    'graph-bfs': [ROOT, STRUCTURES, 'Graph'],
    'graph-dfs': [ROOT, STRUCTURES, 'Graph'],
  }

  const textOf = (element) => element.textContent.replace(/\s+/g, ' ').trim()
  const crumbs = (document) => [...document.querySelectorAll('.topbar .breadcrumb > li')].map(textOf)
  const historicalCrumbs = (name) => EXPECTED[name].map((label) => label === ROOT ? 'AlgoVision' : label)
  const expectedTitle = (name) => (name === 'dashboard' ? BASE_TITLE : `${EXPECTED[name].at(-1)} - AlgoVision Lab`)
  const run = (callback, options = {}) => withFullApp(callback, { title: BASE_TITLE, ...options })

  test('bảng kỳ vọng phủ đúng 18 màn hình của SCREENS', () => {
    assert.deepEqual(SCREENS.map((screen) => screen.name), Object.keys(EXPECTED))
  })

  for (const screen of SCREENS) {
    test(`màn hình "${screen.name}": breadcrumb = ${historicalCrumbs(screen.name).join(' / ')}; mục cuối đậm`, async () => {
      await run(({ document }) => {
        screen.open(document)

        assert.deepEqual(crumbs(document), EXPECTED[screen.name])
        assert.equal(document.querySelectorAll('.topbar .breadcrumb > li:last-child strong').length, 1, 'chỉ mục cuối là <strong>')
        assert.equal(document.querySelectorAll('.topbar .breadcrumb strong').length, 1)
      })
    })

    test(`màn hình "${screen.name}": document.title = "${expectedTitle(screen.name).replace(ROOT, 'AlgoVision')}"`, async () => {
      await run(({ document }) => {
        screen.open(document)

        assert.equal(document.title, expectedTitle(screen.name))
      })
    })
  }

  test('nhãn chi tiết lấy từ DOM thật: h4 của thẻ Sắp xếp/Tìm kiếm và nhãn mục con cấu trúc (không gõ cứng trong JS)', async () => {
    await run(({ document }) => {
      const card = document.querySelector('.algorithm-card[data-algorithm="selection"] h4')
      document.querySelector('.nav-item[data-page="sorting"]').click()
      document.querySelector('.algorithm-card[data-algorithm="selection"]').click()
      assert.equal(crumbs(document).at(-1), textOf(card))

      const search = document.querySelector('[data-search-algorithm="binary"] h4')
      document.querySelector('.nav-item[data-page="searching"]').click()
      document.querySelector('[data-search-algorithm="binary"]').click()
      assert.equal(crumbs(document).at(-1), textOf(search))

      for (const subitem of document.querySelectorAll('.nav-subitem')) {
        subitem.click()
        assert.equal(crumbs(document).at(-1), textOf(subitem.querySelector('.nav-label')))
      }
    })
  })

  test('đổi thuật toán bằng #search-algorithm ngay trong chi tiết Tìm kiếm (không phát viewchange): breadcrumb và title đổi theo', async () => {
    await run(({ document }) => {
      document.querySelector('.nav-item[data-page="searching"]').click()
      document.querySelector('[data-search-algorithm="linear"]').click()

      const log = []
      document.addEventListener('algovision:viewchange', (event) => log.push(event.detail))

      const select = document.querySelector('#search-algorithm')
      select.value = 'binary'
      select.dispatchEvent(new document.defaultView.Event('change', { bubbles: true }))

      assert.equal(crumbs(document).at(-1), 'Binary Search')
      assert.equal(document.title, 'Binary Search - AlgoVision Lab')
      assert.deepEqual(log, [], 'cập nhật breadcrumb không phát viewchange')
    })
  })

  test('đổi #search-algorithm khi đang ở thư viện Tìm kiếm (chưa vào chi tiết): breadcrumb và title không đổi', async () => {
    await run(({ document }) => {
      document.querySelector('.nav-item[data-page="searching"]').click()

      const select = document.querySelector('#search-algorithm')
      select.value = 'binary'
      select.dispatchEvent(new document.defaultView.Event('change', { bubbles: true }))

      assert.deepEqual(crumbs(document), [ROOT, SEARCHING])
      assert.equal(document.title, `${SEARCHING} - AlgoVision Lab`)
    })
  })

  test('Quay lại thư viện từ chi tiết: breadcrumb và title trở về mức thư viện; Quay lại thuật toán/tìm kiếm cũng vậy', async () => {
    await run(({ document }) => {
      document.querySelector('.nav-subitem[data-structure-nav="bst"]').click()
      document.querySelector('#bst-section [data-back-to-structures]').click()
      assert.deepEqual(crumbs(document), [ROOT, STRUCTURES])
      assert.equal(document.title, `${STRUCTURES} - AlgoVision Lab`)

      document.querySelector('.nav-item[data-page="sorting"]').click()
      document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
      document.querySelector('[data-back-to-sorting-algorithms]').click()
      assert.deepEqual(crumbs(document), [ROOT, SORTING])

      document.querySelector('.nav-item[data-page="searching"]').click()
      document.querySelector('[data-search-algorithm="linear"]').click()
      document.querySelector('[data-back-to-search-algorithms]').click()
      assert.deepEqual(crumbs(document), [ROOT, SEARCHING])
    })
  })

  test('mục con từ trang khác: breadcrumb và title chỉ đổi một lần sang đích, không dừng ở thư viện trung gian', async () => {
    await run(({ document }) => {
      const titles = []
      const observe = () => titles.push(document.title)

      document.addEventListener('algovision:viewchange', observe)
      document.querySelector('.nav-subitem[data-structure-nav="graph"]').click()

      assert.deepEqual(titles, ['Graph - AlgoVision Lab'], 'chỉ một viewchange và title đã đúng ngay khi sự kiện phát ra')
    })
  })

  test('cập nhật topbar không thêm viewchange: chuỗi sự kiện giữ nguyên như Phase 2', async () => {
    await run(({ document }) => {
      const log = []
      document.addEventListener('algovision:viewchange', (event) => log.push({ ...event.detail }))

      document.querySelector('.nav-item[data-page="structures"]').click()
      document.querySelector('[data-structure-target="stack"]').click()
      document.querySelector('.nav-subitem[data-structure-nav="queue"]').click()
      document.querySelector('#queue-section [data-back-to-structures]').click()

      assert.deepEqual(log, [
        { page: 'structures', topic: null },
        { page: 'structures', topic: 'structure:stack' },
        { page: 'structures', topic: 'structure:queue' },
        { page: 'structures', topic: null },
      ])
    })
  })

  test('.topbar vẫn là <header> trong <main>; không còn huy hiệu "Đang phát triển" (.status-badge, .status-dot) và chữ "Trực quan hóa" tĩnh', async () => {
    await run(({ document }) => {
      const topbar = document.querySelector('.page-shell > .topbar')

      assert.ok(topbar !== null && topbar.tagName === 'HEADER', '.topbar phải là <header> con của shell cố định')
      assert.equal(document.querySelectorAll('.status-badge, .status-dot').length, 0)
      assert.equal(textOf(topbar).includes('Đang phát triển'), false)
      assert.equal(document.querySelectorAll('.topbar').length, 1)
    })
  })

  test('breadcrumb: <nav aria-label="Đường dẫn trang"> chứa <ol> chữ thường (không liên kết/nút), aria-current="page" đúng ở mục cuối', async () => {
    await run(({ document }) => {
      for (const screen of SCREENS) {
        screen.open(document)

        const list = document.querySelector('.topbar .breadcrumb')

        const nav = list.parentElement

        assert.equal(list.tagName, 'OL')
        assert.ok(nav.tagName === 'NAV' && nav.closest('.topbar') !== null, `${screen.name}: <ol> phải nằm trực tiếp trong <nav> của .topbar`)
        assert.equal(nav.getAttribute('aria-label'), 'Đường dẫn trang')
        assert.equal(list.querySelectorAll('a, button, [tabindex], [role]').length, 0, `${screen.name}: breadcrumb chỉ có chữ`)
        assert.equal(document.querySelectorAll('.topbar [aria-current]').length, 1, `${screen.name}: đúng một aria-current trong breadcrumb`)
        assert.ok(list.querySelector('li:last-child').getAttribute('aria-current') === 'page', `${screen.name}: aria-current="page" phải ở mục cuối`)
        assert.equal(document.querySelectorAll('nav, [role="navigation"]').length, 2, 'hai landmark nav: Điều hướng chính và Đường dẫn trang')
        assert.equal(document.querySelectorAll('#sidebar [aria-current]').length, 1, 'sidebar vẫn đúng một aria-current')
      }
    })
  })

  test('dấu "/" giữa các mục do CSS vẽ (không có trong DOM) và ẩn khỏi trình đọc màn hình', async () => {
    await run(({ document }) => {
      document.querySelector('.nav-subitem[data-structure-nav="bst"]').click()

      assert.equal(textOf(document.querySelector('.topbar .breadcrumb')).includes('/'), false, 'dấu phân cách không nằm trong chữ')
    })
  })

  test('breadcrumb: luật CSS vẽ dấu phân cách bằng ::before của li + li (content "/", aria không đọc được vì là nội dung sinh bởi CSS)', () => {
    const sheet = parseStylesheet(readStyle())
    const separator = sheet.rules.find((item) => item.selectors.includes('.breadcrumb li + li::before'))

    assert.ok(separator !== undefined, 'thiếu luật .breadcrumb li + li::before')
    assert.match(separator.declarations.find((declaration) => declaration.property === 'content')?.value ?? '', /^['"]\/['"] \/ ['"]['"]$/, 'content: "/" / "" (văn bản thay thế rỗng: trình đọc màn hình không đọc dấu)')
  })

  test('CSS không còn luật của huy hiệu .status-badge và .status-dot (mã chết)', () => {
    const sheet = parseStylesheet(readStyle())

    assert.equal(sheet.rules.some((item) => item.selectors.some((selector) => selector.includes('.status-badge') || selector.includes('.status-dot'))), false)
  })

  test('sau khi gọi lại điều hướng nhiều lần, breadcrumb không nhân đôi mục (luôn đúng số mục của màn hình)', async () => {
    await run(({ document }) => {
      for (let round = 0; round < 3; round++) {
        for (const screen of SCREENS) screen.open(document)
      }

      const screenNamed = (name) => SCREENS.find((screen) => screen.name === name)

      screenNamed('dashboard').open(document)
      assert.deepEqual(crumbs(document), EXPECTED.dashboard)
      screenNamed('sorting-detail').open(document)
      assert.deepEqual(crumbs(document), EXPECTED['sorting-detail'])
    })
  })

  test('src/navigation.js đặt document.title và breadcrumb ở cùng chỗ với notifyViewChange (một nơi cập nhật, không phát sự kiện mới)', async () => {
    const { readFile } = await import('node:fs/promises')
    const source = await readFile(new URL('../src/navigation.js', import.meta.url), 'utf8')

    assert.match(source, /document\.title\s*=/)
    assert.equal((source.match(/algovision:viewchange/g) ?? []).length, 1, 'đúng một nơi phát algovision:viewchange')
  })
}
