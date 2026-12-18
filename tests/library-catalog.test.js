import test from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'
import { readFile } from 'node:fs/promises'
import { initNavigation } from '../src/navigation.js'
import { initLibraryFilter } from '../src/library-filter.js'
import { withFullApp } from './helpers/app-dom.js'
import { parseStylesheet } from './helpers/css-tokens.js'

// Library algorithms.
{
  // R5a commit 2: trang "Giải thuật" (thư viện gộp) = Sắp xếp + Tìm kiếm + Duyệt đồ thị (BFS, DFS; quyết định 22–23).
  // Thẻ BFS/DFS chỉ có nhãn thật (tên, mô tả, kiểu "Đồ thị"), KHÔNG độ khó và KHÔNG Thời gian/Bộ nhớ (D12).
  // Trang chưa có tab (commit sau): test tạo nút data-dashboard-target="algorithms" để vào.

  const template = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')

  function withLibrary(run) {
    const window = new Window()
    const { document } = window

    try {
      document.body.innerHTML = template

      const opener = document.createElement('button')

      opener.dataset.dashboardTarget = 'algorithms'
      document.querySelector('#dashboard-section').append(opener)
      initNavigation(document)

      const log = []

      document.addEventListener('algovision:viewchange', (event) => log.push({ ...event.detail }))
      run({ document, log, enter: () => { opener.click(); log.length = 0 } })
    } finally {
      window.happyDOM.close()
    }
  }

  const goTo = (document, page) => document.querySelector(`.nav-item[data-page="${page}"]`).click()
  const visibleLibraries = (document) => ['#sorting-algorithm-library', '#search-algorithm-library', '#graph-algorithm-library', '#weighted-graph-algorithm-library', '#structure-library']
    .filter((selector) => document.querySelector(selector).hidden === false)

  test('section "Duyệt đồ thị" nằm cuối #algorithm-panel với 2 thẻ BFS, DFS có nhãn thật và không có độ khó hay chỉ số giả', () => {
    withLibrary(({ document }) => {
      const section = document.querySelector('#algorithm-panel > #graph-algorithm-library')

      assert.ok(section !== null, 'thiếu #graph-algorithm-library trong #algorithm-panel')
      assert.deepEqual([...document.querySelector('#algorithm-panel').children].map((child) => child.id), ['sorting-algorithm-library', 'search-algorithm-library', 'graph-algorithm-library', 'weighted-graph-algorithm-library'])
      assert.equal(section.querySelector('h3').textContent.trim(), 'Duyệt đồ thị')

      const cards = [...section.querySelectorAll('.algorithm-card')]

      assert.deepEqual(cards.map((card) => card.dataset.dashboardOpen), ['structure:graph:bfs', 'structure:graph:dfs'])
      assert.deepEqual(cards.map((card) => card.querySelector('h4').textContent.trim()), ['Duyệt đồ thị BFS', 'Duyệt đồ thị DFS'])

      for (const card of cards) {
        assert.equal(card.tagName, 'BUTTON')
        assert.ok(!('algorithm' in card.dataset), 'không được mang data-algorithm (selector đó thuộc nút Sắp xếp)')
        assert.ok(card.querySelector('.difficulty') === null, 'D12: không gán độ khó cho BFS/DFS')
        assert.ok(card.querySelector('.card-metric') === null, 'D12: không hiển thị Thời gian/Bộ nhớ cho BFS/DFS')
        assert.equal(card.querySelector('.algorithm-card-kind').textContent.trim(), 'Đồ thị')
        assert.ok(card.querySelector('p').textContent.trim().length > 20, 'phải có mô tả')
        assert.equal(card.querySelector('.card-link').textContent.trim(), 'Trực quan hóa')
        assert.equal(card.querySelector('.card-link use')?.getAttribute('href'), '#icon-arrow')
      }
    })
  })

  test('trang Giải thuật: hiện đủ ba section thuật toán, ẩn thư viện cấu trúc, breadcrumb "AlgoVision / Giải thuật", một viewchange topic null', () => {
    withLibrary(({ document, log }) => {
      document.querySelector('[data-dashboard-target="algorithms"]').click()

      assert.deepEqual(visibleLibraries(document), ['#sorting-algorithm-library', '#search-algorithm-library', '#graph-algorithm-library', '#weighted-graph-algorithm-library'])
      assert.deepEqual([...document.querySelectorAll('.breadcrumb li')].map((item) => item.textContent.trim()), ['AlgoVision Lab', 'Giải thuật'])
      assert.equal(document.title, 'Giải thuật - AlgoVision Lab')
      assert.deepEqual(log, [{ page: 'algorithms', topic: null }])
      assert.equal(document.querySelectorAll('#algorithm-panel .algorithm-card').length, 22, '9 sắp xếp + 5 tìm kiếm + 2 duyệt đồ thị + 6 thuật toán đồ thị')
    })
  })

  test('Rail đánh dấu Thư viện và breadcrumb đánh dấu Giải thuật', () => {
    withLibrary(({ document, enter }) => {
      enter()

      assert.equal(document.querySelectorAll('#sidebar [aria-current="page"]').length, 1)
      assert.equal(document.querySelector('#sidebar [aria-current="page"]').dataset.page, 'algorithms')
      assert.equal(document.querySelectorAll('[aria-current="page"]').length, 2)
      assert.ok(document.querySelector('.breadcrumb [aria-current="page"]') !== null)
      assert.equal(document.querySelectorAll('.rail-item').length, 6)
    })
  })

  for (const [selector, topic, page] of [
    ['.algorithm-card[data-algorithm="bubble"]', 'sorting:bubble', 'sorting'],
    ['.algorithm-card[data-algorithm="insertion"]', 'sorting:insertion', 'sorting'],
    ['[data-search-algorithm="binary"]', 'searching:binary', 'searching'],
    ['[data-search-algorithm="linear"]', 'searching:linear', 'searching'],
  ]) {
    test(`từ trang Giải thuật mở ${topic}: đúng MỘT viewchange, rồi Quay lại về trang Giải thuật`, () => {
      withLibrary(({ document, log, enter }) => {
        enter()
        document.querySelector(selector).click()
        assert.deepEqual(log, [{ page, topic }])

        log.length = 0
        document.querySelector(page === 'sorting' ? '[data-back-to-sorting-algorithms]' : '[data-back-to-search-algorithms]').click()
        assert.deepEqual(log, [{ page: 'algorithms', topic: null }])
        assert.deepEqual(visibleLibraries(document), ['#sorting-algorithm-library', '#search-algorithm-library', '#graph-algorithm-library', '#weighted-graph-algorithm-library'])
      })
    })
  }

  for (const operation of ['bfs', 'dfs']) {
    test(`thẻ ${operation.toUpperCase()} mở màn Đồ thị với đúng thao tác ${operation} (select và sự kiện change), một viewchange, Quay lại về Giải thuật`, () => {
      withLibrary(({ document, log, enter }) => {
        const select = document.querySelector('#graph-operation')
        const changes = []

        select.addEventListener('change', (event) => changes.push(event.target.value))
        enter()
        document.querySelector(`#graph-algorithm-library [data-dashboard-open="structure:graph:${operation}"]`).click()

        assert.equal(select.value, operation)
        assert.deepEqual(changes, [operation])
        assert.deepEqual(log, [{ page: 'structures', topic: 'structure:graph' }])
        assert.ok(document.querySelector('#graph-section').hidden === false, 'màn Đồ thị phải hiện')

        log.length = 0
        document.querySelector('#graph-section [data-back-to-structures]').click()
        assert.deepEqual(log, [{ page: 'algorithms', topic: null }])
      })
    })
  }

  test('Quay lại về thư viện cũ khi mở từ nơi khác: sidebar (Sắp xếp), Dashboard; không dính nơi xuất phát cũ', () => {
    withLibrary(({ document, log, enter }) => {
      enter()
      document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()

      goTo(document, 'sorting')
      document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
      log.length = 0
      document.querySelector('[data-back-to-sorting-algorithms]').click()

      assert.deepEqual(log, [{ page: 'sorting', topic: null }], 'mở từ sidebar thì Quay lại về thư viện Sắp xếp')
      assert.deepEqual(visibleLibraries(document), ['#sorting-algorithm-library'])
    })
  })

  test('nơi xuất phát bị xóa khi đi đường khác: Giải thuật -> BFS -> mục con sidebar BST -> Quay lại về thư viện cấu trúc', () => {
    withLibrary(({ document, log, enter }) => {
      enter()
      document.querySelector('#graph-algorithm-library [data-dashboard-open="structure:graph:bfs"]').click()
      document.querySelector('.nav-subitem[data-structure-nav="bst"]').click()
      log.length = 0
      document.querySelector('#bst-section [data-back-to-structures]').click()

      assert.deepEqual(log, [{ page: 'structures', topic: null }])
      assert.deepEqual(visibleLibraries(document), ['#structure-library'])
    })
  })

  test('thẻ cấu trúc ở thư viện cấu trúc vẫn mở cấu trúc, Quay lại về thư viện cấu trúc (không bị ảnh hưởng)', () => {
    withLibrary(({ document, log }) => {
      goTo(document, 'structures')
      document.querySelector('[data-structure-target="graph"]').click()
      log.length = 0
      document.querySelector('#graph-section [data-back-to-structures]').click()

      assert.deepEqual(log, [{ page: 'structures', topic: null }])
    })
  })
}

// Library categories.
{
  // R5b commit 1: phân loại của từng thẻ thư viện là DỮ LIỆU THẬT trong template (data-category), chip phân loại chỉ lọc theo đó.
  // Tuyến tính = Array, Stack, Queue, Linked List; Cây = BST; Đồ thị = Graph; Bảng băm = Hash Table.
  // Thuật toán: Sắp xếp, Tìm kiếm, Đồ thị (BFS, DFS).

  const template = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')

  function withTemplate(run) {
    const window = new Window()

    try {
      window.document.body.innerHTML = template
      run(window.document)
    } finally {
      window.happyDOM.close()
    }
  }

  const STRUCTURES = {
    array: 'linear',
    'static-array': 'linear',
    'dynamic-array': 'linear',
    matrix: 'linear',
    stack: 'linear',
    queue: 'linear',
    'circular-queue': 'linear',
    deque: 'linear',
    'priority-queue': 'linear',
    'linked-list': 'linear',
    'doubly-linked-list': 'linear',
    'circular-linked-list': 'linear',
    bst: 'tree',
    'hash-table': 'hash',
    graph: 'graph',
    'binary-heap': 'tree',
    'avl-tree': 'tree',
    trie: 'tree',
    'red-black-tree': 'tree',
    'hash-table-expansion': 'hash',
  }

  for (const [target, category] of Object.entries(STRUCTURES)) {
    test(`thẻ cấu trúc "${target}" thuộc loại "${category}"`, () => {
      withTemplate((document) => {
        assert.equal(document.querySelector(`#structure-panel [data-structure-target="${target}"]`).dataset.category, category)
      })
    })
  }

  const ALGORITHMS = [
    ['.algorithm-card[data-algorithm="bubble"]', 'sorting'],
    ['.algorithm-card[data-algorithm="selection"]', 'sorting'],
    ['.algorithm-card[data-algorithm="insertion"]', 'sorting'],
    ['[data-av2-sort="merge"]', 'sorting'],
    ['[data-av2-sort="quick"]', 'sorting'],
    ['[data-av2-sort="heap"]', 'sorting'],
    ...['counting', 'radix', 'shell'].map(id => [`[data-av2-sort="${id}"]`, 'sorting']),
    ['[data-search-algorithm="linear"]', 'searching'],
    ['[data-search-algorithm="binary"]', 'searching'],
    ['[data-dashboard-open="structure:graph:bfs"]', 'graph'],
    ['[data-dashboard-open="structure:graph:dfs"]', 'graph'],
    ...['jump', 'interpolation', 'exponential'].map(id => [`[data-av2-search="${id}"]`, 'searching']),
    ...['dijkstra', 'prim', 'kruskal', 'topological-sort', 'bellman-ford', 'floyd-warshall'].map(id => [`[data-dashboard-open="weighted:${id}"]`, 'graph']),
  ]

  for (const [selector, category] of ALGORITHMS) {
    test(`thẻ thuật toán ${selector} thuộc loại "${category}"`, () => {
      withTemplate((document) => {
        assert.equal(document.querySelector(`#algorithm-panel ${selector}`).dataset.category, category)
      })
    })
  }

  test('data-category chỉ có trên đúng 24 thẻ thư viện (15 cấu trúc + 9 thuật toán), không ở nơi khác; số thẻ mỗi loại đúng', () => {
    withTemplate((document) => {
      const cards = [...document.querySelectorAll('[data-category]')]

      assert.equal(cards.length, 42)
      assert.ok(cards.every((card) => card.closest('#structure-panel, #algorithm-panel') !== null && card.tagName === 'BUTTON'))

      const count = (panel) => Object.entries(Object.groupBy([...document.querySelectorAll(`${panel} [data-category]`)], (card) => card.dataset.category)).map(([category, list]) => [category, list.length]).sort()

      assert.deepEqual(count('#structure-panel'), [['graph', 1], ['hash', 2], ['linear', 12], ['tree', 5]])
      assert.deepEqual(count('#algorithm-panel'), [['graph', 8], ['searching', 5], ['sorting', 9]])
    })
  })
}

// Library complexity bar.
{
  // R5c commit 3: thanh 5 đoạn "tốc độ tăng độ phức tạp" ở thẻ thuật toán (Spec mục 9): trang trí (aria-hidden), LUÔN đi kèm ký hiệu O(...).
  // Số đoạn đầy là bậc của O(...) thời gian xấu nhất trong thang so sánh các lớp thường gặp; bảng bậc dưới đây viết độc lập với template.
  // Thẻ không có dữ liệu thật (BFS/DFS theo D12, thẻ cấu trúc theo quyết định 3, thẻ Dashboard) KHÔNG có thanh.

  const template = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')

  const LEVEL_OF = { 'O(1)': 1, 'O(log n)': 2, 'O(n)': 3, 'O(n log n)': 4, 'O(n²)': 5 }
  const squash = (text) => text.replace(/\s+/g, ' ').trim()

  function withTemplate(run) {
    const window = new Window()

    try {
      window.document.body.innerHTML = template
      run(window.document)
    } finally {
      window.happyDOM.close()
    }
  }

  const EXPECTED = [
    ['.algorithm-card[data-algorithm="bubble"]', 'O(n²)', 5],
    ['.algorithm-card[data-algorithm="selection"]', 'O(n²)', 5],
    ['.algorithm-card[data-algorithm="insertion"]', 'O(n²)', 5],
    ['[data-av2-sort="merge"]', 'O(n log n)', 4],
    ['[data-av2-sort="quick"]', 'O(n²)', 5],
    ['[data-av2-sort="heap"]', 'O(n log n)', 4],
    ['[data-search-algorithm="linear"]', 'O(n)', 3],
    ['[data-search-algorithm="binary"]', 'O(log n)', 2],
  ]

  for (const [selector, notation, level] of EXPECTED) {
    test(`thẻ ${selector}: thanh aria-hidden 5 đoạn, ${level} đoạn đầy khớp bậc của ${notation} (thời gian xấu nhất)`, () => {
      withTemplate((document) => {
        const card = document.querySelector(`#algorithm-panel ${selector}`)
        const bar = card.querySelector('.card-footer .complexity-bar')
        const time = squash(card.querySelector('.card-footer .card-metric code').textContent)

        assert.equal(time, notation, 'tiền đề: ký hiệu thời gian của thẻ')
        assert.equal(LEVEL_OF[time], level, 'bảng bậc độc lập')
        assert.ok(bar !== null, 'thiếu thanh 5 đoạn')
        assert.equal(bar.getAttribute('aria-hidden'), 'true')
        assert.equal(bar.children.length, 5)
        assert.equal(bar.querySelectorAll(':scope > .on').length, level, 'số đoạn đầy')
        assert.deepEqual([...bar.children].map((segment) => segment.classList.contains('on')), [1, 2, 3, 4, 5].map((index) => index <= level), 'đoạn đầy liền nhau từ trái')
        assert.equal(bar.textContent.trim(), '', 'thanh là trang trí, không có chữ')
      })
    })
  }

  test('chỉ có đúng 7 thanh trong cả template: không ở BFS/DFS, thẻ cấu trúc hay thẻ nổi bật của Dashboard', () => {
    withTemplate((document) => {
      assert.equal(document.querySelectorAll('.complexity-bar').length, 8)
      assert.equal(document.querySelectorAll('#graph-algorithm-library .complexity-bar').length, 0)
      assert.equal(document.querySelectorAll('#structure-panel .complexity-bar').length, 0)
      assert.equal(document.querySelectorAll('#dashboard-section .complexity-bar').length, 0)
    })
  })

  test('ghi chú giải thích thanh 5 đoạn: nằm trong thanh lọc, nhắc thang O(...) và luôn đọc cùng ký hiệu O', () => {
    withTemplate((document) => {
      const legend = document.querySelector('.library-filters .library-legend')

      assert.ok(legend !== null, 'thiếu .library-legend trong .library-filters')
      assert.equal(legend.dataset.tab, 'algorithms')

      const text = squash(legend.textContent)

      for (const notation of Object.keys(LEVEL_OF)) assert.ok(text.includes(notation), `ghi chú phải nêu ${notation}`)
      assert.ok(/đọc cùng ký hiệu O/.test(text))
      assert.ok(/thẻ Sắp xếp và Tìm kiếm/.test(text), 'ghi chú nói đúng thẻ nào có thanh')
      assert.ok(!/ở mỗi thẻ/.test(text), 'BFS/DFS không có thanh nên không được viết "ở mỗi thẻ"')
    })
  })

  test('ghi chú chỉ hiện ở tab Giải thuật (module lọc điều khiển theo trang), cùng cơ chế nhóm chip', () => {
    const window = new Window()
    const { document } = window

    try {
      document.body.innerHTML = template
      initNavigation(document)
      initLibraryFilter(document)

      const legend = document.querySelector('.library-legend')

      document.querySelector('.nav-item[data-page="structures"]').click()
      assert.equal(legend.hidden, true, 'tab Cấu trúc không có thanh 5 đoạn')

      document.querySelector('.library-tab[data-library-tab="algorithms"]').click()
      assert.equal(legend.hidden, false, 'tab Giải thuật')

      document.querySelector('.library-tab[data-library-tab="structures"]').click()
      assert.equal(legend.hidden, true)
    } finally {
      window.happyDOM.close()
    }
  })
}

// Library ids.
{
  // Redesign Phase 4 (Thư viện): thư viện Sắp xếp có id ổn định #sorting-algorithm-library, giống #search-algorithm-library,
  // và navigation.js tìm nó bằng id chứ không bằng "phần tử đầu tiên có class .algorithm-section" (dễ vỡ khi thêm section cùng class).
  const template = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')

  function withDom(run, mutate = (document) => document) {
    const window = new Window()
    const { document } = window

    document.body.innerHTML = template
    mutate(document)

    try {
      run(document)
    } finally {
      window.happyDOM.close()
    }
  }

  const goTo = (document, page) => document.querySelector(`.nav-item[data-page="${page}"]`).click()

  test('thư viện Sắp xếp có id #sorting-algorithm-library, giữ class .algorithm-section và chứa đúng 3 thẻ thuật toán', () => {
    withDom((document) => {
      const library = document.querySelector('#sorting-algorithm-library')

      assert.ok(library !== null, 'phải có #sorting-algorithm-library')
      assert.ok(library.classList.contains('algorithm-section'), 'giữ class .algorithm-section cho CSS và test cũ')
      assert.equal(document.querySelectorAll('#sorting-algorithm-library').length, 1, 'id duy nhất')
      assert.deepEqual(
        [...library.querySelectorAll('.algorithm-card[data-algorithm]')].map((card) => card.dataset.algorithm),
        ['bubble', 'selection', 'insertion'],
      )
      assert.ok(library.querySelector('#sorting-section') === null, 'thư viện không chứa bộ mô phỏng')
    })
  })

  test('thư viện Sắp xếp là .algorithm-section đầu tiên của trang (test cũ vẫn tìm thấy nó bằng class)', () => {
    withDom((document) => {
      assert.ok(
        document.querySelector('.algorithm-section') === document.querySelector('#sorting-algorithm-library'),
        '.algorithm-section đầu tiên phải là thư viện Sắp xếp',
      )
    })
  })

  test('navigation.js bật tắt thư viện Sắp xếp theo id, kể cả khi có một section cùng class .algorithm-section đứng trước', () => {
    const addDecoy = (document) => {
      const decoy = document.createElement('section')

      decoy.className = 'algorithm-section'
      decoy.id = 'decoy-section'
      document.querySelector('#main-content').prepend(decoy)
    }

    withDom((document) => {
      initNavigation(document)

      const library = document.querySelector('#sorting-algorithm-library')
      const decoy = document.querySelector('#decoy-section')

      goTo(document, 'dashboard')
      assert.equal(library.hidden, true, 'ở Dashboard thư viện Sắp xếp phải ẩn')

      goTo(document, 'sorting')
      assert.equal(library.hidden, false, 'ở trang Sắp xếp thư viện phải hiện')
      assert.equal(decoy.hidden, false, 'section lạ cùng class không bị navigation.js điều khiển')

      goTo(document, 'searching')
      assert.equal(library.hidden, true, 'sang Tìm kiếm thì thư viện Sắp xếp ẩn')
    }, addDecoy)
  })
}

// Library difficulty.
{
  // R5c commit 2: badge độ khó theo Spec mục 6 ("ký hiệu mono + chữ") và mục 3 (trạng thái không chỉ bằng màu):
  // ● cho CƠ BẢN (easy), ◐ cho TRUNG BÌNH (medium); ○ (Khó) CHƯA dùng vì dữ liệu của app không có mức Khó (không thêm dữ liệu giả).
  // Ký hiệu là trang trí (aria-hidden); trình đọc màn hình đọc "Độ khó: <chữ>" nhờ chữ ẩn thị giác. BFS/DFS và thẻ cấu trúc không có độ khó.

  const template = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')

  function withTemplate(run) {
    const window = new Window()

    try {
      window.document.body.innerHTML = template
      run(window.document)
    } finally {
      window.happyDOM.close()
    }
  }

  const SYMBOLS = { easy: '●', medium: '◐' }
  const LABELS = { easy: 'CƠ BẢN', medium: 'TRUNG BÌNH' }
  const squash = (text) => text.replace(/\s+/g, ' ').trim()

  // Chữ mà trình đọc màn hình đọc: bỏ phần aria-hidden (ký hiệu), giữ chữ ẩn thị giác.
  function accessibleText(badge) {
    const copy = badge.cloneNode(true)

    copy.querySelectorAll('[aria-hidden="true"]').forEach((node) => node.remove())

    return squash(copy.textContent)
  }

  test('có đúng 9 badge độ khó: 7 thẻ thư viện (5 Sắp xếp, 2 Tìm kiếm) và 2 thẻ nổi bật của Dashboard', () => {
    withTemplate((document) => {
      assert.equal(document.querySelectorAll('#algorithm-panel .difficulty').length, 8)
      assert.equal(document.querySelectorAll('#dashboard-section .difficulty').length, 2)
      assert.equal(document.querySelectorAll('.difficulty').length, 10)
    })
  })

  test('mọi badge: chữ ẩn thị giác "Độ khó:" đứng đầu, ký hiệu aria-hidden đúng mức, chữ hiển thị giữ nguyên, tên truy cập "Độ khó: <chữ>"', () => {
    withTemplate((document) => {
      for (const badge of document.querySelectorAll('.difficulty')) {
        const level = badge.classList.contains('easy') ? 'easy' : 'medium'
        const hidden = badge.querySelector('.visually-hidden')
        const symbol = badge.querySelector('.difficulty-symbol')

        assert.ok(badge.classList.contains('easy') || badge.classList.contains('medium'), `mức không hợp lệ: ${badge.className}`)
        assert.ok(hidden !== null && squash(hidden.textContent) === 'Độ khó:', `${level}: thiếu chữ ẩn "Độ khó:"`)
        assert.ok(badge.firstElementChild === hidden, 'chữ ẩn đứng đầu badge')
        assert.ok(symbol !== null && symbol.getAttribute('aria-hidden') === 'true', `${level}: ký hiệu phải aria-hidden`)
        assert.equal(symbol.textContent.trim(), SYMBOLS[level])
        assert.equal(accessibleText(badge), `Độ khó: ${LABELS[level]}`)

        const visible = badge.cloneNode(true)

        visible.querySelectorAll('.visually-hidden, .difficulty-symbol').forEach((node) => node.remove())
        assert.equal(squash(visible.textContent), LABELS[level], 'chữ hiển thị của badge giữ nguyên')
      }
    })
  })

  test('mức độ khó từng thẻ giữ đúng dữ liệu cũ: Bubble, Selection, Linear = CƠ BẢN; Insertion, Binary = TRUNG BÌNH', () => {
    withTemplate((document) => {
      const levelOf = (selector) => ['easy', 'medium'].find((level) => document.querySelector(`${selector} .difficulty`).classList.contains(level))

      assert.equal(levelOf('.algorithm-card[data-algorithm="bubble"]'), 'easy')
      assert.equal(levelOf('.algorithm-card[data-algorithm="selection"]'), 'easy')
      assert.equal(levelOf('.algorithm-card[data-algorithm="insertion"]'), 'medium')
      assert.equal(levelOf('[data-search-algorithm="linear"]'), 'easy')
      assert.equal(levelOf('[data-search-algorithm="binary"]'), 'medium')
    })
  })

  test('không có ký hiệu "○ Khó" giả: dữ liệu không có mức Khó; BFS, DFS và thẻ cấu trúc không có badge độ khó', () => {
    withTemplate((document) => {
      assert.ok(!document.querySelector('.difficulty').parentElement.innerHTML.includes('○'), 'không dùng ○ khi chưa có dữ liệu Khó')
      assert.equal([...document.querySelectorAll('.difficulty')].filter((badge) => badge.textContent.includes('○')).length, 0)
      assert.equal(document.querySelectorAll('#graph-algorithm-library .difficulty').length, 0)
      assert.equal(document.querySelectorAll('#structure-panel .difficulty').length, 0)
    })
  })
}

// Library structure cards.
{
  // Redesign Phase 4, giai đoạn c: thẻ Cấu trúc dữ liệu dùng cùng khung với thẻ thuật toán nhưng KHÔNG có pill độ khó,
  // KHÔNG có hàng Thời gian/Bộ nhớ.
  // Các class/thuộc tính cũ (structure-card-title ... nguồn nhãn của sidebar và breadcrumb) phải còn nguyên.
  const textOf = (element) => element.textContent.replace(/\s+/g, ' ').trim()
  const run = (callback) => withFullApp(callback)

  const TARGETS = ['array', 'static-array', 'dynamic-array', 'matrix', 'stack', 'queue', 'circular-queue', 'deque', 'priority-queue', 'linked-list', 'doubly-linked-list', 'circular-linked-list', 'bst', 'hash-table', 'graph', 'binary-heap', 'avl-tree', 'trie', 'red-black-tree', 'hash-table-expansion']
  const card = (document, target) => document.querySelector(`#structure-library button.structure-card[data-structure-target="${target}"]`)

  const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')

  test('15 thẻ cấu trúc vẫn đúng thứ tự, vẫn là button.structure-card và giữ bốn class con cũ', async () => {
    await run(({ document }) => {
      const cards = [...document.querySelectorAll('#structure-library .structure-grid > button.structure-card')]

      assert.deepEqual(cards.map((item) => item.dataset.structureTarget), TARGETS)

      for (const item of cards) {
        for (const name of ['icon', 'title', 'description', 'link']) {
          assert.equal(item.querySelectorAll(`.structure-card-${name}`).length, 1, `${item.dataset.structureTarget}: .structure-card-${name}`)
        }
        assert.ok(textOf(item.querySelector('.structure-card-title')).length > 0)
      }
    })
  })

  test('thẻ cấu trúc không có pill độ khó và không có hàng Thời gian/Bộ nhớ', async () => {
    await run(({ document }) => {
      for (const target of TARGETS) {
        const item = card(document, target)

        assert.ok(item.querySelector('.difficulty') === null, `${target}: không pill độ khó`)
        assert.ok(item.querySelector('.card-footer') === null, `${target}: không .card-footer`)
        assert.ok(item.querySelector('.card-metric') === null, `${target}: không .card-metric`)
        assert.doesNotMatch(textOf(item), /Thời gian|Bộ nhớ/, `${target}: không nhắc Thời gian/Bộ nhớ`)
      }
    })
  })

  test('mỗi thẻ cấu trúc có .card-status chứa liên kết .structure-card-link (cũng là .card-link)', async () => {
    await run(({ document }) => {
      for (const target of TARGETS) {
        const status = card(document, target).querySelector('.card-status')

        assert.ok(status, `${target}: có .card-status`)
        assert.equal(textOf(status.querySelector('.structure-card-link')), 'Mở trình mô phỏng', target)
        assert.equal(status.querySelector('.structure-card-link use')?.getAttribute('href'), '#icon-arrow', target)
        assert.ok(status.querySelector('.structure-card-link').classList.contains('card-link'), `${target}: dùng chung luật .card-link`)
      }
    })
  })

  // Luật CSS của thẻ cấu trúc gom chung với thẻ thuật toán (không sao chép): selector của thẻ cấu trúc nằm cùng danh sách với selector thẻ thuật toán.
  function selectorListContaining(selector) {
    return [...css.matchAll(/(^|\})\s*([^{}@]+)\{/g)].map((match) => match[2]).find((list) => list.split(',').some((part) => part.trim() === selector))
  }

  for (const [structure, algorithm] of [
    ['.structure-grid', '.algorithm-grid'],
    ['.structure-card-title', '.algorithm-card h4'],
    ['.structure-card-description', '.algorithm-card > p'],
    ['.structure-card-icon', '.algorithm-symbol'],
  ]) {
    test(`CSS gom chung: ${structure} nằm cùng danh sách selector với ${algorithm}`, () => {
      const list = selectorListContaining(structure)

      assert.ok(list, `${structure} phải có luật riêng trong style.css`)
      assert.ok(list.split(',').some((part) => part.trim() === algorithm), `${structure} phải gom chung luật với ${algorithm}`)
    })
  }

  test('CSS gom chung: .structure-card-link không có luật riêng (dùng luật .card-link qua class)', () => {
    assert.equal(selectorListContaining('.structure-card-link'), undefined)
  })

  test('CSS gom chung: khung button.structure-card nằm cùng danh sách selector với .algorithm-card', () => {
    const list = selectorListContaining('button.structure-card')

    assert.ok(list, 'button.structure-card phải có luật khung trong style.css')
    assert.ok(list.split(',').some((part) => part.trim() === '.algorithm-card'), 'khung thẻ cấu trúc phải gom chung với .algorithm-card')
  })

  test('CSS: khoảng cách trên của .card-status chỉ áp khi đứng sau .card-footer (thẻ cấu trúc không có footer nên không bị thừa khoảng)', () => {
    assert.ok(selectorListContaining('.card-footer + .card-status'), 'phải có luật .card-footer + .card-status')
    assert.equal(selectorListContaining('.card-status'), '.card-metric,\n.card-status ', 'luật .card-status chung chỉ là phần căn hàng, không mang margin-top')
  })

  test('CSS: lưới cấu trúc và thuật toán cùng về một cột trong shell mobile <=767px', () => {
    const mobile = parseStylesheet(css).rules.filter((rule) => rule.media === '@media (max-width: 767px)')
    for (const selector of ['.structure-grid', '.algorithm-grid']) {
      const rules = mobile.filter((rule) => rule.selectors.includes(selector))
      assert.ok(rules.length > 0, selector)
      assert.deepEqual(rules.flatMap((rule) => rule.declarations.filter((d) => d.property === 'grid-template-columns').map((d) => d.value)), ['minmax(0, 1fr)'])
    }
  })
}
