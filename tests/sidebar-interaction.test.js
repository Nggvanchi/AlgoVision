import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { withFullApp, SCREENS, isShown } from './helpers/app-dom.js'

// Grouped sidebar.
{
  const press = (document, key) => document.activeElement.dispatchEvent(new document.defaultView.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))

  test('Rail có sáu mục, tooltip không mở flyout và Escape đóng ngay', async () => {
    await withFullApp(({ document, window }) => {
      const rail = [...document.querySelectorAll('.rail-item')]
      const tooltip = document.querySelector('.sidebar-tooltip')
      assert.deepEqual(rail.map(item => item.textContent.trim()),
        ['Trang chủ', 'Tổng quan', 'Thư viện', 'Cấu trúc dữ liệu', 'Giải thuật', 'Công cụ học tập'])
      assert.equal(tooltip.getAttribute('aria-hidden'), 'true')
      for (const item of rail) {
        item.dispatchEvent(new window.PointerEvent('pointerover', { bubbles: true }))
        assert.equal(tooltip.textContent, item.textContent.trim())
        assert.equal(tooltip.classList.contains('is-visible'), true)
        assert.equal(document.querySelectorAll('.nav-flyout:not([hidden])').length, 0)
        item.dispatchEvent(new window.PointerEvent('pointerout', { bubbles: true }))
        assert.equal(tooltip.classList.contains('is-visible'), false)
        item.focus()
        assert.equal(tooltip.classList.contains('is-visible'), true)
        press(document, 'Escape')
        assert.equal(tooltip.classList.contains('is-visible'), false)
      }
    })
  })

  for (const id of ['structures', 'algorithms', 'tools']) {
    test('Flyout ' + id + ' quản lý focus, chuyển nhóm và tắt khi click ngoài', async () => {
      await withFullApp(({ document, window, sidebar }) => {
        const trigger = document.getElementById('nav-' + id)
        const panel = document.getElementById(trigger.getAttribute('aria-controls'))
        trigger.click()
        assert.equal(sidebar.isCollapsed(), true, 'desktop luôn giữ rail')
        assert.equal(panel.hidden, false)
        assert.equal(trigger.getAttribute('aria-expanded'), 'true')
        assert.ok(document.activeElement === panel.querySelector('button'))
        assert.equal(document.querySelector('.page-shell').hasAttribute('inert'), false)
        press(document, 'Escape')
        assert.equal(panel.hidden, true)
        assert.equal(document.activeElement, trigger)
        trigger.click()
        document.querySelector('[data-nav-toggle]:not(#nav-' + id + ')').click()
        assert.equal(panel.hidden, true)
        assert.equal(document.querySelectorAll('.nav-flyout:not([hidden])').length, 1)
        document.querySelector('.page-shell').dispatchEvent(new window.PointerEvent('pointerdown', { bubbles: true }))
        assert.equal(document.querySelectorAll('.nav-flyout:not([hidden])').length, 0)
      })
    })
  }

  test('Trạng thái điều hướng không sử dụng Web Storage', async () => {
    const source = await readFile(new URL('../src/sidebar.js', import.meta.url), 'utf8')
    assert.doesNotMatch(source, /localStorage|sessionStorage|cookie|indexedDB/)
    await withFullApp(({ window, document }) => {
      document.getElementById('nav-structures').click()
      document.getElementById('nav-algorithms').click()
      assert.equal(window.localStorage.length, 0)
      assert.equal(window.sessionStorage.length, 0)
    })
  })

  test('Sidebar được khởi tạo sau navigation và không phát viewchange khi chỉ mở một nhóm', async () => {
    const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8')
    assert.match(source, /import \{ initSidebar \} from '\.\/sidebar\.js'/)
    assert.ok(source.indexOf('initNavigation(document)') < source.indexOf('initSidebar(document)'))
    await withFullApp(({ document }) => {
      const changes = []
      document.addEventListener('algovision:viewchange', event => changes.push(event.detail))
      for (const toggle of document.querySelectorAll('[data-nav-toggle]')) toggle.click()
      assert.deepEqual(changes, [])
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
    if (screenName === 'sorting-detail') return '.nav-subitem[data-sort-nav="bubble"]'
    if (screenName === 'searching-detail') return '.nav-subitem[data-search-nav="linear"]'
    if (screenName.startsWith('sorting')) return '.nav-item[data-page="sorting"]'
    if (screenName.startsWith('searching')) return '.nav-item[data-page="searching"]'
    if (screenName === 'structures-library') return '.nav-item[data-page="structures"]'
    if (screenName.startsWith('graph-')) return '#algorithm-nav-list .nav-subitem[aria-current]'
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
        if (screen.name.startsWith('graph-')) assert.equal(current[0].textContent, screen.name.slice(-3).toUpperCase())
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
      assert.deepEqual([...document.querySelectorAll('#structure-nav-list .nav-subitem')].map((item) => item.dataset.structureNav).sort(), [...STRUCTURES, 'circular-queue', 'deque', 'priority-queue', 'doubly-linked-list', 'circular-linked-list', 'binary-heap', 'avl-tree', 'trie', 'red-black-tree', 'hash-table-expansion'].sort())
    } finally {
      window.happyDOM.close()
    }
  })
}
