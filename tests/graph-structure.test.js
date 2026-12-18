import test from 'node:test'
import assert from 'node:assert/strict'
import * as graphModule from '../src/structures/graph.js'
import { addEdge, addVertex, buildGraph, listVertices, removeVertex } from '../src/structures/graph.js'
import { deepFreeze } from './helpers/deep-freeze.js'
import * as layoutModule from '../src/graph-layout.js'

// Graph.
{
  // Preset Mẫu (theo slot): A–B, A–C, B–C, C–D, E–F; G cô lập.
  const SAMPLE_PAIRS = [[0, 1], [0, 2], [1, 2], [2, 3], [4, 5]]

  const build = (directed, vertexCount, pairs) => graphModule.buildGraph(directed, vertexCount, pairs)
  const idOf = (graph, label) => Object.values(graph.vertices).find((vertex) => vertex.label === label).id
  const labelsOf = (graph, ids) => ids.map((id) => graph.vertices[id].label)
  const adjacencyLabels = (graph, label) => labelsOf(graph, graph.adjacency[idOf(graph, label)])

  // Không id nào trong danh sách kề trỏ tới đỉnh không tồn tại; mỗi đỉnh có đúng một danh sách.
  function assertNoDanglingIds(graph) {
    assert.deepEqual(Object.keys(graph.adjacency).sort(), Object.keys(graph.vertices).sort())
    for (const [ownerId, list] of Object.entries(graph.adjacency)) {
      for (const id of list) {
        assert.ok(graph.vertices[id], `Adj[${ownerId}] chứa id treo ${id}`)
      }
    }
  }

  function assertSymmetric(graph) {
    for (const [ownerId, list] of Object.entries(graph.adjacency)) {
      for (const id of list) {
        assert.ok(graph.adjacency[id].includes(ownerId), `vô hướng: ${ownerId} ∈ Adj, nhưng ${ownerId} ∉ Adj[${id}]`)
      }
    }
  }

  test('labelForSlot: A–Z rồi V26, V27…', () => {
    assert.equal(graphModule.labelForSlot(0), 'A')
    assert.equal(graphModule.labelForSlot(7), 'H')
    assert.equal(graphModule.labelForSlot(25), 'Z')
    assert.equal(graphModule.labelForSlot(26), 'V26')
  })

  test('createGraph tạo đồ thị rỗng, cờ directed phải là boolean', () => {
    const graph = graphModule.createGraph(true)

    assert.deepEqual(graph, { directed: true, vertices: {}, adjacency: {}, nextId: 1 })
    assert.equal(graphModule.createGraph().directed, false)
    assert.throws(() => graphModule.createGraph('yes'), TypeError)
    assert.equal(graphModule.countVertices(graph), 0)
    assert.equal(graphModule.countEdges(graph), 0)
  })

  test('addVertex cấp id mới, slot trống nhỏ nhất và nhãn theo slot', () => {
    const first = graphModule.addVertex(graphModule.createGraph())
    const second = graphModule.addVertex(first.graph)

    assert.equal(first.id, 'v1')
    assert.equal(second.id, 'v2')
    assert.deepEqual(second.graph.vertices.v2, { id: 'v2', slot: 1, label: 'B' })
    assert.deepEqual(second.graph.adjacency.v2, [])
    assert.equal(second.graph.nextId, 3)
  })

  test('preset Mẫu vô hướng: V = 7, E = 5, bậc và danh sách kề sắp theo slot', () => {
    const graph = build(false, 7, SAMPLE_PAIRS)

    assert.equal(graphModule.countVertices(graph), 7)
    assert.equal(graphModule.countEdges(graph), 5)
    assert.deepEqual(adjacencyLabels(graph, 'A'), ['B', 'C'])
    assert.deepEqual(adjacencyLabels(graph, 'C'), ['A', 'B', 'D'])
    assert.deepEqual(adjacencyLabels(graph, 'G'), [])
    assert.equal(graphModule.outDegree(graph, idOf(graph, 'C')), 3)
    assert.equal(graphModule.inDegree(graph, idOf(graph, 'C')), 3)
    assert.equal(graphModule.adjacencyListSize(graph), 17)
    assertSymmetric(graph)
  })

  test('preset Mẫu có hướng (thêm C→A): V = 7, E = 6, danh sách 13, bậc ra/vào khác nhau', () => {
    const graph = build(true, 7, [...SAMPLE_PAIRS, [2, 0]])
    const c = idOf(graph, 'C')

    assert.equal(graphModule.countEdges(graph), 6)
    assert.equal(graphModule.adjacencyListSize(graph), 13)
    assert.deepEqual(adjacencyLabels(graph, 'C'), ['A', 'D'])
    assert.deepEqual(adjacencyLabels(graph, 'D'), [])
    assert.equal(graphModule.outDegree(graph, c), 2)
    assert.equal(graphModule.inDegree(graph, c), 2)
    assert.equal(graphModule.inDegree(graph, idOf(graph, 'A')), 1)
  })

  test('K6: vô hướng E = 15, danh sách 36 = V²; có hướng E = 15, danh sách 21', () => {
    const pairs = []
    for (let u = 0; u < 6; u++) {
      for (let v = u + 1; v < 6; v++) pairs.push([u, v])
    }
    const undirected = build(false, 6, pairs)
    const directed = build(true, 6, pairs)

    assert.equal(graphModule.countEdges(undirected), 15)
    assert.equal(graphModule.adjacencyListSize(undirected), 36)
    assert.equal(graphModule.countEdges(directed), 15)
    assert.equal(graphModule.adjacencyListSize(directed), 21)
  })

  test('addEdge từ chối cạnh trùng, khuyên và đỉnh không tồn tại (đồ thị giữ nguyên)', () => {
    const graph = build(false, 3, [[0, 1]])
    const [a, b] = ['A', 'B'].map((label) => idOf(graph, label))

    const reversed = graphModule.addEdge(graph, b, a)
    assert.equal(reversed.added, false)
    assert.equal(reversed.reason, 'duplicate')
    assert.deepEqual(reversed.graph, graph)

    assert.equal(graphModule.addEdge(graph, a, a).reason, 'self-loop')
    assert.equal(graphModule.addEdge(graph, a, 'v99').reason, 'missing-vertex')
    assert.equal(graphModule.addEdge(graph, 'v99', a).reason, 'missing-vertex')
  })

  test('có hướng: A→B và B→A là hai cạnh khác nhau', () => {
    const graph = build(true, 2, [[0, 1]])
    const [a, b] = ['A', 'B'].map((label) => idOf(graph, label))
    const result = graphModule.addEdge(graph, b, a)

    assert.equal(result.added, true)
    assert.equal(result.reason, null)
    assert.equal(graphModule.countEdges(result.graph), 2)
    assert.equal(graphModule.hasEdge(result.graph, a, b), true)
    assert.equal(graphModule.hasEdge(result.graph, b, a), true)
    assert.equal(graphModule.addEdge(result.graph, a, b).reason, 'duplicate')
  })

  test('vô hướng lưu hai chiều: hasEdge đúng cả hai phía, removeEdge xóa cả hai danh sách', () => {
    const graph = build(false, 4, SAMPLE_PAIRS.slice(0, 4))
    const [a, c] = ['A', 'C'].map((label) => idOf(graph, label))

    assert.equal(graphModule.hasEdge(graph, c, a), true)

    const result = graphModule.removeEdge(graph, c, a)
    assert.equal(result.removed, true)
    assert.equal(graphModule.hasEdge(result.graph, a, c), false)
    assert.equal(graphModule.hasEdge(result.graph, c, a), false)
    assert.equal(graphModule.countEdges(result.graph), 3)
    assertSymmetric(result.graph)

    assert.equal(graphModule.removeEdge(result.graph, a, c).removed, false)
  })

  test('có hướng: removeEdge chỉ xóa đúng chiều', () => {
    const graph = build(true, 2, [[0, 1], [1, 0]])
    const [a, b] = ['A', 'B'].map((label) => idOf(graph, label))
    const result = graphModule.removeEdge(graph, a, b)

    assert.equal(graphModule.hasEdge(result.graph, a, b), false)
    assert.equal(graphModule.hasEdge(result.graph, b, a), true)
  })

  test('vô hướng: removeVertex xóa đỉnh khỏi danh sách của mọi đỉnh kề (không id treo, vẫn đối xứng)', () => {
    const graph = build(false, 7, SAMPLE_PAIRS)
    const result = graphModule.removeVertex(graph, idOf(graph, 'C'))

    assert.equal(result.removed, true)
    assertNoDanglingIds(result.graph)
    assertSymmetric(result.graph)
    assert.deepEqual(adjacencyLabels(result.graph, 'A'), ['B'])
    assert.deepEqual(adjacencyLabels(result.graph, 'D'), [])
    assert.equal(graphModule.countVertices(result.graph), 6)
    assert.equal(graphModule.countEdges(result.graph), 2)
  })

  test('có hướng: removeVertex xóa cả cạnh đi ra lẫn cạnh đi vào', () => {
    const graph = build(true, 7, [...SAMPLE_PAIRS, [2, 0]])
    const result = graphModule.removeVertex(graph, idOf(graph, 'C'))

    assertNoDanglingIds(result.graph)
    // A→C và B→C là cạnh đi vào C; C→A, C→D là cạnh đi ra.
    assert.deepEqual(adjacencyLabels(result.graph, 'A'), ['B'])
    assert.deepEqual(adjacencyLabels(result.graph, 'B'), [])
    assert.equal(graphModule.countEdges(result.graph), 2)
    assert.equal(graphModule.inDegree(result.graph, idOf(result.graph, 'A')), 0)
  })

  test('removeVertex với id không tồn tại: removed = false, đồ thị giữ nguyên', () => {
    const graph = build(false, 2, [[0, 1]])
    const result = graphModule.removeVertex(graph, 'v99')

    assert.equal(result.removed, false)
    assert.deepEqual(result.graph, graph)
  })

  test('xóa đỉnh giữa rồi thêm đỉnh mới: dùng lại slot và nhãn cũ, id mới, danh sách kề vẫn sắp theo slot', () => {
    const sample = build(false, 7, SAMPLE_PAIRS)
    const [a, g] = ['A', 'G'].map((label) => idOf(sample, label))
    let graph = graphModule.removeVertex(sample, idOf(sample, 'C')).graph
    graph = graphModule.addEdge(graph, a, g).graph

    const added = graphModule.addVertex(graph)
    assert.equal(added.id, 'v8')
    assert.deepEqual(added.graph.vertices.v8, { id: 'v8', slot: 2, label: 'C' })

    graph = graphModule.addEdge(added.graph, a, added.id).graph
    // Sắp theo slot (B=1, C=2, G=6), không theo id (v2, v7, v8).
    assert.deepEqual(adjacencyLabels(graph, 'A'), ['B', 'C', 'G'])
    assert.deepEqual(graph.adjacency[a], ['v2', 'v8', 'v7'])
    assertSymmetric(graph)
  })

  test('toAdjacencyMatrix: hàng/cột theo slot, sau khi xóa đỉnh có đúng V hàng và V cột', () => {
    const sample = build(false, 7, SAMPLE_PAIRS)
    const matrix = graphModule.toAdjacencyMatrix(sample)

    assert.deepEqual(labelsOf(sample, matrix.ids), ['A', 'B', 'C', 'D', 'E', 'F', 'G'])
    assert.deepEqual(matrix.cells[2], [1, 1, 0, 1, 0, 0, 0])
    assert.equal(matrix.cells.length * matrix.cells[0].length, 49)

    const removed = graphModule.removeVertex(sample, idOf(sample, 'C')).graph
    const smaller = graphModule.toAdjacencyMatrix(removed)
    assert.deepEqual(labelsOf(removed, smaller.ids), ['A', 'B', 'D', 'E', 'F', 'G'])
    assert.equal(smaller.cells.length, 6)
    smaller.cells.forEach((row) => assert.equal(row.length, 6))
    assert.deepEqual(smaller.cells[0], [0, 1, 0, 0, 0, 0])
  })

  test('toAdjacencyMatrix có hướng không đối xứng; đồ thị rỗng cho ma trận 0×0', () => {
    const graph = build(true, 2, [[0, 1]])
    assert.deepEqual(graphModule.toAdjacencyMatrix(graph).cells, [[0, 1], [0, 0]])
    assert.deepEqual(graphModule.toAdjacencyMatrix(graphModule.createGraph()), { ids: [], cells: [] })
  })

  test('listVertices trả đỉnh theo slot', () => {
    const graph = graphModule.removeVertex(build(false, 3, []), 'v1').graph
    const readded = graphModule.addVertex(graph).graph

    assert.deepEqual(graphModule.listVertices(readded).map((vertex) => vertex.label), ['A', 'B', 'C'])
    assert.deepEqual(graphModule.listVertices(readded).map((vertex) => vertex.id), ['v4', 'v2', 'v3'])
  })

  test('neighbors trả bản sao; đỉnh không tồn tại bị từ chối', () => {
    const graph = build(false, 3, [[0, 1], [0, 2]])
    const list = graphModule.neighbors(graph, 'v1')

    assert.deepEqual(list, ['v2', 'v3'])
    list.push('v99')
    assert.deepEqual(graph.adjacency.v1, ['v2', 'v3'])
    assert.throws(() => graphModule.neighbors(graph, 'v99'), RangeError)
    assert.throws(() => graphModule.outDegree(graph, 'v99'), RangeError)
    assert.equal(graphModule.hasEdge(graph, 'v99', 'v1'), false)
  })

  test('không hàm nào sửa đồ thị đầu vào, kết quả là bản sao độc lập', () => {
    const graph = deepFreeze(build(false, 7, SAMPLE_PAIRS))
    const directed = deepFreeze(build(true, 7, [...SAMPLE_PAIRS, [2, 0]]))

    for (const source of [graph, directed]) {
      const added = graphModule.addVertex(source)
      added.graph.adjacency.v1.push('x')
      graphModule.addEdge(source, 'v1', 'v7').graph.adjacency.v7.push('x')
      graphModule.removeEdge(source, 'v1', 'v2').graph.adjacency.v1.push('x')
      graphModule.removeVertex(source, 'v3').graph.adjacency.v1.push('x')
      graphModule.addEdge(source, 'v1', 'v2')
      graphModule.toAdjacencyMatrix(source)
      graphModule.listVertices(source)
      graphModule.neighbors(source, 'v3')
      graphModule.inDegree(source, 'v3')
    }

    assert.deepEqual(graph.adjacency.v1, ['v2', 'v3'])
  })

  test('quy mô lớn: đường thẳng 1000 đỉnh, tầng structures không giới hạn số đỉnh', () => {
    const pairs = Array.from({ length: 999 }, (_, index) => [index, index + 1])
    const graph = build(false, 1000, pairs)

    assert.equal(graphModule.countVertices(graph), 1000)
    assert.equal(graphModule.countEdges(graph), 999)
    assert.equal(graphModule.adjacencyListSize(graph), 1000 + 1998)
    assert.equal(graph.vertices.v1000.label, 'V999')

    const removed = graphModule.removeVertex(graph, 'v500').graph
    assert.equal(graphModule.countEdges(removed), 997)
    assertNoDanglingIds(removed)
  })

  test('buildGraph từ chối cặp slot ngoài phạm vi', () => {
    assert.throws(() => build(false, 2, [[0, 2]]), RangeError)
  })


  test('buildGraph giữ nguyên dạng snapshot, slot và thứ tự kề trong hai chế độ', () => {
    const pairs = deepFreeze([[0, 2], [2, 0], [0, 1], [0, 2], [1, 1]])
    const vertices = {
      v1: { id: 'v1', slot: 0, label: 'A' },
      v2: { id: 'v2', slot: 1, label: 'B' },
      v3: { id: 'v3', slot: 2, label: 'C' },
    }

    assert.deepEqual(build(false, 0, []), { directed: false, vertices: {}, adjacency: {}, nextId: 1 })
    assert.deepEqual(build(true, 1, [[0, 0]]), {
      directed: true, vertices: { v1: vertices.v1 }, adjacency: { v1: [] }, nextId: 2,
    })
    assert.deepEqual(build(false, 3, pairs), {
      directed: false, vertices, adjacency: { v1: ['v2', 'v3'], v2: ['v1'], v3: ['v1'] }, nextId: 4,
    })
    assert.deepEqual(build(true, 3, pairs), {
      directed: true, vertices, adjacency: { v1: ['v2', 'v3'], v2: [], v3: ['v1'] }, nextId: 4,
    })

    const large = build(false, 27, [])
    assert.deepEqual(large.vertices.v26, { id: 'v26', slot: 25, label: 'Z' })
    assert.deepEqual(large.vertices.v27, { id: 'v27', slot: 26, label: 'V26' })
    assert.equal(large.nextId, 28)
  })

  function buildThroughPublicOperations(directed, vertexCount, pairs) {
    let graph = graphModule.createGraph(directed)
    const ids = []
    for (let index = 0; index < vertexCount; index++) {
      const added = graphModule.addVertex(graph)
      ids.push(added.id)
      graph = added.graph
    }
    for (const [from, to] of pairs) graph = graphModule.addEdge(graph, ids[from], ids[to]).graph
    return graph
  }

  test('buildGraph khớp chuỗi thêm đỉnh và cạnh công khai trên mọi tập cạnh của ba đỉnh', () => {
    const options = [[0, 1], [1, 0], [0, 2], [2, 0], [1, 2], [2, 1]]
    for (const directed of [false, true]) {
      for (let mask = 0; mask < 2 ** options.length; mask++) {
        const pairs = options.filter((_, index) => (mask & (1 << index)) !== 0)
        const sequences = [pairs, [...pairs].reverse().concat([[0, 0], [2, 2]], pairs)]
        for (const sequence of sequences) {
          const expected = buildThroughPublicOperations(directed, 3, sequence)
          assert.deepEqual(build(directed, 3, sequence), expected, 'directed=' + directed + ', mask=' + mask)
        }
      }
    }
  })

  test('buildGraph giữ phép ép kiểu số đỉnh, tra slot chuỗi và hỗ trợ iterable', () => {
    function* pair() {
      yield '0'
      yield '1'
    }
    const pairs = new Set([pair(), ['length', 0], ['map', 1]])
    assert.deepEqual(build(undefined, '1.5', pairs), build(false, 2, [[0, 1]]))
    assert.deepEqual(build(false, -1, []), build(false, 0, []))
    assert.deepEqual(build(false, NaN, []), build(false, 0, []))
  })

  test('buildGraph kiểm tra cờ trước iterator và dừng ở cặp lỗi đầu tiên', () => {
    let opened = false
    const pairs = {
      *[Symbol.iterator]() {
        opened = true
        yield [0, 0]
        yield [0, 2]
        assert.fail('Không được đọc cặp sau cặp ngoài phạm vi.')
      },
    }

    assert.throws(() => build('false', 1, pairs), {
      name: 'TypeError', message: 'Cờ directed của đồ thị phải là boolean.',
    })
    assert.equal(opened, false)
    assert.throws(() => build(false, 1, pairs), {
      name: 'RangeError', message: 'Cặp slot [0, 2] nằm ngoài 1 đỉnh.',
    })
    assert.equal(opened, true)
    assert.throws(() => build(false, 1, [[0]]), {
      name: 'RangeError', message: 'Cặp slot [0, undefined] nằm ngoài 1 đỉnh.',
    })
    assert.throws(() => build(false, 1, [null]), TypeError)
    assert.throws(() => build(false, 1, null), TypeError)
  })

  test('buildGraph và API chỉnh sửa tạo snapshot riêng ngay cả khi cạnh bị từ chối', () => {
    const pairs = deepFreeze([[0, 1]])
    const input = deepFreeze(build(false, 3, pairs))
    const duplicate = graphModule.addEdge(input, 'v2', 'v1')
    const missingLoop = graphModule.addEdge(input, 'v99', 'v99')
    const loop = graphModule.addEdge(input, 'v1', 'v1')
    const accepted = graphModule.addEdge(input, 'v3', 'v1')
    const added = graphModule.addVertex(input)

    assert.deepEqual([duplicate.reason, missingLoop.reason, loop.reason, accepted.reason], [
      'duplicate', 'missing-vertex', 'self-loop', null,
    ])
    for (const output of [build(false, 3, pairs), graphModule.cloneGraph(input),
      duplicate.graph, missingLoop.graph, loop.graph, accepted.graph, added.graph]) {
      assert.notEqual(output, input)
      assert.notEqual(output.vertices, input.vertices)
      assert.notEqual(output.adjacency, input.adjacency)
      for (const id of Object.keys(input.vertices)) {
        assert.notEqual(output.vertices[id], input.vertices[id])
        assert.notEqual(output.adjacency[id], input.adjacency[id])
      }
    }
    assert.deepEqual(input.adjacency, { v1: ['v2'], v2: ['v1'], v3: [] })
    assert.deepEqual(accepted.graph.adjacency, { v1: ['v2', 'v3'], v2: ['v1'], v3: ['v1'] })
  })
}

// Graph layout.
{
  const SAMPLE_PAIRS = [[0, 1], [0, 2], [1, 2], [2, 3], [4, 5]]
  const VERTEX_RADIUS = 18
  const CURVE_OFFSET = 12

  const completePairs = (count) => {
    const pairs = []
    for (let u = 0; u < count; u++) {
      for (let v = u + 1; v < count; v++) pairs.push([u, v])
    }
    return pairs
  }
  const layout = (graph) => layoutModule.layoutGraph(graph)
  const idOf = (graph, label) => listVertices(graph).find((vertex) => vertex.label === label).id
  const distance = (first, second) => Math.hypot(first.x - second.x, first.y - second.y)

  function distanceToSegment(point, start, end) {
    const dx = end.x - start.x
    const dy = end.y - start.y
    const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / (dx * dx + dy * dy)))
    return distance(point, { x: start.x + t * dx, y: start.y + t * dy })
  }

  function quadraticPoint(start, control, end, t) {
    const mix = (a, b, c) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t ** 2 * c
    return { x: mix(start.x, control.x, end.x), y: mix(start.y, control.y, end.y) }
  }

  test('8 slot cố định: tâm (150, 150), R = 115, slot k ở góc -90° + 45°·k, làm tròn 1 chữ số', () => {
    const graph = buildGraph(false, 8, [])
    const positions = listVertices(graph).map((vertex) => layout(graph).vertices[vertex.id])

    assert.deepEqual(positions, [
      { x: 150, y: 35 },
      { x: 231.3, y: 68.7 },
      { x: 265, y: 150 },
      { x: 231.3, y: 231.3 },
      { x: 150, y: 265 },
      { x: 68.7, y: 231.3 },
      { x: 35, y: 150 },
      { x: 68.7, y: 68.7 },
    ])
    assert.equal(layout(graph).width, 300)
    assert.equal(layout(graph).height, 300)
    assert.equal(layout(graph).vertexRadius, VERTEX_RADIUS)
  })

  test('vị trí chỉ phụ thuộc slot: xóa C rồi thêm đỉnh mới vào slot 2, đỉnh khác không đổi chỗ', () => {
    const sample = buildGraph(false, 7, SAMPLE_PAIRS)
    const before = layout(sample).vertices
    const removed = removeVertex(sample, idOf(sample, 'C')).graph
    const added = addVertex(removed)
    const after = layout(added.graph).vertices

    for (const vertex of listVertices(removed)) {
      assert.deepEqual(after[vertex.id], before[vertex.id], `${vertex.label} bị đổi chỗ`)
    }
    assert.deepEqual(after[added.id], before[idOf(sample, 'C')])
    assert.notEqual(added.id, idOf(sample, 'C'))
  })

  test('vô hướng: mỗi cặp một cạnh thẳng, không mũi tên; from là đỉnh slot nhỏ hơn', () => {
    const graph = buildGraph(false, 7, SAMPLE_PAIRS)
    const { edges } = layout(graph)

    assert.equal(edges.length, 5)
    for (const edge of edges) {
      assert.equal(edge.arrow, false)
      assert.equal(edge.control, null)
      assert.ok(graph.vertices[edge.from].slot < graph.vertices[edge.to].slot)
    }
    assert.deepEqual(edges.map((edge) => [edge.from, edge.to]), [
      ['v1', 'v2'], ['v1', 'v3'], ['v2', 'v3'], ['v3', 'v4'], ['v5', 'v6'],
    ])
  })

  test('đầu cạnh được cắt lùi đúng bán kính đỉnh (18px), cả cạnh thẳng lẫn cạnh cong', () => {
    for (const graph of [buildGraph(false, 8, completePairs(8)), buildGraph(true, 3, [[0, 1], [1, 0], [1, 2]])]) {
      const { vertices, edges } = layout(graph)
      for (const edge of edges) {
        assert.ok(Math.abs(distance(edge.start, vertices[edge.from]) - VERTEX_RADIUS) <= 0.1)
        assert.ok(Math.abs(distance(edge.end, vertices[edge.to]) - VERTEX_RADIUS) <= 0.1)
      }
    }
  })

  test('cạnh thẳng (K8 vô hướng): mọi đỉnh cách mọi cạnh không kề nó ≥ 33px', () => {
    const graph = buildGraph(false, 8, completePairs(8))
    const { vertices, edges } = layout(graph)
    let minimum = Infinity

    assert.equal(edges.length, 28)
    for (const edge of edges) {
      for (const vertex of listVertices(graph)) {
        if (vertex.id === edge.from || vertex.id === edge.to) continue
        minimum = Math.min(minimum, distanceToSegment(vertices[vertex.id], vertices[edge.from], vertices[edge.to]))
      }
    }
    // R(1 − cos 45°) ≈ 33,7 (cạnh slot k – k+2, đỉnh k+1).
    assert.ok(minimum >= 33, `khoảng cách nhỏ nhất ${minimum}`)
  })

  test('cạnh thẳng một chiều (K8 có hướng, mọi cung u→v với slot u < v): mọi đỉnh cách mọi cạnh không kề nó ≥ 33px', () => {
    const graph = buildGraph(true, 8, completePairs(8))
    const { vertices, edges } = layout(graph)
    let minimum = Infinity

    assert.equal(edges.length, 28)
    for (const edge of edges) {
      assert.equal(edge.arrow, true)
      assert.equal(edge.control, null)
      for (const vertex of listVertices(graph)) {
        if (vertex.id === edge.from || vertex.id === edge.to) continue
        minimum = Math.min(minimum, distanceToSegment(vertices[vertex.id], vertices[edge.from], vertices[edge.to]))
      }
    }
    assert.ok(minimum >= 33, `khoảng cách nhỏ nhất ${minimum}`)
  })

  test('có hướng: cả u→v và v→u thì hai đường cong, điểm điều khiển lệch ±12px theo pháp tuyến; một chiều vẽ thẳng', () => {
    const graph = buildGraph(true, 3, [[0, 1], [1, 0], [1, 2]])
    const { vertices, edges } = layout(graph)
    const find = (from, to) => edges.find((edge) => edge.from === from && edge.to === to)
    const forward = find('v1', 'v2')
    const backward = find('v2', 'v1')
    const oneWay = find('v2', 'v3')

    assert.equal(edges.length, 3)
    edges.forEach((edge) => assert.equal(edge.arrow, true))
    assert.equal(oneWay.control, null)

    const a = vertices.v1
    const b = vertices.v2
    const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    for (const edge of [forward, backward]) {
      const offset = { x: edge.control.x - middle.x, y: edge.control.y - middle.y }
      assert.ok(Math.abs(Math.hypot(offset.x, offset.y) - CURVE_OFFSET) <= 0.1)
      // Vuông góc với dây cung A–B.
      assert.ok(Math.abs(offset.x * (b.x - a.x) + offset.y * (b.y - a.y)) <= 0.1 * distance(a, b))
    }
    // Hai điểm điều khiển nằm hai phía đối xứng qua trung điểm.
    assert.ok(Math.abs(forward.control.x + backward.control.x - 2 * middle.x) <= 0.2)
    assert.ok(Math.abs(forward.control.y + backward.control.y - 2 * middle.y) <= 0.2)
  })

  // Ngưỡng 27px (không phải 33px như cạnh thẳng): điểm điều khiển lệch 12px nên đỉnh vồng của đường cong bậc hai
  // lệch 6px khỏi dây cung; vồng về phía đỉnh k+1 thì còn R(1 − cos 45°) − 6 ≈ 27,7px, vẫn dư ~9,7px so với
  // bán kính đỉnh 18px. Đã chọn lệch 12px cho điểm điều khiển (đỉnh vồng lệch 12px sẽ chỉ còn ~21,7px).
  test('cạnh cong (K8 có hướng hai chiều): đường cong lệch tối đa 6px khỏi dây cung, mọi đỉnh khác cách ≥ 27px', () => {
    const pairs = completePairs(8).flatMap(([u, v]) => [[u, v], [v, u]])
    const graph = buildGraph(true, 8, pairs)
    const { vertices, edges } = layout(graph)
    let minimum = Infinity

    assert.equal(edges.length, 56)
    for (const edge of edges) {
      const center = { start: vertices[edge.from], end: vertices[edge.to] }
      for (let step = 0; step <= 50; step++) {
        const point = quadraticPoint(center.start, edge.control, center.end, step / 50)
        assert.ok(distanceToSegment(point, center.start, center.end) <= CURVE_OFFSET / 2 + 0.1)
        for (const vertex of listVertices(graph)) {
          if (vertex.id === edge.from || vertex.id === edge.to) continue
          minimum = Math.min(minimum, distance(point, vertices[vertex.id]))
        }
      }
    }
    assert.ok(minimum >= 27, `khoảng cách nhỏ nhất ${minimum}`)
  })

  test('đồ thị rỗng cho layout rỗng; slot ngoài 8 vị trí bị từ chối', () => {
    const empty = layout(buildGraph(false, 0, []))
    assert.deepEqual(empty.vertices, {})
    assert.deepEqual(empty.edges, [])

    assert.throws(() => layout(buildGraph(false, 9, [])), RangeError)
  })

  test('layout không sửa đồ thị đầu vào', () => {
    const graph = deepFreeze(addEdge(buildGraph(true, 4, [[0, 1], [1, 0]]), 'v3', 'v4').graph)
    const result = layout(graph)

    assert.equal(result.edges.length, 3)
  })

  test('Studio: cạnh đổi hướng vẽ khi đỉnh thứ ba chắn đường, giữ topology và dữ liệu', () => {
    const graph = deepFreeze(buildGraph(true, 3, [[0, 1]]))
    const snapshot = JSON.stringify(graph)
    const moved = new Map([['v1', { x: 50, y: 140 }], ['v2', { x: 250, y: 140 }], ['v3', { x: 150, y: 140 }]])
    const [edge] = layoutModule.layoutGraph(graph, moved).edges
    assert.equal(edge.from, 'v1')
    assert.equal(edge.to, 'v2')
    assert.equal(edge.arrow, true)
    assert.ok(edge.control !== null)
    assert.ok(distance(quadraticPoint(edge.start, edge.control, edge.end, 0.5), moved.get('v3')) >= 26)
    assert.equal(JSON.stringify(graph), snapshot)
    const unobstructed = new Map(moved)
    unobstructed.set('v3', { x: 150, y: 230 })
    assert.equal(layoutModule.layoutGraph(graph, unobstructed).edges[0].control, null)
  })
}
