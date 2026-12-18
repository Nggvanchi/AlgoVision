import test from 'node:test'
import assert from 'node:assert/strict'
import * as search from '../src/algorithms/bstSearch.js'
import { buildTree, createTree, findNodeId, getHeight, toInorderIds } from '../src/structures/bst.js'
import { assertBstStepInvariants, lineText } from './helpers/bst-step-invariants.js'
import * as minMax from '../src/algorithms/bstMinMax.js'
import * as height from '../src/algorithms/bstHeight.js'
import * as traversal from '../src/algorithms/bstTraversal.js'

// Bst search.
{
  const BALANCED_VALUES = [50, 30, 70, 20, 40, 60, 80]

  function generate(tree, value) {
    return search.generateBstSearchSteps(tree, value)
  }

  function valuesOnPath(steps) {
    return steps.slice(1)
      .filter((step) => step.currentId !== null)
      .map((step) => step.tree.nodes[step.currentId].value)
  }

  test('Search export mã giả', () => {
    assert.equal(search.bstSearchPseudocode.length, 6)
  })

  test('Search tìm thấy: đi trái ở dòng 4, đi phải ở dòng 5, tìm thấy ở dòng 3', () => {
    const tree = buildTree(BALANCED_VALUES)
    const steps = generate(tree, 40)

    assert.deepEqual(valuesOnPath(steps), [50, 30, 40])
    assert.deepEqual(steps.slice(1).map((step) => step.pseudocodeLine), [4, 5, 3])
    assert.match(lineText(search.bstSearchPseudocode, steps[1]), /cur = cur\.left/)
    assert.match(lineText(search.bstSearchPseudocode, steps[2]), /cur = cur\.right/)
    assert.match(lineText(search.bstSearchPseudocode, steps[3]), /return cur/)

    const last = steps.at(-1)
    assert.equal(last.result, 'found')
    assert.equal(last.foundId, findNodeId(tree, 40))
    assert.equal(last.comparisons, 3)
    assertBstStepInvariants(steps)
  })

  test('Search không tìm thấy: bước kết luận riêng ở dòng 6, không tăng comparisons', () => {
    const steps = generate(buildTree(BALANCED_VALUES), 65)
    const last = steps.at(-1)
    const beforeLast = steps.at(-2)

    assert.deepEqual(valuesOnPath(steps), [50, 70, 60])
    assert.match(lineText(search.bstSearchPseudocode, last), /return null/)
    assert.equal(last.result, 'not-found')
    assert.equal(last.currentId, null)
    assert.equal(last.foundId, null)
    assert.equal(last.comparisons, beforeLast.comparisons)
    assert.equal(last.comparisons, 3)
    assertBstStepInvariants(steps)
  })

  test('Search: comparisons tăng đúng 1 mỗi bước, trừ bước kết luận "không tìm thấy"', () => {
    const tree = buildTree(BALANCED_VALUES)

    for (const value of [...BALANCED_VALUES, 10, 35, 65, 90]) {
      const steps = generate(tree, value)

      steps.slice(1).forEach((step, index) => {
        const expected = step.result === 'not-found' ? 0 : 1
        assert.equal(step.comparisons - steps[index].comparisons, expected, `tìm ${value}, bước ${index + 1}`)
      })
    }
  })

  test('Search trên cây rỗng: không so sánh, kết luận ngay', () => {
    const steps = generate(createTree(), 5)

    assert.equal(steps.length, 2)
    assert.equal(steps[1].pseudocodeLine, 6)
    assert.equal(steps[1].comparisons, 0)
    assertBstStepInvariants(steps)
  })

  test('Search giữ nguyên cây ở mọi bước và chốt value', () => {
    const tree = buildTree(BALANCED_VALUES)
    const before = structuredClone(tree)
    const steps = generate(tree, 80)

    assert.deepEqual(tree, before)
    steps.forEach((step) => {
      assert.equal(step.tree, tree)
      assert.equal(step.operation, 'search')
      assert.equal(step.value, 80)
    })
  })
}

// Bst min max height.
{
  const BALANCED_VALUES = [50, 30, 70, 20, 40, 60, 80]
  const DEGENERATE_VALUES = Array.from({ length: 15 }, (_, index) => index + 1)

  function lines(steps) {
    return steps.slice(1).map((step) => step.pseudocodeLine)
  }

  function postorderIds(tree, nodeId = tree.rootId, ids = []) {
    if (nodeId === null) return ids
    postorderIds(tree, tree.nodes[nodeId].left, ids)
    postorderIds(tree, tree.nodes[nodeId].right, ids)
    ids.push(nodeId)
    return ids
  }

  test('Min: đi trái từ gốc tới nút không còn con trái', () => {
    const tree = buildTree(BALANCED_VALUES)
    const steps = minMax.generateBstMinMaxSteps(tree, 'min')
    const last = steps.at(-1)

    assert.deepEqual(lines(steps), [2, 4, 4, 5])
    assert.match(lineText(minMax.bstMinMaxPseudocode.min, steps[2]), /cur = cur\.left/)
    assert.equal(last.result, 20)
    assert.equal(last.tree.nodes[last.foundId].value, 20)
    assert.deepEqual(last.pathIds.map((id) => tree.nodes[id].value), [50, 30, 20])
    assertBstStepInvariants(steps)
  })

  test('Max: đi phải từ gốc', () => {
    const tree = buildTree(BALANCED_VALUES)
    const steps = minMax.generateBstMinMaxSteps(tree, 'max')

    assert.deepEqual(lines(steps), [2, 4, 4, 5])
    assert.match(lineText(minMax.bstMinMaxPseudocode.max, steps[2]), /cur = cur\.right/)
    assert.equal(steps.at(-1).result, 80)
    assertBstStepInvariants(steps)
  })

  test('Min/Max cây rỗng: dòng 1, kết quả null', () => {
    for (const kind of ['min', 'max']) {
      const steps = minMax.generateBstMinMaxSteps(createTree(), kind)

      assert.deepEqual(lines(steps), [1])
      assert.equal(steps.at(-1).result, null)
      assertBstStepInvariants(steps)
    }
  })

  test('Min/Max cây một nút: kết quả là gốc, không đi xuống', () => {
    const steps = minMax.generateBstMinMaxSteps(buildTree([42]), 'max')

    assert.deepEqual(lines(steps), [2, 5])
    assert.equal(steps.at(-1).result, 42)
  })

  test('Max trên cây suy biến 15 nút đi xuống 14 lần', () => {
    const tree = buildTree(DEGENERATE_VALUES)
    const steps = minMax.generateBstMinMaxSteps(tree, 'max')

    assert.equal(lines(steps).filter((line) => line === 4).length, 14)
    assert.equal(steps.at(-1).result, 15)
    // Min của cây suy biến tăng dần là chính gốc.
    assert.deepEqual(lines(minMax.generateBstMinMaxSteps(tree, 'min')), [2, 5])
  })

  test('Kiểu Min/Max không hợp lệ bị từ chối', () => {
    assert.throws(() => minMax.generateBstMinMaxSteps(createTree(), 'median'), RangeError)
  })

  test('Height cây rỗng: dòng 2, kết quả -1', () => {
    const steps = height.generateBstHeightSteps(createTree())

    assert.deepEqual(lines(steps), [2])
    assert.match(lineText(height.bstHeightPseudocode, steps[1]), /return -1/)
    assert.equal(steps.at(-1).result, -1)
    assertBstStepInvariants(steps)
  })

  test('Height cây một nút là 0', () => {
    const tree = buildTree([42])
    const steps = height.generateBstHeightSteps(tree)

    assert.deepEqual(lines(steps), [3])
    assert.equal(steps.at(-1).result, 0)
    assert.deepEqual(steps.at(-1).heights, { [tree.rootId]: 0 })
  })

  test('Height tính theo hậu tự, heights tích lũy từng nút một', () => {
    const tree = buildTree(BALANCED_VALUES)
    const steps = height.generateBstHeightSteps(tree)

    assert.deepEqual(steps.slice(1).map((step) => step.currentId), postorderIds(tree))
    steps.slice(1).forEach((step, index) => {
      assert.equal(step.pseudocodeLine, 3)
      assert.match(lineText(height.bstHeightPseudocode, step), /1 \+ max/)
      const previous = steps[index].heights
      assert.equal(Object.keys(step.heights).length, Object.keys(previous).length + 1)
      Object.entries(previous).forEach(([id, value]) => assert.equal(step.heights[id], value))
      assert.equal(step.heights[step.currentId], getHeight(tree, step.currentId))
    })

    assert.equal(steps.at(-1).result, 2)
    assertBstStepInvariants(steps)
  })

  test('Height cây suy biến n nút là n - 1', () => {
    const tree = buildTree(DEGENERATE_VALUES)
    const steps = height.generateBstHeightSteps(tree)

    assert.equal(steps.at(-1).result, 14)
    assert.equal(steps.length - 1, toInorderIds(tree).length)
  })
}

// Bst traversal.
{
  const BALANCED_VALUES = [50, 30, 70, 20, 40, 60, 80]

  // Dò tay trên cây 50 / (30: 20, 40) / (70: 60, 80).
  const EXPECTED = {
    inorder: { output: [20, 30, 40, 50, 60, 70, 80], visitLine: 4 },
    preorder: { output: [50, 30, 20, 40, 70, 60, 80], visitLine: 3 },
    postorder: { output: [20, 40, 30, 60, 80, 70, 50], visitLine: 5 },
  }

  function pseudocodeOf(order) {
    return traversal.bstTraversalPseudocode[order]
  }

  for (const [order, expected] of Object.entries(EXPECTED)) {
    test(`${order}: thứ tự output khớp bảng dò tay`, () => {
      const steps = traversal.generateBstTraversalSteps(buildTree(BALANCED_VALUES), order)

      assert.deepEqual(steps.at(-1).output, expected.output)
      assert.deepEqual(steps.at(-1).result, expected.output)
      assertBstStepInvariants(steps)
    })

    test(`${order}: mỗi bước visit ở đúng dòng và output tăng đúng 1 phần tử`, () => {
      const steps = traversal.generateBstTraversalSteps(buildTree(BALANCED_VALUES), order)

      steps.slice(1).forEach((step, index) => {
        assert.equal(step.pseudocodeLine, expected.visitLine)
        assert.match(lineText(pseudocodeOf(order), step), /visit\(node\)/)
        assert.equal(step.output.length, index + 1)
        assert.deepEqual(step.output.slice(0, -1), steps[index].output)
        assert.equal(step.tree.nodes[step.currentId].value, step.output.at(-1))
      })
    })

    test(`${order}: mỗi nút được thăm đúng một lần`, () => {
      const tree = buildTree([42, 7, 93, 15, 3, 61, 88, 1, 99, 50])
      const steps = traversal.generateBstTraversalSteps(tree, order)
      const visitedIds = steps.slice(1).map((step) => step.currentId)

      assert.equal(visitedIds.length, 10)
      assert.equal(new Set(visitedIds).size, 10)
    })

    test(`${order}: cây rỗng kết thúc ở dòng node == null`, () => {
      const steps = traversal.generateBstTraversalSteps(createTree(), order)

      assert.equal(steps.length, 2)
      assert.match(lineText(pseudocodeOf(order), steps[1]), /node == null/)
      assert.deepEqual(steps[1].output, [])
      assertBstStepInvariants(steps)
    })
  }

  test('Inorder của BST luôn tăng dần', () => {
    const tree = buildTree([42, 7, 93, 15, 3, 61, 88, 1, 99, 50])
    const output = traversal.generateBstTraversalSteps(tree, 'inorder').at(-1).output

    assert.deepEqual(output, [...output].sort((a, b) => a - b))
  })

  test('Duyệt cây không thay đổi cây và không so sánh khóa', () => {
    const tree = buildTree(BALANCED_VALUES)
    const before = structuredClone(tree)
    const steps = traversal.generateBstTraversalSteps(tree, 'preorder')

    assert.deepEqual(tree, before)
    steps.forEach((step) => {
      assert.equal(step.tree, tree)
      assert.equal(step.comparisons, 0)
      assert.equal(step.operation, 'preorder')
    })
  })

  test('Kiểu duyệt không hợp lệ bị từ chối', () => {
    assert.throws(
      () => traversal.generateBstTraversalSteps(createTree(), 'levelorder'),
      RangeError,
    )
  })
}
