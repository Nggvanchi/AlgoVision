import test from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'
import { readFile } from 'node:fs/promises'
import { initNavigation } from '../src/navigation.js'
import { generateBubbleSortSteps } from '../src/algorithms/bubbleSort.js'
import { buildGraph, countEdges, listVertices } from '../src/structures/graph.js'
import { buildHashTable, hashIndex } from '../src/structures/hashTable.js'
import { graphLearning } from '../src/graph.js'
import { readStyle, parseStylesheet } from './helpers/css-tokens.js'

// Dashboard copy.
{
  const template = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')

  // Tên hiển thị của 15 cấu trúc dữ liệu: lấy từ thẻ thư viện (structure-card-title), không gõ tay hai nơi.
  function withTemplate(run) {
    const window = new Window()
    try {
      window.document.body.innerHTML = template
      run(window.document)
    } finally {
      window.happyDOM.close()
    }
  }

  const normalize = (text) => text.replace(/\s+/g, ' ').trim()

  // R4: thẻ "Cấu trúc dữ liệu" (mô tả liệt kê tên) được thay bằng nhóm chip "Truy cập nhanh": mỗi cấu trúc một chip.
  test('nhóm chip "Cấu trúc dữ liệu" trên Tổng quan có đủ mọi cấu trúc của thư viện', () => {
    withTemplate((document) => {
      const library = [...document.querySelectorAll('#structure-library .structure-card-title')]
        .map((title) => normalize(title.textContent))
      assert.deepEqual(library, [
        'Array (Legacy)', 'Static Array', 'Dynamic Array', 'Matrix', 'Stack', 'Queue', 'Circular Queue', 'Deque', 'Priority Queue', 'Linked List', 'Doubly Linked List', 'Circular Singly Linked List', 'Binary Search Tree', 'Hash Table', 'Graph', 'Binary Heap', 'AVL Tree', 'Trie', 'Red-Black Tree', 'Hash Table mở rộng',
      ], 'thư viện cấu trúc phải có đúng 20 thẻ theo thứ tự này')

      const chips = [...document.querySelectorAll('#dashboard-section .dashboard-quick-structures .dashboard-chip')].map((chip) => normalize(chip.textContent))
      for (const name of library) {
        assert.ok(chips.includes(name), `nhóm chip cấu trúc thiếu "${name}": ${chips.join(', ')}`)
      }
      assert.equal(chips.length, library.length, 'số chip phải bằng số thẻ thư viện')
    })
  })
}

// Dashboard featured.
{
  // Dashboard Bento và Truy cập nhanh. Chữ, độ khó và Big-O của card lấy ĐÚNG từ thẻ thư viện / mô tả thuật toán
  // trong app (quy tắc sản phẩm: không số giả, Big-O khớp implementation); chip khớp 15 cấu trúc của thư viện.

  const template = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')
  const normalize = (text) => text.replace(/\s+/g, ' ').trim()

  function withDashboard(run) {
    const window = new Window()
    const { document } = window

    try {
      document.body.innerHTML = template
      run(document, document.querySelector('#dashboard-section'))
    } finally {
      window.happyDOM.close()
    }
  }

  const cardParts = (card) => ({
    difficulty: card.querySelector('.difficulty') ? normalize(card.querySelector('.difficulty').textContent) : null,
    metrics: [...card.querySelectorAll('.card-metric')].map((metric) => `${normalize(metric.querySelector('span').textContent)} ${normalize(metric.querySelector('code').textContent)}`),
  })

  test('Bento có đúng 5 nút theo thứ tự các nhóm và Binary Search nằm trong Truy cập nhanh', () => {
    withDashboard((document, dashboard) => {
      const cards = [...dashboard.querySelectorAll('.dashboard-card')]

      assert.deepEqual(cards.map((card) => card.tagName), Array(5).fill('BUTTON'))
      assert.ok(cards.every((card) => card.type === 'button'))
      assert.deepEqual(cards.map((card) => card.dataset.dashboardOpen), ['sorting:bubble', 'structure:graph:bfs', 'structure:array', 'structure:bst', 'structure:hash-table'])
      const quickSearch = dashboard.querySelector('.dashboard-quick [data-dashboard-open="searching:binary"]')
      assert.ok(quickSearch !== null && quickSearch.tagName === 'BUTTON' && quickSearch.type === 'button')
      const libraryLink = dashboard.querySelector('.dashboard-text-link[data-dashboard-target="algorithms"]')
      assert.equal(libraryLink.textContent, 'Tất cả chủ đề')
    })
  })

  for (const [open, librarySelector] of [['sorting:bubble', '.algorithm-card[data-algorithm="bubble"]'], ['searching:binary', '[data-search-algorithm="binary"]']]) {
    test(`card ${open}: tên, mô tả, độ khó và Big-O trùng thẻ thư viện`, () => {
      withDashboard((document, dashboard) => {
        const card = dashboard.querySelector(`.dashboard-content [data-dashboard-open="${open}"], .dashboard-quick [data-dashboard-open="${open}"]`)
        const library = document.querySelector(librarySelector)

        assert.ok(card !== null && library !== null, 'thiếu card hoặc thẻ thư viện')
        assert.equal(normalize(card.querySelector('.dashboard-card-title').textContent), normalize(library.querySelector('h4').textContent))
        assert.equal(normalize(card.querySelector('.dashboard-card-description').textContent), normalize(library.querySelector('p').textContent))
        assert.deepEqual(cardParts(card), cardParts(library))
        assert.ok(cardParts(card).metrics.length === 2, 'phải có đúng 2 chỉ số: thời gian và bộ nhớ')
      })
    })
  }

  test('card BFS: không có badge độ khó (app không xếp độ khó cho BFS), Big-O khớp mô tả BFS trong app', () => {
    withDashboard((document, dashboard) => {
      const card = dashboard.querySelector('.dashboard-card[data-dashboard-open="structure:graph:bfs"]')
      const { advantages, disadvantages } = graphLearning.bfs.list
      const [time, memory] = cardParts(card).metrics

      assert.equal(cardParts(card).difficulty, null)
      assert.equal(time, 'Thời gian (danh sách kề) O(V + E)', 'ma trận kề là O(V²) (src/graph.js), nên nhãn phải nói rõ biểu diễn')
      assert.equal(memory, 'Bộ nhớ O(V)')
      assert.ok(advantages.includes('O(V + E)'), 'mô tả BFS trong app phải nêu O(V + E)')
      assert.ok(disadvantages.includes('O(V)'), 'mô tả BFS trong app phải nêu O(V) bộ nhớ')
      assert.equal(normalize(card.querySelector('.dashboard-card-kind').textContent), 'Đồ thị')
      assert.equal(normalize(card.querySelector('.dashboard-card-description').textContent),
        'Duyệt theo từng lớp từ đỉnh nguồn bằng hàng đợi, tìm đường đi ngắn nhất theo số cạnh trên đồ thị không trọng số.')
    })
  })

  test('mỗi card hiển thị kiểu (Sắp xếp / Đồ thị / Cấu trúc tuyến tính / Cây tìm kiếm / Bảng băm) và có mô tả', () => {
    withDashboard((document, dashboard) => {
      const kinds = [...dashboard.querySelectorAll('.dashboard-card')].map((card) => normalize(card.querySelector('.dashboard-card-kind').textContent))

      assert.deepEqual(kinds, ['Sắp xếp', 'Đồ thị', 'Cấu trúc tuyến tính', 'Cây tìm kiếm', 'Bảng băm'])

      for (const card of dashboard.querySelectorAll('.dashboard-card')) {
        assert.ok(normalize(card.querySelector('.dashboard-card-description').textContent).length > 20)
      }
    })
  })

  test('thứ tự tiêu đề: h2 hero, rồi h3 "Chọn một không gian học" và "Truy cập nhanh", h4 hai nhóm chip; không còn thẻ "Sẽ phát triển"', () => {
    withDashboard((document, dashboard) => {
      const headings = [...dashboard.querySelectorAll('h2, h3, h4')].map((heading) => `${heading.tagName} ${normalize(heading.textContent)}`)

      assert.deepEqual(headings, [
        'H2 Nhìn thấy dữ liệu chuyển động.',
        'H3 Chọn một không gian học',
        'H3 Truy cập nhanh',
        'H4 Cấu trúc dữ liệu',
        'H4 Giải thuật',
        'H3 Lộ trình học đề xuất',
      ])
      assert.ok(!/Sẽ phát triển/.test(dashboard.textContent), 'Dashboard không còn thẻ "Sẽ phát triển"')
      assert.ok(dashboard.querySelector('.dashboard-card-upcoming') === null)
      assert.ok(!/\[Tên|Xin chào/.test(dashboard.textContent), 'không có lời chào với tên giả')
    })
  })

  test('Truy cập nhanh: 15 chip cấu trúc khớp 15 thẻ thư viện (tên, thứ tự, đích), 4 chip giải thuật; không "Đệ quy"', () => {
    withDashboard((document, dashboard) => {
      const library = [...document.querySelectorAll('#structure-library [data-structure-target]')]
      const chips = [...dashboard.querySelectorAll('.dashboard-quick-structures .dashboard-chip')]

      assert.equal(library.length, 20)
      assert.deepEqual(chips.map((chip) => normalize(chip.textContent)), library.map((card) => normalize(card.querySelector('.structure-card-title').textContent)))
      assert.deepEqual(chips.map((chip) => chip.dataset.dashboardOpen), library.map((card) => `structure:${card.dataset.structureTarget}`))

      const algorithms = [...dashboard.querySelectorAll('.dashboard-quick-algorithms .dashboard-chip')]

      assert.deepEqual(algorithms.map((chip) => [normalize(chip.textContent), chip.dataset.dashboardTarget ?? chip.dataset.dashboardOpen]), [['Sắp xếp', 'sorting'], ['Tìm kiếm', 'searching'], ['Merge Sort', 'sorting:merge'], ['Quick Sort', 'sorting:quick'], ['Heap Sort', 'sorting:heap'], ['Counting Sort', 'sorting:counting'], ['Radix Sort', 'sorting:radix'], ['Shell Sort', 'sorting:shell'], ['Jump Search', 'searching:jump'], ['Interpolation Search', 'searching:interpolation'], ['Exponential Search', 'searching:exponential'], ['Dijkstra', 'weighted:dijkstra'], ['Prim', 'weighted:prim'], ['Kruskal', 'weighted:kruskal'], ['Topological Sort', 'weighted:topological-sort'], ['Bellman-Ford', 'weighted:bellman-ford'], ['Floyd-Warshall', 'weighted:floyd-warshall']])
      assert.ok(!/Đệ quy/.test(dashboard.textContent))
      assert.ok(chips.every((chip) => chip.tagName === 'BUTTON' && chip.type === 'button'))
    })
  })

  test('mọi nút/thẻ data-dashboard-open trên Dashboard mở đúng MỘT màn chi tiết với topic tương ứng', () => {
    const expectedPage = { sorting: 'sorting', searching: 'searching', structure: 'structures', weighted: 'algorithms' }

    withDashboard((document, dashboard) => {
      initNavigation(document)

      const openers = [...dashboard.querySelectorAll('[data-dashboard-open]')]

      assert.equal(openers.length, 1 + 5 + 20 + 15 + 1 + 3, 'Hero, Bento, chip cấu trúc và AV2, Binary Search và lộ trình')
      const targets = [...dashboard.querySelectorAll('[data-dashboard-target]')]
      assert.deepEqual(targets.map((element) => element.dataset.dashboardTarget), ['algorithms', 'algorithms', 'sorting', 'searching'])

      for (const opener of openers) {
        const [kind, name] = opener.dataset.dashboardOpen.split(':')
        const log = []
        const listener = (event) => log.push({ ...event.detail })

        document.addEventListener('algovision:viewchange', listener)
        opener.click()
        document.removeEventListener('algovision:viewchange', listener)

        assert.deepEqual(log, [{ page: expectedPage[kind], topic: `${kind}:${name}` }], opener.dataset.dashboardOpen)
        if (opener.dataset.dashboardOpen === 'structure:graph:bfs') {
          assert.equal(document.querySelector('#graph-operation').value, 'bfs')
        }
        document.querySelector('.nav-item[data-page="dashboard"]').click()
      }
      for (const target of targets) {
        const log = []
        const listener = (event) => log.push({ ...event.detail })
        document.addEventListener('algovision:viewchange', listener)
        target.click()
        document.removeEventListener('algovision:viewchange', listener)
        assert.deepEqual(log, [{ page: target.dataset.dashboardTarget, topic: null }])
        document.querySelector('.nav-item[data-page="dashboard"]').click()
      }
    })
  })

  test('SVG Bento dùng minh họa tĩnh, đúng hình học và dữ liệu mô hình', () => {
    withDashboard((document, dashboard) => {
      const cards = [...dashboard.querySelectorAll('.dashboard-grid .dashboard-card')]
      assert.equal(cards.length, 5)
      const figures = cards.map((card) => card.querySelector('.bento-diagram'))
      for (const [index, svg] of figures.entries()) {
        assert.ok(svg !== null && svg.namespaceURI === 'http://www.w3.org/2000/svg')
        assert.equal(svg.getAttribute('aria-hidden'), 'true')
        assert.equal(svg.getAttribute('focusable'), 'false')
        assert.ok(cards[index].querySelector('.bento-caption').textContent.startsWith('Minh họa'))
        assert.ok(svg.getAttribute('viewBox').split(/\s+/).length === 4)
        assert.ok(svg.querySelector('animate, animateTransform, script, foreignObject, image, use, [id]') === null)
      }

      const [sorting, graph, linear, tree, hash] = figures
      const numbers = (root) => [...root.querySelectorAll('text')].map((value) => Number(value.textContent))
      const steps = generateBubbleSortSteps([5, 3, 8, 1, 6, 2])
      assert.equal(steps.length, 31)
      assert.deepEqual(numbers(sorting), steps[2].array)
      const bars = [...sorting.querySelectorAll('rect')]
      assert.deepEqual(bars.map((bar) => Number(bar.getAttribute('height')) / 8), steps[2].array)
      assert.deepEqual(bars.flatMap((bar, index) => bar.hasAttribute('stroke-dasharray') ? [index] : []), steps[2].swapped)

      const vertices = [...graph.querySelectorAll('circle')]
      const points = vertices.map((vertex) => [vertex.getAttribute('cx'), vertex.getAttribute('cy')].join(','))
      assert.equal(points.length, 4)
      assert.equal(new Set(points).size, 4)
      const edges = [...graph.querySelectorAll('line')].map((line) => ['1', '2'].map((end) =>
        points.indexOf([line.getAttribute(`x${end}`), line.getAttribute(`y${end}`)].join(','))))
      assert.equal(edges.length, 5)
      assert.ok(edges.every(([from, to]) => from >= 0 && to >= 0 && from !== to))
      assert.equal(countEdges(buildGraph(false, points.length, edges)), 5, 'không tự nối, không cạnh trùng')
      assert.deepEqual([...graph.querySelectorAll('text')].map((label) => label.textContent),
        listVertices(buildGraph(false, 4, [])).map((vertex) => vertex.label))

      assert.deepEqual(numbers(linear), [10, 20, 30, 40])
      assert.equal(linear.querySelectorAll('rect').length, 4)
      const [root, left, right] = numbers(tree)
      assert.deepEqual([root, left, right], [50, 30, 70])
      assert.equal(tree.querySelectorAll('circle').length, 3)
      assert.equal(tree.querySelectorAll('line').length, 2)
      assert.ok(left < root && root < right)

      const bucketKeys = numbers(hash)
      assert.deepEqual(bucketKeys, [2, 7, 12])
      assert.deepEqual(bucketKeys.slice(1).map((key) => hashIndex(key, 5)), [2, 2])
      assert.deepEqual(buildHashTable(5, bucketKeys.slice(1)).buckets[2].map(({ key }) => key), [7, 12])
      assert.match(cards[4].textContent, /h\(k\) = k mod 5.*nối chuỗi/si)
    })
  })

  // CSS (happy-dom không tính CSS nên đọc thẳng src/style.css)
  const sheet = parseStylesheet(readStyle())

  function lastValue(selector, property, media = null) {
    return sheet.rules.filter((rule) => rule.media === media && rule.selectors.includes(selector))
      .flatMap((rule) => rule.declarations.filter((declaration) => declaration.property === property).map((declaration) => declaration.value)).at(-1)
  }

  test('chip cao tối thiểu 44px (Spec mục 13); lưới Bento qua ba mốc; nhóm giải thuật ẩn trên mobile', () => {
    assert.equal(lastValue('.dashboard-chip', 'min-height'), '44px')
    assert.equal(lastValue('.dashboard-chip', 'border'), '1px solid var(--border-control)', 'viền điều khiển dùng --border-control (3:1), không dùng --av-border-strong (1,41:1), quyết định 12')
    assert.equal(lastValue('.dashboard-text-link', 'min-height'), '44px', 'liên kết "Tất cả chủ đề" cũng là vùng chạm >= 44px')
    assert.equal(lastValue('.dashboard-grid', 'grid-template-columns'), 'repeat(3, minmax(0, 1fr))')
    assert.equal(lastValue('.dashboard-grid', 'grid-template-columns', '@media (max-width: 767px)'), 'repeat(2, minmax(0, 1fr))')
    assert.equal(lastValue('.dashboard-grid', 'grid-template-columns', '@media (max-width: 440px)'), 'minmax(0, 1fr)')
    assert.equal(lastValue('.dashboard-grid', 'grid-template-columns', '@media (max-width: 900px)'), undefined)
    assert.equal(lastValue('.dashboard-card', 'min-width'), '0')
    assert.equal(lastValue('.dashboard-card', 'overflow-wrap'), 'anywhere')
    assert.equal(lastValue('.dashboard-quick-algorithms', 'display', '@media (max-width: 700px)'), 'none')
  })
}

// Dashboard open.
{
  // R4: data-dashboard-open="<loại>:<tên>[:<thao tác>]" mở thẳng một màn chi tiết từ Dashboard.
  // Test tự thêm nút thử vào DOM (không phụ thuộc bố cục Dashboard) rồi kiểm hành vi của navigation.js.

  const template = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')

  async function withDashboard(run) {
    const window = new Window()
    const { document } = window
    try {
      document.body.innerHTML = template
      const dashboard = document.querySelector('#dashboard-section')
      const openers = new Map([...CASES.map(([spec]) => spec), 'structure:graph'].map(spec => {
        const opener = document.createElement('button')
        opener.dataset.dashboardOpen = spec
        dashboard.append(opener)
        return [spec, opener]
      }))
      initNavigation(document)
      const log = []
      document.addEventListener('algovision:viewchange', (event) => log.push({ ...event.detail }))
      run({ document, openers, log })
    } finally {
      await window.happyDOM.close()
    }
  }

  const CASES = [
    ['sorting:bubble', { page: 'sorting', topic: 'sorting:bubble' }],
    ['sorting:insertion', { page: 'sorting', topic: 'sorting:insertion' }],
    ['searching:binary', { page: 'searching', topic: 'searching:binary' }],
    ['searching:linear', { page: 'searching', topic: 'searching:linear' }],
    ['structure:bst', { page: 'structures', topic: 'structure:bst' }],
    ['structure:linked-list', { page: 'structures', topic: 'structure:linked-list' }],
    ['structure:graph:bfs', { page: 'structures', topic: 'structure:graph' }],
  ]

  test('Dashboard synthetic openers emit exactly one viewchange for each supported route', () => {
    return withDashboard(({ document, openers, log }) => {
      for (const [spec, expected] of CASES) {
        assert.equal(document.querySelector('#dashboard-section').hidden, false, spec)
        log.length = 0
        openers.get(spec).click()
        assert.deepEqual(log, [expected], spec)
        document.querySelector('.nav-item[data-page="dashboard"]').click()
      }
    })
  })

  test('structure:graph:bfs chọn thao tác BFS trong #graph-operation; structure:graph giữ thao tác mặc định', async () => {
    await withDashboard(({ document, openers }) => {
      const changes = []
      document.querySelector('#graph-operation').addEventListener('change', (event) => changes.push(event.target.value))
      openers.get('structure:graph:bfs').click()
      assert.equal(document.querySelector('#graph-operation').value, 'bfs')
      assert.deepEqual(changes, ['bfs'], 'phải phát đúng một sự kiện change để bộ điều khiển Graph cập nhật ô nhập theo thao tác')
    })

    await withDashboard(({ document, openers }) => {
      openers.get('structure:graph').click()
      assert.equal(document.querySelector('#graph-operation').value, 'has-edge')
    })
  })

  test('mở thẳng một chủ đề: màn chi tiết hiện, Dashboard ẩn', () => {
    return withDashboard(({ document, openers }) => {
      openers.get('sorting:bubble').click()
      assert.ok(document.querySelector('#dashboard-section').hidden, 'Dashboard phải ẩn sau khi mở Bubble Sort')
      assert.ok(document.querySelector('#sorting-section')?.hidden === false, 'màn chi tiết Sắp xếp phải hiện')
    })
  })
}
