import test from 'node:test'
import { afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'
import { readFile } from 'node:fs/promises'
import * as bfsView from '../src/graph-bfs-view.js'
import { buildGraph, listVertices } from '../src/structures/graph.js'
import { generateGraphBfsSteps } from '../src/algorithms/graphBfs.js'
import * as dfsView from '../src/graph-dfs-view.js'
import { generateGraphDfsSteps } from '../src/algorithms/graphDfs.js'

// Graph bfs view.
{
  // Mẫu vô hướng: A–B, A–C, B–C, C–D, E–F, G cô lập. Bước BFS danh sách từ A (xem tests/graph-bfs.test.js):
  // 4 enqueue B, 6 enqueue C (hàng đợi B, C), 7 dequeue B, 8 đọc A trong Adj[B], 9 đọc C trong Adj[B], 17 kết thúc.
  const SAMPLE_PAIRS = [[0, 1], [0, 2], [1, 2], [2, 3], [4, 5]]
  const sample = () => buildGraph(false, 7, SAMPLE_PAIRS)
  const idOf = (graph, label) => listVertices(graph).find((vertex) => vertex.label === label).id
  const labelsOf = (graph, ids) => [...ids].map((id) => graph.vertices[id].label)
  const bfsFromA = (representation) => {
    const graph = sample()
    return { graph, steps: generateGraphBfsSteps(graph, idOf(graph, 'A'), representation) }
  }

  // Cửa sổ happy-dom chỉ được giải phóng khi close() (abort() không giải phóng DOM): đóng sau mỗi test.
  const openWindows = []
  afterEach(() => Promise.all(openWindows.splice(0).map((window) => window.happyDOM.close())))

  function createDocument() {
    const window = new Window()
    openWindows.push(window)
    return { window, document: window.document }
  }

  test('graph-bfs-view.js không import ngược src/graph.js (tránh vòng import)', async () => {
    const source = await readFile(new URL('../src/graph-bfs-view.js', import.meta.url), 'utf8')
    const imports = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1])

    assert.ok(imports.length > 0)
    assert.ok(!imports.some((path) => /(^|\/)graph\.js$/.test(path) && !path.includes('structures/')), imports.join(', '))
  })

  test('formatDistance: null là "—", số giữ nguyên', () => {
    assert.equal(bfsView.formatDistance(null), '—')
    assert.equal(bfsView.formatDistance(undefined), '—')
    assert.equal(bfsView.formatDistance(0), '0')
    assert.equal(bfsView.formatDistance(2), '2')
  })

  test('bfsVertexMarks giữa chừng (dequeue B): đã xử lý A; u = B chưa có ✓; hàng đợi C; nhãn s·0, d=1', () => {
    const { graph, steps } = bfsFromA('list')
    const marks = bfsView.bfsVertexMarks(steps[7])

    assert.deepEqual(labelsOf(graph, marks.doneIds), ['A'])
    assert.deepEqual(labelsOf(graph, marks.queuedIds), ['C'])
    assert.deepEqual(Object.fromEntries([...marks.badges].map(([id, text]) => [graph.vertices[id].label, text])), {
      A: 's·0', B: 'd=1', C: 'd=1',
    })
  })

  test('bfsVertexMarks bước kết thúc: mọi đỉnh của orderIds đã xử lý, hàng đợi rỗng', () => {
    const { graph, steps } = bfsFromA('list')
    const marks = bfsView.bfsVertexMarks(steps.at(-1))

    assert.deepEqual(labelsOf(graph, marks.doneIds), ['A', 'B', 'C', 'D'])
    assert.equal(marks.queuedIds.size, 0)
    assert.equal(marks.badges.get(idOf(graph, 'D')), 'd=2')
    assert.equal(marks.badges.has(idOf(graph, 'E')), false)
  })

  test('bfsVertexMarks bước 0: chỉ nguồn có nhãn "s"', () => {
    const { graph, steps } = bfsFromA('list')
    const marks = bfsView.bfsVertexMarks(steps[0])

    assert.equal(marks.doneIds.size, 0)
    assert.deepEqual([...marks.badges], [[idOf(graph, 'A'), 's']])
  })

  // Bước BFS có id lạ ở mọi trường tham chiếu: phải bỏ qua, không lỗi.
  function strangeStep() {
    const graph = buildGraph(false, 3, [[0, 1]])
    return {
      graph,
      operation: 'bfs',
      representation: 'list',
      sourceId: 'v1',
      currentVertexId: 'v98',
      currentEdge: { from: 'v1', to: 'v97' },
      matrixCell: { rowId: 'v1', colId: 'v95' },
      visitedIds: ['v1', 'v2', 'v99'],
      frontierIds: ['v2', 'v99'],
      orderIds: ['v1', 'v98'],
      distance: { v1: 0, v2: 1, v99: 3 },
      parentIds: { v1: null, v2: 'v1', v3: 'v96', v99: 'v1' },
      reads: 1,
      finished: true,
      result: { reachable: 9 },
    }
  }

  test('bfsVertexMarks, bfsTreeEdges bỏ qua id lạ', () => {
    const step = strangeStep()
    const marks = bfsView.bfsVertexMarks(step)

    assert.deepEqual([...marks.doneIds], ['v1'])
    assert.deepEqual([...marks.queuedIds], ['v2'])
    assert.deepEqual([...marks.badges.keys()].sort(), ['v1', 'v2'])
    assert.deepEqual(bfsView.bfsTreeEdges(step), [{ from: 'v1', to: 'v2' }])
  })

  test('bfsTreeEdges: cây BFS của Mẫu vô hướng từ A là A–B, A–C, C–D; isBfsTreeEdge khớp cả hai chiều khi vô hướng', () => {
    const { graph, steps } = bfsFromA('list')
    const last = steps.at(-1)
    const tree = bfsView.bfsTreeEdges(last).map(({ from, to }) => `${graph.vertices[from].label}${graph.vertices[to].label}`)
    const [a, b, c] = ['A', 'B', 'C'].map((label) => idOf(graph, label))

    assert.deepEqual(tree.sort(), ['AB', 'AC', 'CD'])
    assert.equal(bfsView.isBfsTreeEdge(last, { from: b, to: a }), true)
    assert.equal(bfsView.isBfsTreeEdge(last, { from: b, to: c }), false)
  })

  test('isBfsTreeEdge có hướng: chỉ khớp đúng chiều parent → con', () => {
    const graph = buildGraph(true, 2, [[0, 1], [1, 0]])
    const [a, b] = listVertices(graph).map((vertex) => vertex.id)
    const last = generateGraphBfsSteps(graph, a, 'list').at(-1)

    assert.equal(bfsView.isBfsTreeEdge(last, { from: a, to: b }), true)
    assert.equal(bfsView.isBfsTreeEdge(last, { from: b, to: a }), false)
  })

  test('bfsListReadState (đọc C trong Adj[B]): hàng A đã đọc hết, B: A đã đọc, C đang đọc; hàng C chưa đọc', () => {
    const { graph, steps } = bfsFromA('list')
    const step = steps[9]
    const state = (owner, index) => bfsView.bfsListReadState(step, idOf(graph, owner), graph.adjacency[idOf(graph, owner)][index], index)

    assert.deepEqual([state('A', 0), state('A', 1)], ['read', 'read'])
    assert.deepEqual([state('B', 0), state('B', 1)], ['read', 'current'])
    assert.deepEqual([state('C', 0), state('C', 1), state('C', 2)], [null, null, null])
    assert.deepEqual([bfsView.bfsListReadState(steps[7], idOf(graph, 'B'), idOf(graph, 'A'), 0)], [null], 'vừa dequeue B: chưa đọc gì')
  })

  test('bfsMatrixReadState (đọc M[B][C]): hàng A đọc hết 7 ô, hàng B đọc 2 ô trước C, ô C đang đọc; biểu diễn danh sách thì không tô', () => {
    const { graph, steps } = bfsFromA('matrix')
    const [, b, c] = ['A', 'B', 'C'].map((label) => idOf(graph, label))
    const step = steps.find((candidate) => candidate.matrixCell?.rowId === b && candidate.matrixCell?.colId === c)
    const ids = listVertices(graph).map((vertex) => vertex.id)
    const row = (label) => ids.map((columnId, index) => bfsView.bfsMatrixReadState(step, idOf(graph, label), columnId, index))

    assert.deepEqual(row('A'), Array(7).fill('read'))
    assert.deepEqual(row('B'), ['read', 'read', 'current', null, null, null, null])
    assert.deepEqual(row('C'), Array(7).fill(null))
    assert.equal(bfsView.bfsListReadState(step, b, ids[0], 0), null)
  })

  test('renderBfsQueue: đầu/cuối có nhãn chữ, aria-label theo thứ tự; hàng rỗng ghi "(rỗng)"; bỏ qua id lạ', () => {
    const { document } = createDocument()
    const list = document.createElement('ol')
    const { steps } = bfsFromA('list')

    bfsView.renderBfsQueue(list, steps[6])
    const items = [...list.querySelectorAll('.graph-bfs-queue-item')]
    assert.deepEqual(items.map((item) => item.querySelector('.graph-bfs-queue-label').textContent), ['B', 'C'])
    assert.deepEqual(items.map((item) => item.querySelector('.graph-bfs-queue-tag')?.textContent ?? null), ['đầu', 'cuối'])
    assert.equal(list.getAttribute('aria-label'), 'Hàng đợi (đầu → cuối): B, C.')

    bfsView.renderBfsQueue(list, steps[2])
    assert.equal(list.querySelector('.graph-bfs-queue-empty').textContent, '(rỗng)')
    assert.equal(list.getAttribute('aria-label'), 'Hàng đợi rỗng.')

    bfsView.renderBfsQueue(list, steps[1])
    assert.equal(list.querySelector('.graph-bfs-queue-tag').textContent, 'đầu · cuối')

    bfsView.renderBfsQueue(list, strangeStep())
    assert.equal(list.querySelectorAll('.graph-bfs-queue-item').length, 1)
  })

  test('renderBfsOrder: thứ tự lấy khỏi hàng đợi (orderIds); u đang xử lý có ▶ và aria-current', () => {
    const { document } = createDocument()
    const list = document.createElement('ol')
    const { steps } = bfsFromA('list')

    bfsView.renderBfsOrder(list, steps[9])
    const items = [...list.querySelectorAll('.graph-bfs-order-item')]
    assert.deepEqual(items.map((item) => item.dataset.label), ['A', 'B'])
    assert.equal(items[1].getAttribute('aria-current'), 'true')
    assert.equal(items[1].querySelector('.graph-entry-marker').textContent, '▶')
    assert.equal(list.getAttribute('aria-label'), 'Đã lấy khỏi hàng đợi (đã xử lý): A, B.')

    bfsView.renderBfsOrder(list, steps[0])
    assert.equal(list.querySelector('.graph-bfs-order-empty').textContent, '(chưa có)')
  })

  test('renderBfsTable: mỗi đỉnh một hàng dist / parent, không tới được là "—"; parent lạ là "—"', () => {
    const { document } = createDocument()
    const table = document.createElement('table')
    const { steps } = bfsFromA('list')
    const rows = () => [...table.querySelectorAll('tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent))

    bfsView.renderBfsTable(table, steps.at(-1))
    assert.deepEqual(rows(), [
      ['A', '0', '—'], ['B', '1', 'A'], ['C', '1', 'A'], ['D', '2', 'C'], ['E', '—', '—'], ['F', '—', '—'], ['G', '—', '—'],
    ])
    assert.ok(table.querySelector('caption').textContent.includes('—'))

    bfsView.renderBfsTable(table, strangeStep())
    assert.deepEqual(rows(), [['A', '0', '—'], ['B', '1', 'A'], ['C', '—', '—']])
  })

  test('formatBfsResult và formatDequeueCount', () => {
    const { steps } = bfsFromA('list')

    assert.equal(bfsView.formatBfsResult(steps[5]), 'Chưa có')
    assert.equal(bfsView.formatBfsResult(steps.at(-1)), 'Tới được 4/7 đỉnh: A, B, C, D')
    assert.equal(bfsView.formatDequeueCount(steps[7]), '2')
    assert.equal(bfsView.formatDequeueCount(steps.at(-1)), '4')
    assert.equal(bfsView.formatDequeueCount({ operation: 'neighbors' }), '—')
  })

  // describeBfsCost theo từng trạng thái hiển thị: bước 0 (chưa đánh dấu đỉnh nào) → "chưa bắt đầu",
  // từ bước 1 trở đi → "đang chạy", bước cuối → kết luận Big-O. Nhánh "đã kết thúc" xét trước nhánh bước 0.
  test('describeBfsCost bước 0: "chưa bắt đầu", không nói "đang chạy" (danh sách kề và ma trận kề)', () => {
    const list = bfsFromA('list').steps
    const matrix = bfsFromA('matrix').steps
    assert.equal(bfsView.describeBfsCost(list[0]), 'BFS từ A chưa bắt đầu (danh sách kề): 0 lần dequeue, đã đọc 0 phần tử.')
    assert.equal(bfsView.describeBfsCost(matrix[0]), 'BFS từ A chưa bắt đầu (ma trận kề): 0 lần dequeue, đã đọc 0 ô.')
  })

  test('describeBfsCost bước 1 (đã đánh dấu nguồn, chưa dequeue): đã bắt đầu nên là "đang chạy"', () => {
    assert.equal(bfsView.describeBfsCost(bfsFromA('list').steps[1]),
      'BFS từ A đang chạy (danh sách kề): đã 0 lần dequeue, đã đọc 0 phần tử.')
    assert.equal(bfsView.describeBfsCost(bfsFromA('matrix').steps[1]),
      'BFS từ A đang chạy (ma trận kề): đã 0 lần dequeue, đã đọc 0 ô.')
  })

  // Bước được dựng tay vì không thể sinh bằng generator: generateGraphBfsSteps gọi validateQuery và ném lỗi
  // "Đỉnh ... không có trong đồ thị." với đồ thị rỗng hoặc nguồn không tồn tại, nên UI không bao giờ có bước như vậy.
  // describeBfsCost là hàm thuần nhận một bước bất kỳ, nên test dựng bước từ bước cuối thật rồi ép về trạng thái rỗng
  // để khóa thứ tự nhánh: "đã kết thúc" phải xét trước "bước 0".
  test('describeBfsCost bước đã kết thúc mà chưa có đỉnh nào (đồ thị rỗng / nguồn lạ): kết luận Big-O, không "chưa bắt đầu"', () => {
    for (const representation of ['list', 'matrix']) {
      const last = bfsFromA(representation).steps.at(-1)
      const empty = { ...last, graph: buildGraph(false, 0, []), sourceId: 'khong-ton-tai', visitedIds: [], orderIds: [], reads: 0 }
      const text = bfsView.describeBfsCost(empty)
      assert.ok(!/chưa bắt đầu|đang chạy/.test(text), `bước đã kết thúc không được ghi trạng thái chạy dở: "${text}"`)
      assert.ok(text.includes(representation === 'list' ? 'O(V + E)' : 'O(V²)'), `phải có kết luận Big-O: "${text}"`)
      assert.ok(text.includes('R = 0 lần dequeue'), `phải ghi R = 0: "${text}"`)
    }
  })
}

// Graph dfs view.
{
  // Mẫu vô hướng: A–B, A–C, B–C, C–D, E–F, G cô lập. Bước DFS danh sách từ A (xem tests/graph-dfs.test.js):
  // 3 gọi DFS(B), 4 vào B, 13 vào D (ngăn xếp A B C D), 15 ra D, 19 ra A (bước cuối).
  // Cây: A–B, A–C, B–D, B–E, C–F, C–G; DFS danh sách từ A: 6 đọc D trong Adj[B], 8 vào D, 10 ra D.
  const SAMPLE_PAIRS = [[0, 1], [0, 2], [1, 2], [2, 3], [4, 5]]
  const TREE_PAIRS = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]]
  const idOf = (graph, label) => listVertices(graph).find((vertex) => vertex.label === label).id
  const labelsOf = (graph, ids) => [...ids].map((id) => graph.vertices[id].label)
  const dfsFromA = (pairs, representation) => {
    const graph = buildGraph(false, 7, pairs)
    return { graph, steps: generateGraphDfsSteps(graph, idOf(graph, 'A'), representation) }
  }

  // Cửa sổ happy-dom chỉ được giải phóng khi close() (abort() không giải phóng DOM): đóng sau mỗi test.
  const openWindows = []
  afterEach(() => Promise.all(openWindows.splice(0).map((window) => window.happyDOM.close())))

  function createDocument() {
    const window = new Window()
    openWindows.push(window)
    return { window, document: window.document }
  }

  test('graph-dfs-view.js không import ngược src/graph.js (tránh vòng import)', async () => {
    const source = await readFile(new URL('../src/graph-dfs-view.js', import.meta.url), 'utf8')
    const imports = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1])

    assert.ok(imports.length > 0)
    assert.ok(!imports.some((path) => /(^|\/)graph\.js$/.test(path) && !path.includes('structures/')), imports.join(', '))
  })

  test('dfsVertexStatus suy từ dữ liệu: chưa thăm / đang mở / đã đóng', () => {
    const { graph, steps } = dfsFromA(SAMPLE_PAIRS, 'list')
    const status = (step, label) => dfsView.dfsVertexStatus(step, idOf(graph, label))

    assert.deepEqual(['A', 'B', 'D'].map((label) => status(steps[13], label)), ['open', 'open', 'open'])
    assert.deepEqual(['D', 'C', 'E'].map((label) => status(steps[15], label)), ['closed', 'open', 'unvisited'])
    assert.equal(dfsView.dfsStatusText.closed, 'đã đóng')
  })

  test('dfsVertexMarks giữa chừng (vào D): A, B, C, D đang mở; chưa đỉnh nào đóng; nhãn mốc s·1/–, 2/–, 3/–, 4/–', () => {
    const { graph, steps } = dfsFromA(SAMPLE_PAIRS, 'list')
    const marks = dfsView.dfsVertexMarks(steps[13])

    assert.deepEqual(labelsOf(graph, marks.openIds), ['A', 'B', 'C', 'D'])
    assert.equal(marks.doneIds.size, 0)
    assert.equal(marks.queuedIds.size, 0)
    assert.deepEqual(Object.fromEntries([...marks.badges].map(([id, text]) => [graph.vertices[id].label, text])), {
      A: 's·1/–', B: '2/–', C: '3/–', D: '4/–',
    })
  })

  test('dfsVertexMarks bước cuối: mọi đỉnh đã thăm đã đóng, không còn đỉnh mở; bước 0 chỉ nguồn có nhãn "s"', () => {
    const { graph, steps } = dfsFromA(SAMPLE_PAIRS, 'list')
    const last = dfsView.dfsVertexMarks(steps.at(-1))

    assert.deepEqual(labelsOf(graph, last.doneIds), ['D', 'C', 'B', 'A'])
    assert.equal(last.openIds.size, 0)
    assert.equal(last.badges.get(idOf(graph, 'A')), 's·1/8')
    assert.equal(last.badges.get(idOf(graph, 'D')), '4/5')
    assert.equal(last.badges.has(idOf(graph, 'E')), false)

    assert.deepEqual([...dfsView.dfsVertexMarks(steps[0]).badges], [[idOf(graph, 'A'), 's']])
  })

  // Bước DFS có id lạ ở mọi trường tham chiếu: phải bỏ qua, không lỗi.
  function strangeStep() {
    const graph = buildGraph(false, 3, [[0, 1]])
    return {
      graph,
      operation: 'dfs',
      representation: 'list',
      sourceId: 'v1',
      currentVertexId: 'v98',
      currentEdge: { from: 'v1', to: 'v97' },
      matrixCell: { rowId: 'v1', colId: 'v95' },
      visitedIds: ['v1', 'v2', 'v99'],
      callStackIds: ['v1', 'v99', 'v2'],
      finishedIds: ['v98'],
      discovery: { v1: 1, v2: 2, v99: 3 },
      finish: { v1: null, v2: null, v99: null },
      parentIds: { v1: null, v2: 'v1', v3: 'v96', v99: 'v1' },
      reads: 1,
      finished: true,
      result: { reachable: 9, maxStackDepth: 9 },
    }
  }

  test('dfsVertexMarks, renderDfsStack, renderDfsOrder, renderDfsTable bỏ qua id lạ', () => {
    const { document } = createDocument()
    const step = strangeStep()
    const marks = dfsView.dfsVertexMarks(step)

    assert.deepEqual([...marks.openIds], ['v1', 'v2'])
    assert.equal(marks.doneIds.size, 0)
    assert.deepEqual([...marks.badges.keys()].sort(), ['v1', 'v2'])

    const stack = document.createElement('ol')
    dfsView.renderDfsStack(stack, step)
    assert.deepEqual([...stack.querySelectorAll('.graph-dfs-stack-item')].map((item) => item.dataset.label), ['B', 'A'])

    const order = document.createElement('ol')
    dfsView.renderDfsOrder(order, step)
    assert.deepEqual([...order.querySelectorAll('.graph-dfs-order-item')].map((item) => item.dataset.label), ['A', 'B'])

    const table = document.createElement('table')
    dfsView.renderDfsTable(table, step)
    assert.deepEqual([...table.querySelectorAll('tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent)), [
      ['A', '1', '—', '—', 'đang mở'], ['B', '2', '—', 'A', 'đang mở'], ['C', '—', '—', '—', 'chưa thăm'],
    ])
  })

  const listRow = (graph, step, owner) => graph.adjacency[idOf(graph, owner)]
    .map((neighborId, index) => dfsView.dfsListReadState(step, idOf(graph, owner), neighborId, index))

  test('dfsListReadState Cây sau khi vào D: A đọc tới và gồm B; B đọc tới và gồm D; D chưa đọc; C chưa đọc', () => {
    const { graph, steps } = dfsFromA(TREE_PAIRS, 'list')
    const step = steps[8]
    assert.equal(step.message.startsWith('Vào DFS(D)'), true)

    assert.deepEqual(listRow(graph, step, 'A'), ['read', null])
    assert.deepEqual(listRow(graph, step, 'B'), ['read', 'read', null])
    assert.deepEqual(listRow(graph, step, 'D'), [null])
    assert.deepEqual(listRow(graph, step, 'C'), [null, null, null])
  })

  test('dfsListReadState Cây khi đọc D trong Adj[B]: B có A đã đọc, D đang đọc; sau khi ra D: D đọc hết, B đọc tới D', () => {
    const { graph, steps } = dfsFromA(TREE_PAIRS, 'list')

    assert.deepEqual(listRow(graph, steps[6], 'B'), ['read', 'current', null])
    assert.deepEqual(listRow(graph, steps[6], 'A'), ['read', null])
    assert.equal(steps[10].message.startsWith('Đọc hết Adj[D]'), true)
    assert.deepEqual(listRow(graph, steps[10], 'D'), ['read'])
    assert.deepEqual(listRow(graph, steps[10], 'B'), ['read', 'read', null])
  })

  test('dfsMatrixReadState Cây sau khi vào D: hàng A đọc tới cột B, hàng B đọc tới cột D; biểu diễn danh sách thì không tô', () => {
    const { graph, steps } = dfsFromA(TREE_PAIRS, 'matrix')
    const step = steps.find((candidate) => candidate.message.startsWith('Vào DFS(D)'))
    const ids = listVertices(graph).map((vertex) => vertex.id)
    const row = (label) => ids.map((columnId, index) => dfsView.dfsMatrixReadState(step, idOf(graph, label), columnId, index))

    assert.deepEqual(row('A'), ['read', 'read', null, null, null, null, null])
    assert.deepEqual(row('B'), ['read', 'read', 'read', 'read', null, null, null])
    assert.deepEqual(row('D'), Array(7).fill(null))
    assert.equal(dfsView.dfsListReadState(step, idOf(graph, 'A'), idOf(graph, 'B'), 0), null)
  })

  test('renderDfsStack: cột dọc đỉnh ở trên, nhãn "đỉnh"/"đáy", ▶ và aria-current ở khung đỉnh; rỗng ghi "(rỗng)"', () => {
    const { document } = createDocument()
    const list = document.createElement('ol')
    const { steps } = dfsFromA(SAMPLE_PAIRS, 'list')

    dfsView.renderDfsStack(list, steps[13])
    const items = [...list.querySelectorAll('.graph-dfs-stack-item')]
    assert.deepEqual(items.map((item) => item.querySelector('.graph-dfs-stack-call').textContent), ['DFS(D)', 'DFS(C)', 'DFS(B)', 'DFS(A)'])
    assert.deepEqual(items.map((item) => item.querySelector('.graph-dfs-stack-time').textContent), ['vào 4', 'vào 3', 'vào 2', 'vào 1'])
    assert.deepEqual(items.map((item) => item.querySelector('.graph-dfs-stack-tag')?.textContent ?? null), ['đỉnh', null, null, 'đáy'])
    assert.equal(items[0].getAttribute('aria-current'), 'true')
    assert.equal(items[0].querySelector('.graph-entry-marker').textContent, '▶')
    assert.equal(items[1].hasAttribute('aria-current'), false)
    assert.equal(list.getAttribute('aria-label'), 'Ngăn xếp gọi (đỉnh → đáy): D, C, B, A.')

    dfsView.renderDfsStack(list, steps[1])
    assert.equal(list.querySelector('.graph-dfs-stack-tag').textContent, 'đỉnh · đáy')

    dfsView.renderDfsStack(list, steps[0])
    assert.equal(list.querySelector('.graph-dfs-stack-empty').textContent, '(rỗng)')
    assert.equal(list.getAttribute('aria-label'), 'Ngăn xếp gọi rỗng.')
  })

  test('renderDfsOrder: thứ tự thăm (visitedIds); đỉnh ngăn xếp có ▶ và aria-current', () => {
    const { document } = createDocument()
    const list = document.createElement('ol')
    const { steps } = dfsFromA(SAMPLE_PAIRS, 'list')

    dfsView.renderDfsOrder(list, steps[15])
    const items = [...list.querySelectorAll('.graph-dfs-order-item')]
    assert.deepEqual(items.map((item) => item.dataset.label), ['A', 'B', 'C', 'D'])
    assert.equal(items[2].getAttribute('aria-current'), 'true')
    assert.equal(list.getAttribute('aria-label'), 'Thứ tự thăm (lúc vào): A, B, C, D.')

    dfsView.renderDfsOrder(list, steps[0])
    assert.equal(list.querySelector('.graph-dfs-order-empty').textContent, '(chưa có)')
  })

  test('renderDfsTable: vào / ra / parent / trạng thái bằng chữ; ở bước "gọi DFS(B)" B còn "chưa thăm" nhưng đã có parent A (chủ ý)', () => {
    const { document } = createDocument()
    const table = document.createElement('table')
    const { steps } = dfsFromA(SAMPLE_PAIRS, 'list')
    const rows = () => [...table.querySelectorAll('tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent))

    dfsView.renderDfsTable(table, steps.at(-1))
    assert.deepEqual(rows(), [
      ['A', '1', '8', '—', 'đã đóng'], ['B', '2', '7', 'A', 'đã đóng'], ['C', '3', '6', 'B', 'đã đóng'], ['D', '4', '5', 'C', 'đã đóng'],
      ['E', '—', '—', '—', 'chưa thăm'], ['F', '—', '—', '—', 'chưa thăm'], ['G', '—', '—', '—', 'chưa thăm'],
    ])
    assert.deepEqual([...table.querySelectorAll('thead th')].map((cell) => cell.textContent), ['Đỉnh', 'vào', 'ra', 'parent', 'trạng thái'])

    dfsView.renderDfsTable(table, steps[3])
    assert.deepEqual(rows()[1], ['B', '—', '—', 'A', 'chưa thăm'])
    dfsView.renderDfsTable(table, steps[4])
    assert.deepEqual(rows()[1], ['B', '2', '—', 'A', 'đang mở'])
    assert.ok(table.querySelector('tbody tr.is-current').dataset.id === idOf(steps[4].graph, 'B'))
  })

  test('dfsMaxDepthSoFar mỗi bước = số khung lớn nhất của ngăn xếp từ bước 0 tới bước đó; bước cuối = result.maxStackDepth', () => {
    for (const pairs of [SAMPLE_PAIRS, TREE_PAIRS]) {
      for (const representation of ['list', 'matrix']) {
        const { steps } = dfsFromA(pairs, representation)
        let maxSoFar = 0
        steps.forEach((step, index) => {
          maxSoFar = Math.max(maxSoFar, step.callStackIds.length)
          assert.equal(dfsView.dfsMaxDepthSoFar(step), maxSoFar, `bước ${index}`)
        })
        assert.equal(dfsView.dfsMaxDepthSoFar(steps.at(-1)), steps.at(-1).result.maxStackDepth)
      }
    }
    assert.equal(dfsView.dfsMaxDepthSoFar(strangeStep()), 2, 'bỏ qua id lạ trong visitedIds và parentIds')
  })

  test('formatCallCount: số lần gọi DFS = số đỉnh đã thăm; thao tác khác "—"', () => {
    const { steps } = dfsFromA(SAMPLE_PAIRS, 'list')
    assert.deepEqual([steps[0], steps[13], steps.at(-1)].map(dfsView.formatCallCount), ['0', '4', '4'])
    assert.equal(dfsView.formatCallCount({ operation: 'bfs' }), '—')
  })

  test('describeDfsCost: null nếu không phải DFS; giữa chừng chỉ ghi số đã đếm; bước cuối kết luận Big-O (có hướng: tổng bậc ra)', () => {
    const { steps } = dfsFromA(TREE_PAIRS, 'list')
    assert.equal(dfsView.describeDfsCost({ operation: 'bfs' }), null)
    assert.equal(dfsView.describeDfsCost(steps[8]), 'DFS từ A đang chạy (danh sách kề): đã 3 lần gọi, đã đọc 3 phần tử, '
      + 'ngăn xếp gọi sâu nhất tới bước này 3 khung.')
    assert.equal(dfsView.describeDfsCost(steps.at(-1)), 'DFS từ A (danh sách kề): R = 7 lần gọi + 12 phần tử đã đọc '
      + '(tổng bậc của 7 đỉnh tới được) → O(V + E). Ngăn xếp gọi sâu nhất 3 khung (tối đa V = 7) → bộ nhớ phụ O(V).')

    const directed = buildGraph(true, 7, TREE_PAIRS)
    const last = generateGraphDfsSteps(directed, idOf(directed, 'A'), 'matrix').at(-1)
    assert.equal(dfsView.describeDfsCost(last), 'DFS từ A (ma trận kề): R = 7 lần gọi + 49 ô đã đọc = R·V = 7·7 '
      + '(tối đa V² = 49) → O(V²). Ngăn xếp gọi sâu nhất 3 khung (tối đa V = 7) → bộ nhớ phụ O(V).')
    const directedList = generateGraphDfsSteps(directed, idOf(directed, 'A'), 'list').at(-1)
    assert.match(dfsView.describeDfsCost(directedList), /R = 7 lần gọi \+ 6 phần tử đã đọc \(tổng bậc ra của 7 đỉnh tới được\)/)
  })

  test('formatDfsResult', () => {
    const { steps } = dfsFromA(SAMPLE_PAIRS, 'list')

    assert.equal(dfsView.formatDfsResult(steps[5]), 'Chưa có')
    assert.equal(dfsView.formatDfsResult(steps.at(-1)), 'Tới được 4/7 đỉnh: A, B, C, D')
  })

  // describeDfsCost theo từng trạng thái hiển thị: bước 0 → "chưa bắt đầu", từ bước 1 → "đang chạy", bước cuối → Big-O.
  // Nhánh "đã kết thúc" xét trước nhánh bước 0.
  test('describeDfsCost bước 0: "chưa bắt đầu", không nói "đang chạy" (danh sách kề và ma trận kề)', () => {
    const list = dfsFromA(SAMPLE_PAIRS, 'list').steps
    const matrix = dfsFromA(SAMPLE_PAIRS, 'matrix').steps
    assert.equal(dfsView.describeDfsCost(list[0]),
      'DFS từ A chưa bắt đầu (danh sách kề): 0 lần gọi, đã đọc 0 phần tử, ngăn xếp gọi chưa có khung nào.')
    assert.equal(dfsView.describeDfsCost(matrix[0]),
      'DFS từ A chưa bắt đầu (ma trận kề): 0 lần gọi, đã đọc 0 ô, ngăn xếp gọi chưa có khung nào.')
  })

  test('describeDfsCost bước 1 (đã vào nguồn): đã bắt đầu nên là "đang chạy"', () => {
    assert.equal(dfsView.describeDfsCost(dfsFromA(SAMPLE_PAIRS, 'list').steps[1]),
      'DFS từ A đang chạy (danh sách kề): đã 1 lần gọi, đã đọc 0 phần tử, ngăn xếp gọi sâu nhất tới bước này 1 khung.')
    assert.equal(dfsView.describeDfsCost(dfsFromA(SAMPLE_PAIRS, 'matrix').steps[1]),
      'DFS từ A đang chạy (ma trận kề): đã 1 lần gọi, đã đọc 0 ô, ngăn xếp gọi sâu nhất tới bước này 1 khung.')
  })

  // Bước được dựng tay vì không thể sinh bằng generator: generateGraphDfsSteps gọi validateQuery và ném lỗi
  // "Đỉnh ... không có trong đồ thị." với đồ thị rỗng hoặc nguồn không tồn tại, nên UI không bao giờ có bước như vậy.
  // describeDfsCost là hàm thuần nhận một bước bất kỳ, nên test dựng bước từ bước cuối thật rồi ép về trạng thái rỗng
  // để khóa thứ tự nhánh: "đã kết thúc" phải xét trước "bước 0".
  test('describeDfsCost bước đã kết thúc mà chưa có đỉnh nào (đồ thị rỗng / nguồn lạ): kết luận Big-O, không "chưa bắt đầu"', () => {
    for (const representation of ['list', 'matrix']) {
      const last = dfsFromA(SAMPLE_PAIRS, representation).steps.at(-1)
      const empty = { ...last, graph: buildGraph(false, 0, []), sourceId: 'khong-ton-tai', visitedIds: [], parentIds: {}, reads: 0 }
      const text = dfsView.describeDfsCost(empty)
      assert.ok(!/chưa bắt đầu|đang chạy/.test(text), `bước đã kết thúc không được ghi trạng thái chạy dở: "${text}"`)
      assert.ok(text.includes(representation === 'list' ? 'O(V + E)' : 'O(V²)'), `phải có kết luận Big-O: "${text}"`)
      assert.ok(text.includes('R = 0 lần gọi'), `phải ghi R = 0: "${text}"`)
    }
  })
}
