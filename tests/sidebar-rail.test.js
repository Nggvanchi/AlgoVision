import test from 'node:test'
import assert from 'node:assert/strict'

import { withFullApp } from './helpers/app-dom.js'
import { createFakeMatchMedia } from './helpers/fake-media.js'
import { readStyle, parseStylesheet } from './helpers/css-tokens.js'
import * as sidebarModule from '../src/sidebar.js'

// Rail desktop giữ điều hướng khi viewport hẹp do resize hoặc zoom.
// Bề rộng được giả bằng matchMedia giả theo bề rộng (tests/helpers/fake-media.js).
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
  assert.equal(sidebarModule.RAIL_MAX, 1279)
})

test('initSidebar theo dõi riêng bề rộng cảnh báo và rail desktop', async () => {
  await withWidth(1280, ({ media }) => {
    assert.ok(media.queries.includes('(max-width: 767px)'), `queries: ${media.queries.join(' | ')}`)
    assert.ok(media.queries.includes('(max-width: 1279px)'), `queries: ${media.queries.join(' | ')}`)
  })
})

test('CSS rail không có cận dưới và khớp mốc ẩn nút thu gọn', () => {
  const sheet = parseStylesheet(readStyle())
  const collapsedMedia = new Set(sheet.rules.filter((rule) => rule.selectors.some((selector) => selector.includes('is-sidebar-collapsed'))).map((rule) => rule.media))
  assert.deepEqual([...collapsedMedia], [null])
  assert.ok(sheet.rules.some((rule) => rule.media === `@media (max-width: ${sidebarModule.RAIL_MAX}px)` && rule.selectors.includes('.sidebar-footer')))
})

test('rail bật/tắt theo bề rộng: 1280 mở rộng; 1279 và 768 thu gọn; 767 vẫn là rail; trở lại 1280 mở rộng', async () => {
  await withWidth(1280, ({ document, media, sidebar }) => {
    assert.equal(isCollapsed(document), false)
    assert.equal(collapseOf(document).getAttribute('aria-expanded'), 'true')

    media.setWidth(1279)
    assert.equal(isCollapsed(document), true, '1279 thu gọn')
    assert.equal(sidebar.isCollapsed(), true)

    media.setWidth(768)
    assert.equal(isCollapsed(document), true, '768 vẫn thu gọn')

    media.setWidth(767)
    assert.equal(isCollapsed(document), true, '767 vẫn là rail')

    media.setWidth(1280)
    assert.equal(isCollapsed(document), false)
    assert.equal(collapseOf(document).getAttribute('aria-expanded'), 'true')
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
    assert.equal(isCollapsed(document), true)

    media.setWidth(1279)
    assert.equal(isCollapsed(document), true, 'rail')
    assert.equal(collapseOf(document).getAttribute('aria-expanded'), 'false')

    media.setWidth(1280)
    assert.equal(isCollapsed(document), true, 'quay lại 1280 vẫn thu gọn vì người dùng đã thu gọn')
    assert.equal(collapseOf(document).getAttribute('aria-expanded'), 'false')
    assert.equal(collapseOf(document).getAttribute('aria-label'), 'Mở rộng thanh bên')

    collapseOf(document).click()
    assert.equal(isCollapsed(document), false)
    assert.equal(collapseOf(document).getAttribute('aria-expanded'), 'true')
  })
})

test('không thu gọn thủ công: rail không "dính" lại sau khi rộng ra (1280 -> 1024 -> 1280 mở rộng)', async () => {
  await withWidth(1280, ({ document, media }) => {
    media.setWidth(1024)
    assert.equal(isCollapsed(document), true)
    media.setWidth(1280)
    assert.equal(isCollapsed(document), false)
  })
})

test('R6c: mở Visualizer từ sidebar ở desktop tự thu gọn; đổi topic không mất trạng thái; rời Visualizer phục hồi sidebar mở', async () => {
  await withWidth(1280, ({ document, media, sidebar }) => {
    document.querySelector('.nav-item[data-page="sorting"]').click()
    document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()

    assert.equal(sidebar.isCollapsed(), true)
    assert.equal(sidebar.isAutoCollapsed(), true)

    document.querySelector('.algorithm-card[data-algorithm="insertion"]').click()
    assert.equal(sidebar.isCollapsed(), true, 'đổi topic Visualizer không được coi là rời màn hình')
    assert.equal(sidebar.isAutoCollapsed(), true)

    document.querySelector('.nav-item[data-page="dashboard"]').click()
    assert.equal(sidebar.isCollapsed(), false)
    assert.equal(sidebar.isAutoCollapsed(), false)
    assert.equal(collapseOf(document).getAttribute('aria-expanded'), 'true')
  })
})

test('R6c: trạng thái thu gọn thủ công trước Visualizer được giữ nguyên sau khi rời', async () => {
  await withWidth(1280, ({ document, sidebar }) => {
    collapseOf(document).click()
    document.querySelector('.nav-item[data-page="sorting"]').click()
    document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()

    assert.equal(sidebar.isCollapsed(), true)
    assert.equal(sidebar.isAutoCollapsed(), false)

    document.querySelector('.nav-item[data-page="dashboard"]').click()
    assert.equal(sidebar.isCollapsed(), true)
    assert.equal(collapseOf(document).getAttribute('aria-expanded'), 'false')
  })
})

test('R6c: lựa chọn mở rộng hoặc thu gọn thủ công trong Visualizer được giữ khi rời', async () => {
  await withWidth(1280, ({ document, sidebar }) => {
    document.querySelector('.nav-item[data-page="sorting"]').click()
    document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
    assert.equal(sidebar.isAutoCollapsed(), true)

    collapseOf(document).click()
    assert.equal(sidebar.isCollapsed(), false, 'người dùng chủ động mở rộng')
    document.querySelector('.nav-item[data-page="dashboard"]').click()
    assert.equal(sidebar.isCollapsed(), false)

    document.querySelector('.nav-item[data-page="sorting"]').click()
    document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
    collapseOf(document).click()
    collapseOf(document).click()
    assert.equal(sidebar.isCollapsed(), true, 'người dùng chủ động thu gọn')
    document.querySelector('.nav-item[data-page="dashboard"]').click()
    assert.equal(sidebar.isCollapsed(), true)
    assert.equal(sidebar.isAutoCollapsed(), false)
  })
})

test('R6c: khi đang ở Visualizer, rail dưới 1280 luôn gọn và quay lại desktop vẫn tự gọn tới khi rời', async () => {
  await withWidth(1280, ({ document, media, sidebar }) => {
    document.querySelector('.nav-item[data-page="sorting"]').click()
    document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()

    media.setWidth(1279)
    assert.equal(sidebar.isCollapsed(), true)
    media.setWidth(768)
    assert.equal(sidebar.isCollapsed(), true)
    media.setWidth(1280)
    assert.equal(sidebar.isCollapsed(), true)
    assert.equal(sidebar.isAutoCollapsed(), true)

    document.querySelector('.nav-item[data-page="dashboard"]').click()
    assert.equal(sidebar.isCollapsed(), false)
  })
})

test('R6c: vào Visualizer trong rail rồi resize tới 1280 tự thu gọn và phục hồi khi rời', async () => {
  await withWidth(768, ({ document, media, sidebar }) => {
    document.querySelector('.nav-item[data-page="sorting"]').click()
    document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
    assert.equal(sidebar.isCollapsed(), true)
    assert.equal(sidebar.isAutoCollapsed(), false, 'rail không phải chế độ tự thu gọn của Visualizer')

    media.setWidth(1280)
    assert.equal(sidebar.isCollapsed(), true)
    assert.equal(sidebar.isAutoCollapsed(), true)
    document.querySelector('.nav-item[data-page="dashboard"]').click()
    assert.equal(sidebar.isCollapsed(), false)
  })
})

test('toggleCollapse bằng mã khi đang ở rail: vẫn thu gọn (rail), nhưng nhớ ý định thủ công để dùng khi quay lại >= 1280', async () => {
  await withWidth(1024, ({ document, media, sidebar }) => {
    sidebar.toggleCollapse()
    assert.equal(isCollapsed(document), true)

    media.setWidth(1280)
    assert.equal(isCollapsed(document), true, 'ý định thủ công được nhớ')

    sidebar.toggleCollapse()
    assert.equal(isCollapsed(document), false)
  })
})

test('nút thu gọn đang giữ focus khi bước vào dải rail: focus chuyển sang mục điều hướng đang mở, không rơi về body', async () => {
  await withWidth(1280, ({ document, media }) => {
    document.querySelector('.nav-item[data-page="sorting"]').click()
    collapseOf(document).focus()
    assert.ok(document.activeElement === collapseOf(document), 'điều kiện đầu: nút thu gọn đang có focus')

    media.setWidth(1100)

    assert.ok(document.activeElement !== document.body, 'focus không được rơi về body')
    assert.ok(document.activeElement !== collapseOf(document), 'focus rời khỏi nút sắp bị ẩn')
    assert.ok(document.activeElement === document.querySelector('.nav-item[data-page="sorting"]'), 'focus sang mục đang mở (Sắp xếp)')
  })
})

test('trình duyệt thật đã blur nút (ẩn display: none) TRƯỚC khi báo change, activeElement = body: focus vẫn chuyển sang mục đang mở (đo bằng Chrome ở 1280 -> 1100)', async () => {
  await withWidth(1280, ({ document, media }) => {
    document.querySelector('.nav-item[data-page="sorting"]').click()
    collapseOf(document).focus()
    collapseOf(document).blur()
    assert.ok(document.activeElement === document.body, 'điều kiện đầu: trình duyệt đã đưa focus về body')

    media.setWidth(1100)

    assert.ok(document.activeElement === document.querySelector('.nav-item[data-page="sorting"]'), 'focus phải sang mục đang mở, không ở lại body')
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
    assert.equal(tooltip.classList.contains('is-visible'), false, 'đổi bề rộng ẩn tooltip')

    mouseover(document, item)
    assert.equal(tooltip.classList.contains('is-visible'), false, 'mở rộng thì không có tooltip')
  })
})

test('CSS: trong dải rail dưới 1280 nút thu gọn và chân sidebar bị ẩn; ngoài dải thì không có luật ẩn này', () => {
  const sheet = parseStylesheet(readStyle())
  const hiding = sheet.rules.filter((rule) => rule.media === '@media (max-width: 1279px)'
    && rule.selectors.some((selector) => selector === '.sidebar-footer'))

  assert.equal(hiding.length, 1, 'đúng một luật ẩn .sidebar-footer trong dải rail')
  assert.equal(hiding[0].declarations.find((declaration) => declaration.property === 'display')?.value, 'none')
})

test('sidebar.js không dùng kho lưu trữ nào của trình duyệt cho trạng thái thu gọn (bộ nhớ của phiên)', async () => {
  const { readFile } = await import('node:fs/promises')
  const source = await readFile(new URL('../src/sidebar.js', import.meta.url), 'utf8')

  assert.doesNotMatch(source, /localStorage|sessionStorage|indexedDB|document\.cookie/)
})

test('Desktop Only: viewport hẹp hiện khuyến nghị và vẫn mở được mục điều hướng', async () => {
  await withWidth(640, ({ document }) => {
    const notice = document.querySelector('.narrow-viewport-notice')
    const main = document.querySelector('#main-content')

    assert.equal(notice.hidden, false)
    assert.equal(main.hasAttribute('inert'), false)
    assert.equal(isCollapsed(document), true)
    assert.ok(document.querySelector('.drawer-shell, .mobile-bar, .sidebar-overlay') === null)

    const item = document.querySelector('[data-structure-nav="queue"]')
    item.click()
    assert.equal(item.getAttribute('aria-current'), 'page')
    assert.equal(document.querySelector('#queue-section').hidden, false)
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

    media.setWidth(640)
    mouseover(document, item)
    assert.equal(tooltip.classList.contains('is-visible'), true)
    assert.equal(tooltip.textContent, 'Tổng quan')

    media.setWidth(1280)
    assert.equal(isCollapsed(document), true, 'resize không làm mất lựa chọn thu gọn')
  })
})
