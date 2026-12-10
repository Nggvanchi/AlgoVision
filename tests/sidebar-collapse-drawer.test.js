import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

import { withFullApp } from './helpers/app-dom.js'

const collapseOf = (document) => document.querySelector('#sidebar-collapse')
const press = (document, key) => document.dispatchEvent(new document.defaultView.KeyboardEvent('keydown', { key, bubbles: true }))
const withSidebar = (run) => withFullApp(run)

// ---------------------------------------------------------------------------------------------------------------------
// Thu gọn
// ---------------------------------------------------------------------------------------------------------------------

test('nút thu gọn: bấm thì .app-layout có is-sidebar-collapsed, aria-expanded="false", nhãn "Mở rộng thanh bên"; bấm lại thì trở về', async () => {
  await withSidebar(({ document }) => {
    const layout = document.querySelector('.app-layout')
    const button = collapseOf(document)

    assert.equal(layout.classList.contains('is-sidebar-collapsed'), false)

    button.click()
    assert.equal(layout.classList.contains('is-sidebar-collapsed'), true)
    assert.equal(button.getAttribute('aria-expanded'), 'false')
    assert.equal(button.getAttribute('aria-label'), 'Mở rộng thanh bên')

    button.click()
    assert.equal(layout.classList.contains('is-sidebar-collapsed'), false)
    assert.equal(button.getAttribute('aria-expanded'), 'true')
    assert.equal(button.getAttribute('aria-label'), 'Thu gọn thanh bên')
  })
})

test('thu gọn không làm mất tên: mọi nhãn vẫn nằm trong DOM, không bị hidden, h1 và nhãn nhóm còn nguyên', async () => {
  await withSidebar(({ document }) => {
    const names = () => [...document.querySelectorAll('.nav-item .nav-label, .nav-subitem .nav-label')].map((label) => label.textContent.trim())
    const before = names()

    collapseOf(document).click()

    assert.equal(before.length, 14)
    assert.deepEqual(names(), before, 'chữ nhãn không đổi khi thu gọn')

    for (const element of document.querySelectorAll('.sidebar .nav-label, .sidebar .brand h1, .sidebar .section-label')) {
      assert.ok(element.closest('[hidden]') === null, `${element.className || element.tagName} bị hidden khi thu gọn`)
      assert.equal(element.hasAttribute('hidden'), false)
    }
  })
})

test('thu gọn giữ aria-current của mục đang mở và không làm trang inert hay đổi màn hình', async () => {
  await withSidebar(({ document }) => {
    document.querySelector('.nav-subitem[data-structure-nav="queue"]').click()
    collapseOf(document).click()

    assert.equal(document.querySelectorAll('#sidebar [aria-current]').length, 1)
    assert.equal(document.querySelector('.nav-subitem[data-structure-nav="queue"]').getAttribute('aria-current'), 'page')
    assert.equal(document.querySelector('main').hasAttribute('inert'), false)
    assert.equal(document.querySelector('#queue-section').hidden, false)
  })
})

test('thu gọn chỉ nằm trong bộ nhớ phiên: không ghi localStorage hay sessionStorage', async () => {
  await withSidebar(({ window, document }) => {
    collapseOf(document).click()
    collapseOf(document).click()
    collapseOf(document).click()

    assert.equal(window.localStorage.length, 0)
    assert.equal(window.sessionStorage.length, 0)
  })
})

test('mã nguồn src/sidebar.js không nhắc localStorage, sessionStorage, cookie hay indexedDB', async () => {
  const source = await readFile(new URL('../src/sidebar.js', import.meta.url), 'utf8')

  for (const forbidden of ['localStorage', 'sessionStorage', 'cookie', 'indexedDB']) {
    assert.equal(source.includes(forbidden), false, `src/sidebar.js không được dùng ${forbidden}`)
  }
})

test('initSidebar trả về điều khiển: isCollapsed phản ánh đúng trạng thái', async () => {
  await withSidebar(({ document, sidebar }) => {
    assert.equal(sidebar.isCollapsed(), false)

    collapseOf(document).click()
    assert.equal(sidebar.isCollapsed(), true)
    collapseOf(document).click()
    assert.equal(sidebar.isCollapsed(), false)
  })
})

// Tooltip chỉ là phần phụ: tên truy cập luôn là chữ thật trong .nav-label. Dựng bằng JS (một phần tử, vị trí fixed) vì vùng
// cuộn của sidebar sẽ cắt tooltip nếu tooltip là ::after nằm trong nút.
test('tooltip .sidebar-tooltip: một phần tử aria-hidden, không focus được, ẩn khi chưa thu gọn', async () => {
  await withSidebar(({ document }) => {
    const tooltips = document.querySelectorAll('.sidebar-tooltip')

    assert.equal(tooltips.length, 1)
    assert.equal(tooltips[0].getAttribute('aria-hidden'), 'true')
    assert.equal(tooltips[0].classList.contains('is-visible'), false)
    assert.equal(tooltips[0].hasAttribute('tabindex'), false)
  })
})

const ITEMS = [
  ...['dashboard', 'sorting', 'searching', 'structures'].map((page) => ({ name: page, selector: `.nav-item[data-page="${page}"]` })),
  ...['array', 'static-array', 'dynamic-array', 'matrix', 'stack', 'queue', 'linked-list', 'bst', 'hash-table', 'graph'].map((target) => ({ name: target, selector: `.nav-subitem[data-structure-nav="${target}"]` })),
]

for (const item of ITEMS) {
  test(`tooltip của mục "${item.name}": khi thu gọn, rê chuột hoặc focus hiện đúng tên mục; rời đi thì ẩn`, async () => {
    await withSidebar(({ window, document }) => {
      const tooltip = document.querySelector('.sidebar-tooltip')
      const element = document.querySelector(item.selector)
      const label = element.querySelector('.nav-label').textContent.trim()
      const fire = (type, Event) => element.dispatchEvent(new window[Event](type, { bubbles: true }))

      collapseOf(document).click()

      fire('mouseover', 'MouseEvent')
      assert.equal(tooltip.classList.contains('is-visible'), true, 'rê chuột phải hiện tooltip')
      assert.equal(tooltip.textContent.trim(), label)

      fire('mouseout', 'MouseEvent')
      assert.equal(tooltip.classList.contains('is-visible'), false, 'rời chuột phải ẩn tooltip')

      element.focus()
      assert.equal(tooltip.classList.contains('is-visible'), true, 'focus bàn phím phải hiện tooltip')
      assert.equal(tooltip.textContent.trim(), label)

      element.blur()
      assert.equal(tooltip.classList.contains('is-visible'), false)
    })
  })
}

test('tooltip không hiện khi sidebar đang mở rộng (nhãn đã thấy sẵn) và tắt ngay khi mở rộng lại', async () => {
  await withSidebar(({ window, document }) => {
    const tooltip = document.querySelector('.sidebar-tooltip')
    const item = document.querySelector('.nav-item[data-page="sorting"]')

    item.dispatchEvent(new window.MouseEvent('mouseover', { bubbles: true }))
    assert.equal(tooltip.classList.contains('is-visible'), false, 'chưa thu gọn thì không tooltip')

    collapseOf(document).click()
    item.dispatchEvent(new window.MouseEvent('mouseover', { bubbles: true }))
    assert.equal(tooltip.classList.contains('is-visible'), true)

    collapseOf(document).click()
    assert.equal(tooltip.classList.contains('is-visible'), false, 'mở rộng lại phải tắt tooltip đang hiện')
  })
})

test('phím Escape tắt tooltip đang hiện (WCAG 1.4.13: nội dung hiện khi rê/focus phải đóng được không cần dời con trỏ)', async () => {
  await withSidebar(({ window, document }) => {
    const tooltip = document.querySelector('.sidebar-tooltip')

    collapseOf(document).click()
    document.querySelector('.nav-item[data-page="sorting"]').dispatchEvent(new window.MouseEvent('mouseover', { bubbles: true }))
    assert.equal(tooltip.classList.contains('is-visible'), true)

    press(document, 'Escape')
    assert.equal(tooltip.classList.contains('is-visible'), false)
  })
})

test('src/main.js khởi tạo sidebar: import initSidebar và gọi SAU initNavigation (mục con do navigation sinh)', async () => {
  const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8')
  // Tìm theo tên hàm, không theo thụt lề.
  const call = (name) => source.search(new RegExp(`\\b${name}\\(document\\)`))

  assert.match(source, /import \{ initSidebar \} from '\.\/sidebar\.js'/)
  assert.ok(call('initNavigation') !== -1 && call('initSidebar') !== -1, 'thiếu một trong hai lời gọi init')
  assert.ok(call('initNavigation') < call('initSidebar'), 'initSidebar phải chạy sau initNavigation')
})

test('chọn .nav-item Sắp xếp trên desktop chuyển trang và giữ main cùng skip link khả dụng', async () => {
  await withSidebar(({ document }) => {
    document.querySelector('.nav-item[data-page="sorting"]').click()
    assert.equal(document.querySelector('.algorithm-section').hidden, false)
    assert.equal(document.querySelector('main').hasAttribute('inert'), false)
    assert.equal(document.querySelector('.skip-link').hasAttribute('inert'), false)
  })
})

test('chọn mục con Graph trên desktop mở đúng cấu trúc và giữ main cùng skip link khả dụng', async () => {
  await withSidebar(({ document }) => {
    document.querySelector('.nav-subitem[data-structure-nav="graph"]').click()
    assert.equal(document.querySelector('#graph-section').hidden, false)
    assert.equal(document.querySelector('main').hasAttribute('inert'), false)
    assert.equal(document.querySelector('.skip-link').hasAttribute('inert'), false)
  })
})

test('bấm lại mục con BST đang mở trên desktop không phát thêm viewchange', async () => {
  await withSidebar(({ document }) => {
    const bst = document.querySelector('.nav-subitem[data-structure-nav="bst"]')
    bst.click()

    const log = []
    document.addEventListener('algovision:viewchange', (event) => log.push({ ...event.detail }))
    bst.click()

    assert.deepEqual(log, [])
  })
})

test('thu gọn sidebar desktop không khóa cuộn trang', async () => {
  await withSidebar(({ document }) => {
    collapseOf(document).click()
    assert.equal(document.body.classList.contains('is-drawer-open'), false)
  })
})
