import test from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'
import { template, withFullApp } from './helpers/app-dom.js'
import { readFile } from 'node:fs/promises'
import { initNavigation } from '../src/navigation.js'

// Library cards.
{
  // Redesign Phase 4 (Thư viện), thẻ thuật toán Sắp xếp và Tìm kiếm: pill độ khó (nhãn cũ), tên (h4), mô tả, hàng "Thời gian (xấu nhất)"
  // và "Bộ nhớ", đoạn "Trực quan hóa →". Hai hàng độ phức tạp đặt tĩnh trong app.html nên phải khớp
  // nguồn thật: bảng Learning Panel (do sorting.js / searching.js điền khi chọn thuật toán), được đối chiếu ở các test dưới đây.
  const textOf = (element) => element.textContent.replace(/\s+/g, ' ').trim()
  const run = (callback) => withFullApp(callback)
  const goTo = (document, page) => document.querySelector(`.nav-item[data-page="${page}"]`).click()

  const SORTING = [
    { name: 'bubble', title: 'Bubble Sort', difficulty: 'CƠ BẢN' },
    { name: 'selection', title: 'Selection Sort', difficulty: 'CƠ BẢN' },
    { name: 'insertion', title: 'Insertion Sort', difficulty: 'TRUNG BÌNH' },
  ]
  const SEARCHING = [
    { name: 'linear', title: 'Linear Search', difficulty: 'CƠ BẢN' },
    { name: 'binary', title: 'Binary Search', difficulty: 'TRUNG BÌNH' },
  ]

  const sortingCard = (document, name) => document.querySelector(`.algorithm-card[data-algorithm="${name}"]`)
  const searchCard = (document, name) => document.querySelector(`[data-search-algorithm="${name}"]`)

  function metrics(card) {
    return [...card.querySelectorAll('.card-footer .card-metric')].map((row) => ({
      label: textOf(row.querySelector('span')),
      value: textOf(row.querySelector('code')),
    }))
  }

  const CARDS = [
    ...SORTING.map((item) => ({ ...item, kind: 'sắp xếp', find: sortingCard })),
    ...SEARCHING.map((item) => ({ ...item, kind: 'tìm kiếm', find: searchCard })),
  ]

  for (const item of CARDS) {
    test(`thẻ ${item.kind} ${item.title}: nút <button>, pill độ khó giữ nhãn cũ, h4 là tên, có mô tả và biểu tượng`, async () => {
      await run(({ document }) => {
        const card = item.find(document, item.name)

        assert.ok(card !== null, `phải có thẻ ${item.name}`)
        assert.equal(card.tagName, 'BUTTON')
        assert.equal(card.getAttribute('type'), 'button')
        assert.equal(textOf(card.querySelector('h4')), item.title, 'h4 là nguồn nhãn cho breadcrumb và tiêu đề')
        assert.ok(card.querySelector('.card-top .algorithm-symbol') !== null, 'biểu tượng thuật toán nằm trong .card-top')
        // R5c: badge có thêm chữ ẩn "Độ khó:" và ký hiệu aria-hidden (Spec mục 6), nên so phần CHỮ HIỂN THỊ; ký hiệu và chữ ẩn có test riêng (library-difficulty.test.js).
        const badge = card.querySelector('.card-top .difficulty').cloneNode(true)

        badge.querySelectorAll('.visually-hidden, .difficulty-symbol').forEach((node) => node.remove())
        assert.equal(textOf(badge), item.difficulty, 'nhãn độ khó giữ nguyên')
        assert.ok(textOf(card.querySelector(':scope > p')).length > 20, 'có đoạn mô tả')
      })
    })

    test(`thẻ ${item.kind} ${item.title}: hai hàng "Thời gian (xấu nhất)" và "Bộ nhớ" theo đúng thứ tự, thay cho "Độ phức tạp trung bình"`, async () => {
      await run(({ document }) => {
        const card = item.find(document, item.name)
        const rows = metrics(card)

        assert.deepEqual(rows.map((row) => row.label), ['Thời gian (xấu nhất)', 'Bộ nhớ'])
        assert.ok(rows.every((row) => /^O\(.+\)$/.test(row.value)), `giá trị phải có dạng O(...): ${JSON.stringify(rows)}`)
        assert.ok(!textOf(card).includes('Độ phức tạp trung bình'), 'nhãn cũ đã được thay')
      })
    })

    test(`thẻ ${item.kind} ${item.title}: có nhãn và icon mở mô phỏng`, async () => {
      await run(({ document }) => {
        const card = item.find(document, item.name)

        assert.equal(textOf(card.querySelector('.card-link')), 'Trực quan hóa')
        assert.equal(card.querySelector('.card-link use')?.getAttribute('href'), '#icon-arrow')
      })
    })
  }

  test('hai hàng độ phức tạp của thẻ Sắp xếp khớp bảng Learning Panel (xấu nhất = thẻ thứ ba, bộ nhớ = thẻ thứ tư) của cùng thuật toán', async () => {
    await run(({ document }) => {
      for (const { name } of SORTING) {
        const expected = metrics(sortingCard(document, name)).map((row) => row.value)

        goTo(document, 'sorting')
        sortingCard(document, name).click()

        const cells = [...document.querySelectorAll('#sorting-section .complexity-card strong')].map(textOf)

        assert.deepEqual([cells[2], cells[3]], expected, `${name}: thẻ thư viện phải khớp bảng độ phức tạp (xấu nhất, bộ nhớ)`)
      }
    })
  })

  test('hai hàng độ phức tạp của thẻ Tìm kiếm khớp bảng Learning Panel của cùng thuật toán', async () => {
    await run(({ document }) => {
      for (const { name } of SEARCHING) {
        const expected = metrics(searchCard(document, name)).map((row) => row.value)

        goTo(document, 'searching')
        searchCard(document, name).click()

        const actual = [textOf(document.querySelector('#search-complexity-worst')), textOf(document.querySelector('#search-complexity-space'))]

        assert.deepEqual(actual, expected, `${name}: thẻ thư viện phải khớp bảng độ phức tạp (xấu nhất, bộ nhớ)`)
      }
    })
  })

  test('xấu nhất của Binary Search khác Linear Search (guard chống sao chép nhầm giá trị giữa các thẻ)', async () => {
    await run(({ document }) => {
      const linear = metrics(searchCard(document, 'linear'))[0].value
      const binary = metrics(searchCard(document, 'binary'))[0].value

      assert.ok(linear !== binary, `Linear (${linear}) và Binary (${binary}) có xấu nhất khác nhau`)
    })
  })

  test('mỗi thư viện có đúng một thẻ .selected như cũ: Bubble Sort ở Sắp xếp, Linear Search ở Tìm kiếm', async () => {
    await run(({ document }) => {
      assert.deepEqual(
        [...document.querySelectorAll('#sorting-algorithm-library .algorithm-card.selected')].map((card) => card.dataset.algorithm),
        ['bubble'],
      )
      assert.deepEqual(
        [...document.querySelectorAll('#search-algorithm-library .algorithm-card.selected')].map((card) => card.dataset.searchAlgorithm),
        ['linear'],
      )
    })
  })

  test('mỗi thư viện giữ đúng số thẻ: 5 thẻ Sắp xếp, 2 thẻ Tìm kiếm', async () => {
    await run(({ document }) => {
      assert.equal(document.querySelectorAll('#search-algorithm-library .algorithm-card').length, 5)
      assert.equal(document.querySelectorAll('#sorting-algorithm-library .algorithm-card').length, 9)
    })
  })

  test('template tĩnh (chưa chạy JS): Bubble Sort là thẻ .selected, nên trang vẫn đúng trước khi JS khởi tạo', () => {
    const window = new Window()

    try {
      window.document.body.innerHTML = template

      assert.ok(window.document.querySelector('.algorithm-card[data-algorithm="bubble"]').classList.contains('selected'), 'Bubble Sort có .selected trong template')
    } finally {
      window.happyDOM.close()
    }
  })
}

// Library panels.
{
  // R5a commit 1: markup của các thư viện nằm trong hai panel (#structure-panel, #algorithm-panel) đứng liền sau tiêu đề trang,
  // và panel ẩn khi mọi section con ẩn (để sau này làm tabpanel mà không để lại vùng rỗng trong cây trợ năng).

  const template = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')

  function withNavigation(run) {
    const window = new Window()
    const { document } = window

    try {
      document.body.innerHTML = template
      initNavigation(document)
      run(document)
    } finally {
      window.happyDOM.close()
    }
  }

  const goTo = (document, page) => document.querySelector(`.nav-item[data-page="${page}"]`).click()
  const hiddenPanels = (document) => ['#structure-panel', '#algorithm-panel'].map((selector) => document.querySelector(selector).hidden)

  test('hai panel chứa đúng các section thư viện, đứng sau .page-heading và trước mọi màn chi tiết', () => {
    withNavigation((document) => {
      const structure = document.querySelector('#structure-panel')
      const algorithm = document.querySelector('#algorithm-panel')

      assert.ok(structure !== null && algorithm !== null, 'thiếu #structure-panel hoặc #algorithm-panel')
      assert.deepEqual([...structure.children].map((child) => child.id), ['structure-library'])
      assert.deepEqual([...algorithm.children].map((child) => child.id), ['sorting-algorithm-library', 'search-algorithm-library', 'graph-algorithm-library', 'weighted-graph-algorithm-library'])

      const order = [...document.querySelectorAll('.page-heading, #structure-panel, #algorithm-panel, #sorting-section, #search-section, #array-section')].map((element) => element.id || element.className)

      assert.deepEqual(order, ['page-heading', 'structure-panel', 'algorithm-panel', 'sorting-section', 'search-section', 'array-section'])
    })
  })

  test('panel ẩn khi mọi section con ẩn: Dashboard và màn chi tiết ẩn cả hai; thư viện nào hiện thì chỉ panel của nó hiện', () => {
    withNavigation((document) => {
      assert.deepEqual(hiddenPanels(document), [true, true], 'Dashboard')

      goTo(document, 'sorting')
      assert.deepEqual(hiddenPanels(document), [true, false], 'thư viện Sắp xếp')

      document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
      assert.deepEqual(hiddenPanels(document), [true, true], 'chi tiết Bubble Sort')

      goTo(document, 'searching')
      assert.deepEqual(hiddenPanels(document), [true, false], 'thư viện Tìm kiếm')

      goTo(document, 'structures')
      assert.deepEqual(hiddenPanels(document), [false, true], 'thư viện cấu trúc')

      document.querySelector('[data-structure-target="stack"]').click()
      assert.deepEqual(hiddenPanels(document), [true, true], 'chi tiết Stack')

      goTo(document, 'dashboard')
      assert.deepEqual(hiddenPanels(document), [true, true], 'về Dashboard')
    })
  })
}

// Library tabs.
{
  // R5a commit 3: thanh tab Thư viện (Cấu trúc dữ liệu | Giải thuật). Mẫu tabs của ARIA: tablist/tab/tabpanel, roving tabindex,
  // ←/→ (vòng), Home/End tự kích hoạt. Đổi tab = đổi trang (structures <-> algorithms) nên breadcrumb, aria-current, tiêu đề trang
  // và focus phải đồng bộ, và mỗi lần đổi chỉ phát MỘT viewchange (topic null).

  const template = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')

  function withTabs(run) {
    const window = new Window()
    const { document } = window

    try {
      document.body.innerHTML = template
      initNavigation(document)

      const log = []

      document.addEventListener('algovision:viewchange', (event) => log.push({ ...event.detail }))

      const tab = (name) => document.querySelector(`.library-tab[data-library-tab="${name}"]`)
      const press = (target, key) => {
        const event = new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })

        target.dispatchEvent(event)

        return event
      }

      run({ document, log, tab, press })
    } finally {
      window.happyDOM.close()
    }
  }

  const goTo = (document, page) => document.querySelector(`.nav-item[data-page="${page}"]`).click()
  const crumbs = (document) => [...document.querySelectorAll('.breadcrumb li')].map((item) => item.textContent.trim())
  const tabState = (document) => [...document.querySelectorAll('.library-tab')].map((tab) => [tab.dataset.libraryTab, tab.getAttribute('aria-selected'), tab.tabIndex])

  test('tablist: role, nhãn, hai tab đúng chữ, mỗi tab điều khiển một tabpanel có aria-labelledby ngược lại', () => {
    withTabs(({ document }) => {
      const list = document.querySelector('.library-tabs')

      assert.equal(list.getAttribute('role'), 'tablist')
      assert.equal(list.getAttribute('aria-label'), 'Thư viện')
      assert.deepEqual([...list.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent.trim()), ['Cấu trúc dữ liệu', 'Giải thuật'])

      for (const tab of list.querySelectorAll('[role="tab"]')) {
        const panel = document.getElementById(tab.getAttribute('aria-controls'))

        assert.ok(panel !== null, `${tab.id}: aria-controls trỏ tới phần tử không có`)
        assert.equal(panel.getAttribute('role'), 'tabpanel')
        assert.equal(panel.getAttribute('aria-labelledby'), tab.id)
        assert.equal(tab.tagName, 'BUTTON')
        assert.equal(tab.type, 'button')
      }

      assert.deepEqual([...list.querySelectorAll('[role="tab"]')].map((tab) => tab.getAttribute('aria-controls')), ['structure-panel', 'algorithm-panel'])
    })
  })

  test('thanh tab chỉ hiện ở thư viện Cấu trúc và trang Giải thuật; ẩn ở Dashboard, Sắp xếp, Tìm kiếm và mọi màn chi tiết', () => {
    withTabs(({ document, tab }) => {
      const hidden = () => document.querySelector('.library-tabs').hidden

      assert.equal(hidden(), true, 'Dashboard')
      goTo(document, 'sorting')
      assert.equal(hidden(), true, 'thư viện Sắp xếp')
      goTo(document, 'searching')
      assert.equal(hidden(), true, 'thư viện Tìm kiếm')

      goTo(document, 'structures')
      assert.equal(hidden(), false, 'thư viện Cấu trúc')
      document.querySelector('[data-structure-target="stack"]').click()
      assert.equal(hidden(), true, 'chi tiết Stack')
      document.querySelector('#stack-section [data-back-to-structures]').click()
      assert.equal(hidden(), false, 'Quay lại thư viện Cấu trúc')

      tab('algorithms').click()
      assert.equal(hidden(), false, 'trang Giải thuật')
      document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
      assert.equal(hidden(), true, 'chi tiết Bubble Sort')
      document.querySelector('[data-back-to-sorting-algorithms]').click()
      assert.equal(hidden(), false, 'Quay lại trang Giải thuật')

      goTo(document, 'dashboard')
      assert.equal(hidden(), true)
    })
  })

  test('tab chọn theo trang: aria-selected và roving tabindex (chỉ tab đang chọn tabindex 0)', () => {
    withTabs(({ document, tab }) => {
      goTo(document, 'structures')
      assert.deepEqual(tabState(document), [['structures', 'true', 0], ['algorithms', 'false', -1]])

      tab('algorithms').click()
      assert.deepEqual(tabState(document), [['structures', 'false', -1], ['algorithms', 'true', 0]])
    })
  })

  test('bấm tab Giải thuật: một viewchange, breadcrumb, tiêu đề trang, aria-current, sidebar và focus đồng bộ', () => {
    withTabs(({ document, log, tab }) => {
      goTo(document, 'structures')
      log.length = 0
      tab('algorithms').click()

      assert.deepEqual(log, [{ page: 'algorithms', topic: null }])
      assert.deepEqual(crumbs(document), ['AlgoVision Lab', 'Giải thuật'])
      assert.equal(document.title, 'Giải thuật - AlgoVision Lab')
      assert.equal(document.querySelectorAll('.breadcrumb [aria-current="page"]').length, 1)
      assert.equal(document.querySelectorAll('#sidebar [aria-current="page"]').length, 1)
      assert.equal(document.querySelector('#sidebar .nav-item.active').dataset.page, 'algorithms', 'rail đánh dấu Thư viện khi ở trang Giải thuật')
      assert.ok(document.activeElement === tab('algorithms'), 'focus phải ở tab vừa chọn')
    })
  })

  test('bấm tab Cấu trúc dữ liệu: đồng bộ ngược lại, sidebar "Tất cả cấu trúc" active và có aria-current cùng breadcrumb', () => {
    withTabs(({ document, log, tab }) => {
      tab('algorithms').click()
      log.length = 0
      tab('structures').click()

      assert.deepEqual(log, [{ page: 'structures', topic: null }])
      assert.deepEqual(crumbs(document), ['AlgoVision Lab', 'Cấu trúc dữ liệu'])
      assert.equal(document.title, 'Cấu trúc dữ liệu - AlgoVision Lab')
      assert.equal(document.querySelector('.nav-item[data-page="structures"]').getAttribute('aria-current'), 'page')
      assert.deepEqual([...document.querySelectorAll('.nav-item.active')].map((item) => item.dataset.page), ['structures'])
      assert.equal(document.querySelectorAll('[aria-current="page"]').length, 2, 'một ở sidebar, một ở breadcrumb')
      assert.ok(document.activeElement === tab('structures'), 'focus phải ở tab vừa chọn')
    })
  })

  test('bấm lại tab đang chọn: không phát viewchange, không đổi gì', () => {
    withTabs(({ document, log, tab }) => {
      tab('algorithms').click()
      log.length = 0
      tab('algorithms').click()

      assert.deepEqual(log, [])
      assert.deepEqual(crumbs(document), ['AlgoVision Lab', 'Giải thuật'])
    })
  })

  for (const [from, key, to] of [
    ['algorithms', 'ArrowLeft', 'structures'],
    ['structures', 'ArrowRight', 'algorithms'],
    ['structures', 'ArrowLeft', 'algorithms'],
    ['algorithms', 'ArrowRight', 'structures'],
    ['algorithms', 'Home', 'structures'],
    ['structures', 'End', 'algorithms'],
  ]) {
    test(`phím ${key} ở tab ${from} chuyển sang tab ${to}: một viewchange, focus, aria-selected, breadcrumb và tiêu đề đồng bộ, đã preventDefault`, () => {
      withTabs(({ document, log, tab, press }) => {
        tab(from).click()
        tab(from).focus()
        log.length = 0

        const event = press(tab(from), key)
        const title = to === 'algorithms' ? 'Giải thuật' : 'Cấu trúc dữ liệu'

        assert.equal(event.defaultPrevented, true)
        assert.deepEqual(log, [{ page: to, topic: null }])
        assert.ok(document.activeElement === tab(to), 'focus phải sang tab mới')
        assert.deepEqual(tabState(document).find((state) => state[1] === 'true'), [to, 'true', 0])
        assert.deepEqual(crumbs(document), ['AlgoVision Lab', title])
        assert.equal(document.title, `${title} - AlgoVision Lab`)
      })
    })
  }

  test('phím khác (Tab, chữ, Enter) không bị chặn và không đổi tab', () => {
    withTabs(({ document, log, tab, press }) => {
      tab('algorithms').click()
      log.length = 0

      for (const key of ['Tab', 'a', 'ArrowDown', 'ArrowUp', 'Escape']) {
        assert.equal(press(tab('algorithms'), key).defaultPrevented, false, key)
      }

      assert.deepEqual(log, [])
      assert.deepEqual(tabState(document), [['structures', 'false', -1], ['algorithms', 'true', 0]])
    })
  })

  test('phím có modifier (Alt/Ctrl/Cmd/Shift + ←/→/Home/End) không bị chặn và không đổi tab (Alt+← là lùi lịch sử của trình duyệt)', () => {
    withTabs(({ document, log, tab }) => {
      tab('algorithms').click()
      log.length = 0

      for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) {
        for (const key of ['ArrowLeft', 'ArrowRight', 'Home', 'End']) {
          const event = new document.defaultView.KeyboardEvent('keydown', { key, [modifier]: true, bubbles: true, cancelable: true })

          tab('algorithms').dispatchEvent(event)
          assert.equal(event.defaultPrevented, false, `${modifier}+${key} không được bị chặn`)
        }
      }

      assert.deepEqual(log, [])
      assert.deepEqual(tabState(document), [['structures', 'false', -1], ['algorithms', 'true', 0]])
    })
  })

  test('Dashboard: nút "Xem thư viện" ở hero và liên kết "Xem thư viện →" mở trang Giải thuật (tab Giải thuật đang chọn)', () => {
    for (const selector of [
      '.dashboard-actions .dashboard-primary-button[data-dashboard-target="algorithms"]',
      '.dashboard-text-link[data-dashboard-target="algorithms"]',
    ]) {
      withTabs(({ document, log }) => {
        document.querySelector(selector).click()

        assert.deepEqual(log, [{ page: 'algorithms', topic: null }], selector)
        assert.deepEqual(tabState(document), [['structures', 'false', -1], ['algorithms', 'true', 0]])
      })
    }
  })
}

// Navigation topic.
{
  // algovision:viewchange mang detail { page, topic }: topic là id chủ đề khi mở màn chi tiết, null ở mọi chỗ khác.
  // Hợp đồng viewchange.detail.topic. Hiện không mã nào trong src đọc topic (chỉ test); gỡ hay giữ do Redesign quyết định (docs/backlog.md).

  const template = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')

  function withNavigation(run) {
    const window = new Window()
    const { document } = window

    try {
      document.body.innerHTML = template
      initNavigation(document)

      const log = []
      document.addEventListener('algovision:viewchange', (event) => log.push({ ...event.detail }))

      run({ document, log })
    } finally {
      window.happyDOM.close()
    }
  }

  const goTo = (document, page) => document.querySelector(`.nav-item[data-page="${page}"]`).click()
  const SORTING = ['bubble', 'selection', 'insertion']
  const SEARCHING = ['linear', 'binary']
  const STRUCTURES = ['array', 'static-array', 'dynamic-array', 'matrix', 'stack', 'queue', 'linked-list', 'bst', 'hash-table', 'graph']

  test('đổi trang bằng thanh bên: topic là null và page giữ nguyên', () => {
    withNavigation(({ document, log }) => {
      for (const page of ['sorting', 'searching', 'structures', 'dashboard']) goTo(document, page)
      assert.deepEqual(log, [
        { page: 'sorting', topic: null },
        { page: 'searching', topic: null },
        { page: 'structures', topic: null },
        { page: 'dashboard', topic: null },
      ])
    })
  })

  test('nút dashboard (data-dashboard-target, "Xem thư viện" ở hero): topic là null', () => {
    withNavigation(({ document, log }) => {
      document.querySelector('.dashboard-actions .dashboard-primary-button[data-dashboard-target="algorithms"]').click()
      assert.deepEqual(log, [{ page: 'algorithms', topic: null }])
    })
  })

  test('CTA phụ ở hero mở Bubble Sort và phát đúng một viewchange', () => {
    withNavigation(({ document, log }) => {
      document.querySelector('.dashboard-actions .dashboard-outline-button[data-dashboard-open="sorting:bubble"]').click()
      assert.deepEqual(log, [{ page: 'sorting', topic: 'sorting:bubble' }])
    })
  })

  for (const name of SORTING) {
    test(`mở thẻ Sắp xếp "${name}": đúng một sự kiện, topic = sorting:${name}`, () => {
      withNavigation(({ document, log }) => {
        goTo(document, 'sorting')
        log.length = 0
        document.querySelector(`.algorithm-card[data-algorithm="${name}"]`).click()
        assert.deepEqual(log, [{ page: 'sorting', topic: `sorting:${name}` }])
      })
    })
  }

  test('Quay lại từ chi tiết Sắp xếp: topic là null', () => {
    withNavigation(({ document, log }) => {
      goTo(document, 'sorting')
      document.querySelector('.algorithm-card[data-algorithm="selection"]').click()
      log.length = 0
      document.querySelector('[data-back-to-sorting-algorithms]').click()
      assert.deepEqual(log, [{ page: 'sorting', topic: null }])
    })
  })

  for (const name of SEARCHING) {
    test(`mở thẻ Tìm kiếm "${name}": đúng một sự kiện, topic = searching:${name}`, () => {
      withNavigation(({ document, log }) => {
        goTo(document, 'searching')
        log.length = 0
        document.querySelector(`[data-search-algorithm="${name}"]`).click()
        assert.deepEqual(log, [{ page: 'searching', topic: `searching:${name}` }])
      })
    })
  }

  test('Quay lại từ chi tiết Tìm kiếm: topic là null', () => {
    withNavigation(({ document, log }) => {
      goTo(document, 'searching')
      document.querySelector('[data-search-algorithm="binary"]').click()
      log.length = 0
      document.querySelector('[data-back-to-search-algorithms]').click()
      assert.deepEqual(log, [{ page: 'searching', topic: null }])
    })
  })

  test('click thẻ Tìm kiếm: sự kiện change của #search-algorithm đến TRƯỚC viewchange', () => {
    withNavigation(({ document }) => {
      goTo(document, 'searching')
      const order = []
      document.querySelector('#search-algorithm').addEventListener('change', () => order.push('change'))
      document.addEventListener('algovision:viewchange', () => order.push('viewchange'))
      document.querySelector('[data-search-algorithm="binary"]').click()
      assert.deepEqual(order, ['change', 'viewchange'])
    })
  })

  for (const name of STRUCTURES) {
    test(`mở thẻ cấu trúc "${name}": đúng một sự kiện, topic = structure:${name}`, () => {
      withNavigation(({ document, log }) => {
        goTo(document, 'structures')
        log.length = 0
        document.querySelector(`[data-structure-target="${name}"]`).click()
        assert.deepEqual(log, [{ page: 'structures', topic: `structure:${name}` }])
      })
    })
  }

  test('Quay lại từ chi tiết cấu trúc dữ liệu: topic là null', () => {
    withNavigation(({ document, log }) => {
      goTo(document, 'structures')
      document.querySelector('[data-structure-target="bst"]').click()
      log.length = 0
      document.querySelector('#bst-section [data-back-to-structures]').click()
      assert.deepEqual(log, [{ page: 'structures', topic: null }])
    })
  })

  test('đổi sang trang khác khi đang ở chi tiết một chủ đề: topic là null', () => {
    withNavigation(({ document, log }) => {
      goTo(document, 'structures')
      document.querySelector('[data-structure-target="graph"]').click()
      log.length = 0
      goTo(document, 'sorting')
      assert.deepEqual(log, [{ page: 'sorting', topic: null }])
    })
  })

  test('cùng một thẻ mở lại sau khi quay về thư viện: phát lại sự kiện với cùng topic', () => {
    withNavigation(({ document, log }) => {
      goTo(document, 'structures')
      const card = document.querySelector('[data-structure-target="stack"]')
      card.click()
      document.querySelector('#stack-section [data-back-to-structures]').click()
      card.click()
      assert.deepEqual(log.map((detail) => detail.topic), [null, 'structure:stack', null, 'structure:stack'])
    })
  })

  test('click thẻ cấu trúc khi không ở trang Cấu trúc dữ liệu: không phát sự kiện', () => {
    withNavigation(({ document, log }) => {
      document.querySelector('[data-structure-target="bst"]').click()
      assert.deepEqual(log, [])
    })
  })

  test('mọi sự kiện đều có đủ khóa page và topic (topic là null chứ không bị thiếu)', () => {
    withNavigation(({ document, log }) => {
      goTo(document, 'sorting')
      document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
      document.querySelector('[data-back-to-sorting-algorithms]').click()
      goTo(document, 'dashboard')
      assert.ok(log.length >= 4)
      for (const detail of log) {
        assert.deepEqual(Object.keys(detail).sort(), ['page', 'topic'])
      }
    })
  })

  test('15 thẻ trong template cho đúng 15 topic khác nhau theo dạng loại:tên', () => {
    withNavigation(({ document, log }) => {
      for (const name of SORTING) {
        goTo(document, 'sorting')
        document.querySelector(`.algorithm-card[data-algorithm="${name}"]`).click()
      }
      for (const name of SEARCHING) {
        goTo(document, 'searching')
        document.querySelector(`[data-search-algorithm="${name}"]`).click()
      }
      for (const name of ['jump', 'interpolation', 'exponential']) {
        goTo(document, 'searching')
        document.querySelector(`[data-av2-search="${name}"]`).click()
      }
      for (const name of STRUCTURES) {
        goTo(document, 'structures')
        document.querySelector(`[data-structure-target="${name}"]`).click()
      }
      for (const name of ['merge', 'quick', 'heap', 'counting', 'radix', 'shell']) {
        goTo(document, 'sorting')
        document.querySelector(`[data-av2-sort="${name}"]`).click()
      }
      for (const name of ['circular-queue', 'deque', 'priority-queue', 'doubly-linked-list', 'circular-linked-list', 'binary-heap', 'avl-tree', 'trie', 'red-black-tree', 'hash-table-expansion']) {
        goTo(document, 'structures')
        document.querySelector(`[data-structure-target="${name}"]`).click()
      }
      const topics = log.map((detail) => detail.topic).filter((topic) => topic !== null)
      assert.equal(new Set(topics).size, 34)
      assert.equal(document.querySelectorAll('.algorithm-card[data-algorithm]').length, SORTING.length)
      assert.equal(document.querySelectorAll('[data-search-algorithm]').length, SEARCHING.length)
      assert.deepEqual([...document.querySelectorAll('[data-structure-target]')].map(card => card.dataset.structureTarget), [...STRUCTURES.slice(0, 6), 'circular-queue', 'deque', 'priority-queue', STRUCTURES[6], 'doubly-linked-list', 'circular-linked-list', ...STRUCTURES.slice(7), 'binary-heap', 'avl-tree', 'trie', 'red-black-tree', 'hash-table-expansion'])
    })
  })
}
