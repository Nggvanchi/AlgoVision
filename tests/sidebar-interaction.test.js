import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { withFullApp, SCREENS, isShown } from './helpers/app-dom.js'

// Sidebar collapse drawer.
{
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

      assert.equal(layout.classList.contains('is-sidebar-collapsed'), true)
      button.click()
      assert.equal(button.getAttribute('aria-expanded'), 'true')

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
      collapseOf(document).click()
      const before = names()

      collapseOf(document).click()

      assert.equal(before.length, 36)
      assert.deepEqual(names(), before, 'chữ nhãn không đổi khi thu gọn')

      for (const element of document.querySelectorAll('.sidebar .nav-label, .sidebar .brand-title, .sidebar .section-label')) {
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
      assert.equal(sidebar.isCollapsed(), true)

      collapseOf(document).click()
      assert.equal(sidebar.isCollapsed(), false)
      collapseOf(document).click()
      assert.equal(sidebar.isCollapsed(), true)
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
    ...['counting', 'radix', 'shell'].map(id => ({ name: id, selector: `.nav-subitem[data-sort-nav="${id}"]` })),
    ...['jump', 'interpolation', 'exponential'].map(id => ({ name: id, selector: `.nav-subitem[data-search-nav="${id}"]` })),
    ...['dijkstra', 'prim', 'kruskal', 'topological-sort', 'bellman-ford', 'floyd-warshall'].map(id => ({ name: id, selector: `.nav-subitem[data-weighted-nav="${id}"]` })),
    ...['dashboard', 'sorting', 'searching', 'structures'].map((page) => ({ name: page, selector: `.nav-item[data-page="${page}"]` })),
    ...['array', 'static-array', 'dynamic-array', 'matrix', 'stack', 'queue', 'circular-queue', 'deque', 'priority-queue', 'linked-list', 'doubly-linked-list', 'circular-linked-list', 'bst', 'hash-table', 'graph', 'binary-heap', 'avl-tree', 'trie', 'red-black-tree', 'hash-table-expansion'].map((target) => ({ name: target, selector: `.nav-subitem[data-structure-nav="${target}"]` })),
  ]

  for (const item of ITEMS) {
    test(`tooltip của mục "${item.name}": khi thu gọn, rê chuột hoặc focus hiện đúng tên mục; rời đi thì ẩn`, async () => {
      await withSidebar(({ window, document }) => {
        const tooltip = document.querySelector('.sidebar-tooltip')
        const element = document.querySelector(item.selector)
        const label = element.querySelector('.nav-label').textContent.trim()
        const fire = (type, Event) => element.dispatchEvent(new window[Event](type, { bubbles: true }))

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

      collapseOf(document).click()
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
      assert.equal(document.querySelector('.page-shell').hasAttribute('inert'), false)
      assert.equal(document.querySelector('.app-layout').hasAttribute('data-taskbar-mobile'), false)
    })
  })
}

// Sidebar navigation.
{
  // Mục con của sidebar (button.nav-subitem[data-structure-nav]) mở thẳng một cấu trúc. Hợp đồng quan trọng nhất:
  // mỗi lần bấm phát ĐÚNG MỘT algovision:viewchange { page: 'structures', topic: 'structure:<tên>' },
  // không có sự kiện topic null xen giữa (nếu có thì mô phỏng sẽ chạy hai lần).
  const STRUCTURES = ['array', 'static-array', 'dynamic-array', 'matrix', 'stack', 'queue', 'linked-list', 'bst', 'hash-table', 'graph']
  const SORT_DELAY = 650

  const goTo = (document, page) => document.querySelector(`.nav-item[data-page="${page}"]`).click()
  function subitem(document, target) {
    const element = document.querySelector(`.nav-subitem[data-structure-nav="${target}"]`)

    assert.ok(element !== null, `thiếu mục con .nav-subitem[data-structure-nav="${target}"] trong sidebar`)
    return element
  }
  const cardOf = (document, target) => document.querySelector(`[data-structure-target="${target}"]`)
  const otherThan = (target) => STRUCTURES[(STRUCTURES.indexOf(target) + 1) % STRUCTURES.length]

  function recordViewChanges(document) {
    const log = []

    document.addEventListener('algovision:viewchange', (event) => log.push({ ...event.detail }))
    return log
  }

  function startSorting(document, scheduler) {
    goTo(document, 'sorting')
    document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
    document.querySelector('#run-sort').click()
    scheduler.advance(SORT_DELAY)
  }

  // Mỗi kịch bản đưa app về trạng thái xuất phát khác nhau trước khi bấm mục con.
  const prepareDuringSort = (document, target, scheduler) => startSorting(document, scheduler)
  const SCENARIOS = [
    { name: 'từ Tổng quan', prepare: () => {} },
    { name: 'từ thư viện Cấu trúc', prepare: (document) => goTo(document, 'structures') },
    { name: 'từ chi tiết một cấu trúc khác', prepare: (document, target) => { goTo(document, 'structures'); cardOf(document, otherThan(target)).click() } },
    { name: 'từ Tìm kiếm', prepare: (document) => { goTo(document, 'searching'); document.querySelector('[data-search-algorithm="linear"]').click() } },
    { name: 'từ Sắp xếp đang chạy mô phỏng', prepare: prepareDuringSort },
  ]

  for (const scenario of SCENARIOS) {
    test(`Sidebar opens each structure exactly once ${scenario.name}`, async () => {
      await withFullApp(({ document, scheduler }) => {
        const log = recordViewChanges(document)
        for (const target of STRUCTURES) {
          const context = `${scenario.name} · ${target}`
          goTo(document, 'dashboard')
          assert.equal(isShown(document.querySelector('#dashboard-section')), true, context)
          assert.equal(scheduler.pendingCount, 0, context)
          scenario.prepare(document, target, scheduler)
          if (scenario.prepare === prepareDuringSort) assert.equal(scheduler.pendingCount, 1, context)
          log.length = 0

          subitem(document, target).click()

          assert.deepEqual(log, [{ page: 'structures', topic: `structure:${target}` }], context)
          assert.equal(scheduler.pendingCount, 0, 'không còn timer mô phỏng chạy ngầm')

          for (const name of STRUCTURES) {
            assert.equal(isShown(document.querySelector(`#${name}-section`)), name === target, `#${name}-section ${name === target ? 'phải hiện' : 'phải ẩn'}`)
          }

          assert.equal(isShown(document.querySelector('#structure-library')), false, 'thư viện cấu trúc phải ẩn')

          for (const selector of ['#dashboard-section', '.algorithm-section', '#sorting-section', '#search-algorithm-library', '#search-section']) {
            assert.equal(isShown(document.querySelector(selector)), false, `${selector} phải ẩn sau khi mở cấu trúc`)
          }

          assert.deepEqual([...document.querySelectorAll('.nav-item.active')].map((item) => item.dataset.page), ['structures'], 'mục cha Tất cả cấu trúc active')
          assert.equal(document.querySelector('.nav-subitem.active')?.dataset.structureNav, target)
        }
      })
    })
  }

  test('mục con mở từ Sắp xếp đang chạy: mô phỏng được tạm dừng (nút "Tiếp tục"), timer không chạy tiếp', async () => {
    await withFullApp(({ document, scheduler }) => {
      startSorting(document, scheduler)
      assert.equal(scheduler.pendingCount, 1, 'điều kiện đầu: mô phỏng đang chạy')

      subitem(document, 'bst').click()

      assert.equal(scheduler.pendingCount, 0)
      assert.equal(document.querySelector('#run-sort').textContent, 'Tiếp tục')
    })
  })

  test('bấm lại mục con của cấu trúc đang mở: 0 viewchange, màn hình giữ nguyên', async () => {
    await withFullApp(({ document }) => {
      subitem(document, 'hash-table').click()

      const log = recordViewChanges(document)

      subitem(document, 'hash-table').click()
      subitem(document, 'hash-table').click()

      assert.deepEqual(log, [])
      assert.equal(isShown(document.querySelector('#hash-table-section')), true)
      assert.equal(document.querySelectorAll('#sidebar [aria-current]').length, 1)
    })
  })

  test('Quay lại thư viện rồi bấm lại mục con vừa mở: mở lại, vẫn đúng một sự kiện', async () => {
    await withFullApp(({ document }) => {
      subitem(document, 'bst').click()
      document.querySelector('#bst-section [data-back-to-structures]').click()

      const log = recordViewChanges(document)

      subitem(document, 'bst').click()

      assert.deepEqual(log, [{ page: 'structures', topic: 'structure:bst' }])
    })
  })

  test('đi lần lượt qua cả 10 mục con: mỗi cấu trúc đúng một viewchange, tổng 10 sự kiện có topic', async () => {
    await withFullApp(({ document }) => {
      const log = recordViewChanges(document)

      for (const target of STRUCTURES) subitem(document, target).click()

      assert.deepEqual(log, STRUCTURES.map((target) => ({ page: 'structures', topic: `structure:${target}` })))
    })
  })

  test('Quay lại (data-back-to-structures) từ chi tiết: đúng một viewchange {structures, null}, mục cha giữ aria-current, không mục con nào active', async () => {
    await withFullApp(({ document }) => {
      subitem(document, 'graph').click()

      const log = recordViewChanges(document)

      document.querySelector('#graph-section [data-back-to-structures]').click()

      assert.deepEqual(log, [{ page: 'structures', topic: null }])
      assert.equal(document.querySelector('.nav-item[data-page="structures"]').getAttribute('aria-current'), 'page')
      assert.equal(document.querySelectorAll('#sidebar [aria-current]').length, 1)
      assert.equal(document.querySelectorAll('.nav-subitem.active, .nav-subitem[aria-current]').length, 0)
    })
  })

  test('bấm .nav-item (kể cả "Tất cả cấu trúc" khi đang ở chi tiết): đúng một viewchange {page, null}', async () => {
    await withFullApp(({ document }) => {
      subitem(document, 'queue').click()

      const log = recordViewChanges(document)

      goTo(document, 'structures')
      assert.deepEqual(log.splice(0), [{ page: 'structures', topic: null }])
      assert.equal(isShown(document.querySelector('#structure-library')), true, 'về thư viện cấu trúc')

      for (const page of ['dashboard', 'sorting', 'searching']) {
        goTo(document, page)
        assert.deepEqual(log.splice(0), [{ page, topic: null }])
      }

    })
  })

  test('bấm thẻ cấu trúc ở thư viện: vẫn đúng một viewchange như trước, và mục con tương ứng được đánh dấu', async () => {
    await withFullApp(({ document }) => {
      goTo(document, 'structures')

      const log = recordViewChanges(document)

      cardOf(document, 'stack').click()

      assert.deepEqual(log, [{ page: 'structures', topic: 'structure:stack' }])
      assert.equal(subitem(document, 'stack').getAttribute('aria-current'), 'page')
      assert.equal(subitem(document, 'stack').classList.contains('active'), true)
    })
  })

  test('thẻ cấu trúc bấm khi KHÔNG ở trang Cấu trúc: không làm gì (giữ lớp bảo vệ currentPage)', async () => {
    await withFullApp(({ document }) => {
      const log = recordViewChanges(document)

      cardOf(document, 'array').click()

      assert.deepEqual(log, [])
      assert.equal(isShown(document.querySelector('#dashboard-section')), true)
    })
  })

  // aria-current / active: đúng MỘT phần tử mang aria-current="page" trên mọi màn hình.
  function expectedCurrent(screenName) {
    if (screenName === 'dashboard') return '.nav-item[data-page="dashboard"]'
    if (screenName.startsWith('sorting')) return '.nav-item[data-page="sorting"]'
    if (screenName.startsWith('searching')) return '.nav-item[data-page="searching"]'
    if (screenName === 'structures-library') return '.nav-item[data-page="structures"]'
    if (screenName.startsWith('graph-')) return '.nav-subitem[data-structure-nav="graph"]'
    return `.nav-subitem[data-structure-nav="${screenName}"]`
  }

  for (const screen of SCREENS) {
    test(`màn hình "${screen.name}": đúng một phần tử có aria-current="page" và là ${expectedCurrent(screen.name)}`, async () => {
      await withFullApp(({ document }) => {
        screen.open(document)

        const current = [...document.querySelectorAll('#sidebar [aria-current]')]

        assert.equal(current.length, 1, `phần tử aria-current trong sidebar: ${current.map((element) => element.className).join(', ')}`)
        assert.equal(current[0].getAttribute('aria-current'), 'page')
        assert.ok(current[0] === document.querySelector(expectedCurrent(screen.name)), 'aria-current đặt sai phần tử')
      })
    })
  }

  test('class active giữ trên .nav-item của trang hiện tại; ở chi tiết cấu trúc, mục cha vẫn active và mục con cũng active', async () => {
    await withFullApp(({ document }) => {
      const activePages = () => [...document.querySelectorAll('.nav-item.active')].map((item) => item.dataset.page)
      const activeSubitems = () => [...document.querySelectorAll('.nav-subitem.active')].map((item) => item.dataset.structureNav)

      assert.deepEqual(activePages(), ['dashboard'])
      assert.deepEqual(activeSubitems(), [])

      goTo(document, 'sorting')
      assert.deepEqual(activePages(), ['sorting'])

      goTo(document, 'structures')
      assert.deepEqual(activePages(), ['structures'])
      assert.deepEqual(activeSubitems(), [])

      cardOf(document, 'queue').click()
      assert.deepEqual(activePages(), ['structures'], 'mục cha vẫn active ở chi tiết cấu trúc')
      assert.deepEqual(activeSubitems(), ['queue'])
      assert.equal(document.querySelector('.nav-item[data-page="structures"]').hasAttribute('aria-current'), false, 'mục cha KHÔNG có aria-current khi mục con đang mở')

      subitem(document, 'graph').click()
      assert.deepEqual(activeSubitems(), ['graph'], 'đổi sang cấu trúc khác thì chỉ còn mục con mới')

      goTo(document, 'searching')
      assert.deepEqual(activePages(), ['searching'])
      assert.deepEqual(activeSubitems(), [])
    })
  })

  test('aria-current chỉ có ở sidebar và mục cuối breadcrumb (R3), không rò sang thẻ, nút Quay lại hay nội dung', async () => {
    await withFullApp(({ document }) => {
      for (const screen of SCREENS) {
        screen.open(document)
        const outside = [...document.querySelectorAll('main [aria-current]')].filter((element) => element.closest('.breadcrumb') === null)

        assert.equal(outside.length, 0, `${screen.name}: không aria-current trong <main> ngoài breadcrumb`)
        assert.equal(document.querySelectorAll('.page-shell > .topbar .breadcrumb [aria-current]').length, 1, `${screen.name}: breadcrumb có đúng một aria-current`)
      }
    })
  })

  test('thẻ cấu trúc không có section tương ứng: KHÔNG sinh mục con (không có nút chết trong sidebar)', async () => {
    const { Window } = await import('happy-dom')
    const { initNavigation } = await import('../src/navigation.js')
    const { template } = await import('./helpers/app-dom.js')
    const window = new Window()
    const { document } = window

    try {
      document.body.innerHTML = template
      document.querySelector('#structure-library').insertAdjacentHTML(
        'beforeend',
        '<button type="button" class="structure-card" data-structure-target="ghost"><span class="structure-card-icon">?</span><span class="structure-card-title">Ghost</span></button>',
      )
      initNavigation(document)

      assert.ok(document.querySelector('.nav-subitem[data-structure-nav="ghost"]') === null, 'không có section #ghost-section thì không có mục con')
      assert.deepEqual([...document.querySelectorAll('#structure-nav-list .nav-subitem')].map((item) => item.dataset.structureNav), [...STRUCTURES.slice(0, 6), 'circular-queue', 'deque', 'priority-queue', STRUCTURES[6], 'doubly-linked-list', 'circular-linked-list', ...STRUCTURES.slice(7), 'binary-heap', 'avl-tree', 'trie', 'red-black-tree', 'hash-table-expansion'])
    } finally {
      window.happyDOM.close()
    }
  })
}
