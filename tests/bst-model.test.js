import test from 'node:test'
import assert from 'node:assert/strict'
import * as bst from '../src/structures/bst.js'
import { buildTree, createTree, getHeight, toInorderIds } from '../src/structures/bst.js'
import * as layout from '../src/tree-layout.js'
import * as deleteModule from '../src/algorithms/bstDelete.js'
import { generateBstDeleteSteps } from '../src/algorithms/bstDelete.js'
import * as searchModule from '../src/algorithms/bstSearch.js'
import * as insertModule from '../src/algorithms/bstInsert.js'
import * as minMaxModule from '../src/algorithms/bstMinMax.js'

// Bst.
{
  const BALANCED_VALUES = [50, 30, 70, 20, 40, 60, 80]

  function valueOf(tree, id) {
    return id === null ? null : tree.nodes[id].value
  }

  test('createTree tạo cây rỗng', () => {
    const tree = bst.createTree()

    assert.equal(tree.rootId, null)
    assert.deepEqual(tree.nodes, {})
    assert.equal(bst.getNodeCount(tree), 0)
  })

  test('buildTree chèn lần lượt theo quy tắc BST', () => {
    const tree = bst.buildTree(BALANCED_VALUES)
    const root = tree.nodes[tree.rootId]

    assert.equal(root.value, 50)
    assert.equal(valueOf(tree, root.left), 30)
    assert.equal(valueOf(tree, root.right), 70)
    assert.equal(valueOf(tree, tree.nodes[root.left].left), 20)
    assert.equal(valueOf(tree, tree.nodes[root.left].right), 40)
    assert.equal(bst.getNodeCount(tree), 7)
  })

  test('Inorder của cây luôn tăng dần', () => {
    const tree = bst.buildTree([42, 7, 93, 15, 3, 61, 88, 1, 99, 50])

    assert.deepEqual(
      bst.toInorderValues(tree),
      [1, 3, 7, 15, 42, 50, 61, 88, 93, 99],
    )
  })

  test('Mỗi nút có id riêng, id không trùng nhau', () => {
    const tree = bst.buildTree(BALANCED_VALUES)
    const ids = Object.keys(tree.nodes).map(Number)

    assert.equal(new Set(ids).size, 7)
    ids.forEach((id) => assert.equal(tree.nodes[id].id, id))
    assert.ok(ids.every((id) => id < tree.nextId))
  })

  test('insertValue bỏ qua giá trị đã tồn tại', () => {
    const tree = bst.buildTree([5, 3, 8])
    const result = bst.insertValue(tree, 3)

    assert.equal(result.inserted, false)
    assert.deepEqual(result.tree, tree)
  })

  test('buildTree bỏ qua giá trị trùng, cây không chứa giá trị trùng', () => {
    const tree = bst.buildTree([5, 3, 5, 8, 3, 8])

    assert.deepEqual(bst.toInorderValues(tree), [3, 5, 8])
  })

  test('insertValue không thay đổi cây đầu vào', () => {
    const tree = bst.buildTree(BALANCED_VALUES)
    const before = structuredClone(tree)

    const result = bst.insertValue(tree, 45)

    assert.equal(result.inserted, true)
    assert.deepEqual(tree, before)
    assert.notEqual(result.tree.nodes, tree.nodes)
    assert.equal(valueOf(result.tree, result.id), 45)
  })

  test('buildTree không thay đổi mảng đầu vào', () => {
    const values = [3, 1, 2]

    bst.buildTree(values)

    assert.deepEqual(values, [3, 1, 2])
  })

  test('Từ chối giá trị không phải số nguyên', () => {
    for (const value of [1.5, Number.NaN, Infinity, '5', null, undefined]) {
      assert.throws(
        () => bst.insertValue(bst.createTree(), value),
        TypeError,
        `phải từ chối ${String(value)}`,
      )
    }
  })

  test('Tầng cấu trúc chỉ yêu cầu số nguyên, không giới hạn 1–99', () => {
    const tree = bst.buildTree([0, -5, 150])

    assert.deepEqual(bst.toInorderValues(tree), [-5, 0, 150])
  })

  test('Chiều cao tính theo số cạnh: rỗng -1, một nút 0', () => {
    assert.equal(bst.getHeight(bst.createTree()), -1)
    assert.equal(bst.getHeight(bst.buildTree([10])), 0)
    assert.equal(bst.getHeight(bst.buildTree(BALANCED_VALUES)), 2)
  })

  test('Cây suy biến n nút có chiều cao n - 1', () => {
    const values = Array.from({ length: 15 }, (_, index) => index + 1)

    assert.equal(bst.getHeight(bst.buildTree(values)), 14)
  })

  test('findNodeId trả về id theo giá trị hoặc null', () => {
    const tree = bst.buildTree(BALANCED_VALUES)

    assert.equal(valueOf(tree, bst.findNodeId(tree, 60)), 60)
    assert.equal(bst.findNodeId(tree, 65), null)
  })

  test('isValidBst nhận cây hợp lệ và cây rỗng', () => {
    assert.equal(bst.isValidBst(bst.createTree()), true)
    assert.equal(bst.isValidBst(bst.buildTree(BALANCED_VALUES)), true)
  })

  test('isValidBst phát hiện nút cháu vi phạm ràng buộc của tổ tiên', () => {
    // 50 → trái 30 → phải 60: 60 nằm trong cây con trái của 50 là sai.
    const tree = {
      rootId: 1,
      nextId: 4,
      nodes: {
        1: { id: 1, value: 50, left: 2, right: null },
        2: { id: 2, value: 30, left: null, right: 3 },
        3: { id: 3, value: 60, left: null, right: null },
      },
    }

    assert.equal(bst.isValidBst(tree), false)
  })

  test('isValidBst từ chối giá trị trùng', () => {
    const tree = {
      rootId: 1,
      nextId: 3,
      nodes: {
        1: { id: 1, value: 50, left: null, right: 2 },
        2: { id: 2, value: 50, left: null, right: null },
      },
    }

    assert.equal(bst.isValidBst(tree), false)
  })

  test('isValidBst từ chối nút treo không nối với gốc', () => {
    const tree = {
      rootId: 1,
      nextId: 3,
      nodes: {
        1: { id: 1, value: 50, left: null, right: null },
        2: { id: 2, value: 70, left: null, right: null },
      },
    }

    assert.equal(bst.isValidBst(tree), false)
  })

  test('getDepth: gốc là 0, id không có trong cây là -1', () => {
    const tree = bst.buildTree(BALANCED_VALUES)

    assert.equal(bst.getDepth(tree, tree.rootId), 0)
    assert.equal(bst.getDepth(tree, bst.findNodeId(tree, 60)), 2)
    assert.equal(bst.getDepth(tree, 999), -1)
  })
}

// Tree layout.
{
  const BALANCED_VALUES = [50, 30, 70, 20, 40, 60, 80]
  const { COLUMN_WIDTH, ROW_HEIGHT } = layout.TREE_LAYOUT

  test('Cây rỗng: không có vị trí, kích thước 0', () => {
    assert.deepEqual(layout.computeTreeLayout(createTree()), { positions: {}, width: 0, height: 0 })
  })

  test('x theo thứ hạng inorder: mỗi nút một cột riêng, tăng dần', () => {
    const tree = buildTree([42, 7, 93, 15, 3, 61, 88, 1, 99, 50])
    const { positions } = layout.computeTreeLayout(tree)
    const xs = toInorderIds(tree).map((id) => positions[id].x)

    xs.forEach((x, rank) => assert.equal(x, rank * COLUMN_WIDTH + COLUMN_WIDTH / 2))
    assert.equal(new Set(xs).size, xs.length)
  })

  test('y theo độ sâu', () => {
    const tree = buildTree(BALANCED_VALUES)
    const { positions } = layout.computeTreeLayout(tree)
    const root = tree.nodes[tree.rootId]

    assert.equal(positions[tree.rootId].y, ROW_HEIGHT / 2)
    assert.equal(positions[root.left].y, ROW_HEIGHT + ROW_HEIGHT / 2)
    assert.equal(positions[tree.nodes[root.left].left].y, 2 * ROW_HEIGHT + ROW_HEIGHT / 2)
  })

  test('Con trái nằm bên trái cha, con phải nằm bên phải cha', () => {
    const tree = buildTree([42, 7, 93, 15, 3, 61, 88, 1, 99, 50])
    const { positions } = layout.computeTreeLayout(tree)

    for (const node of Object.values(tree.nodes)) {
      if (node.left !== null) assert.ok(positions[node.left].x < positions[node.id].x)
      if (node.right !== null) assert.ok(positions[node.right].x > positions[node.id].x)
    }
  })

  test('Kích thước khung: rộng n cột, cao h + 1 hàng', () => {
    const tree = buildTree(BALANCED_VALUES)
    const result = layout.computeTreeLayout(tree)

    assert.equal(result.width, 7 * COLUMN_WIDTH)
    assert.equal(result.height, (getHeight(tree) + 1) * ROW_HEIGHT)
  })

  test('Cây 15 nút rộng tối đa 600px', () => {
    const values = Array.from({ length: 15 }, (_, index) => index + 1)

    assert.equal(layout.computeTreeLayout(buildTree(values)).width, 600)
  })

  test('Cây có giá trị trùng tạm thời (bước 12 của Delete) vẫn có vị trí cho mọi nút', () => {
    const steps = generateBstDeleteSteps(buildTree([50, 30, 80, 70, 90, 60, 65]), 50)
    const copyStep = steps.find((step) => step.pseudocodeLine === 12)
    const { positions } = layout.computeTreeLayout(copyStep.tree)

    assert.deepEqual(
      Object.keys(positions).sort(),
      Object.keys(copyStep.tree.nodes).sort(),
    )
    assert.ok(positions[copyStep.foundId].x < positions[copyStep.successorId].x)
  })
}

// Bst step limit.
{
  // Giới hạn số bước (n = số nút, k ≤ n = số nút trên đường đi):
  // Search 1 + k + 1 ≤ n + 2; Min/Max 1 + 1 + (k − 1) + 1 ≤ n + 2; Delete ≤ n + 2 (không tìm thấy 1 + k + 1;
  // hai con d + m + 5 với d tổ tiên, m bước tìm successor, d + m + 3 ≤ n); Insert 1 + 2k ≤ 2n + 1, cây rỗng 2 bước.
  const limitsOf = (tree) => ({
    search: searchModule.bstSearchStepLimit(tree),
    insert: insertModule.bstInsertStepLimit(tree),
    delete: deleteModule.bstDeleteStepLimit(tree),
    minMax: minMaxModule.bstMinMaxStepLimit(tree),
  })

  function permutations(values) {
    if (values.length <= 1) return [values]
    return values.flatMap((value, index) => permutations([...values.slice(0, index), ...values.slice(index + 1)])
      .map((rest) => [value, ...rest]))
  }

  test('giới hạn số bước BST theo số dò tay: cây rỗng, một nút, chuỗi 3 nút, cây 6 nút', () => {
    assert.deepEqual(limitsOf(buildTree([])), { search: 2, insert: 2, delete: 2, minMax: 2 })
    assert.deepEqual(limitsOf(buildTree([50])), { search: 3, insert: 3, delete: 3, minMax: 3 })
    assert.deepEqual(limitsOf(buildTree([10, 20, 30])), { search: 5, insert: 7, delete: 5, minMax: 5 })
    assert.deepEqual(limitsOf(buildTree([40, 20, 60, 10, 30, 50])), { search: 8, insert: 13, delete: 8, minMax: 8 })
  })

  test('mọi cây từ 720 hoán vị của 6 giá trị × mọi giá trị 5..75: số bước ≤ giới hạn; dạng xấu nhất đạt đúng giới hạn', () => {
    const values = [10, 20, 30, 40, 50, 60]
    const queries = Array.from({ length: 15 }, (_, index) => 5 * (index + 1))
    const worst = { search: 0, insert: 0, delete: 0, minMax: 0 }

    for (const order of permutations(values)) {
      const tree = buildTree(order)
      const limits = limitsOf(tree)
      const record = (operation, steps, where) => {
        assert.ok(steps.length <= limits[operation], `${operation} ${where} trên [${order}]: ${steps.length} > ${limits[operation]}`)
        worst[operation] = Math.max(worst[operation], steps.length)
      }
      for (const value of queries) {
        record('search', searchModule.generateBstSearchSteps(tree, value), value)
        record('insert', insertModule.generateBstInsertSteps(tree, value), value)
        record('delete', deleteModule.generateBstDeleteSteps(tree, value), value)
      }
      record('minMax', minMaxModule.generateBstMinMaxSteps(tree, 'min'), 'min')
      record('minMax', minMaxModule.generateBstMinMaxSteps(tree, 'max'), 'max')
    }
    // Cây 6 nút: giới hạn n + 2 = 8, Insert 2n + 1 = 13; cây chuỗi đạt đúng các số này.
    assert.deepEqual(worst, { search: 8, insert: 13, delete: 8, minMax: 8 })
  })
}
