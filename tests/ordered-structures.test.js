import test from 'node:test'
import assert from 'node:assert/strict'
import { generateHeapSteps } from '../src/algorithms/heapLessons.js'
import { generateAvlSteps } from '../src/algorithms/avlLessons.js'
import { buildRedBlack, generateRedBlackSteps, redBlackStepLimit } from '../src/algorithms/redBlackLessons.js'
import { deepFreeze } from './helpers/deep-freeze.js'
import { buildTrie, generateTrieSteps, trieStepLimit, trieSuggestions } from '../src/algorithms/trieLessons.js'

// heap-avl
const heap = (input, options) => generateHeapSteps(input, options).at(-1)
const checkHeap = (values, mode) => {
  for (let i = 1; i < values.length; i++) {
    const parent = values[Math.floor((i - 1) / 2)]
    assert(mode === 'min' ? parent <= values[i] : parent >= values[i])
  }
}

test('Both heap modes match a sorted-array oracle from build through insert, peek and drain', () => {
  for (const mode of ['min', 'max']) {
    for (const values of [[], [6], [4, -3, 9, 4, 0, -3], [1, 2, 3, 4, 5], [5, 4, 3, 2, 1]]) {
      const expected = [...values, 2].sort((a, b) => mode === 'min' ? a - b : b - a)
      let state = heap(values, { mode }).values
      checkHeap(state, mode)
      state = heap(state, { mode, operation: 'insert', value: 2 }).values
      for (const item of expected) {
        checkHeap(state, mode)
        const peek = heap(state, { mode, operation: 'peek' })
        assert.equal(peek.result, item)
        assert.deepEqual(peek.values, state)
        const extracted = heap(state, { mode, operation: 'extract' })
        assert.equal(extracted.result, item)
        state = extracted.values
      }
      assert.deepEqual(state, [])
      assert.equal(heap(state, { mode, operation: 'extract' }).result, null)
    }
  }
})

test('Heap builds bottom-up and snapshots and bounded cases are isolated', () => {
  const source = Object.freeze([9, 8, 7, 6, 5, 4, 3])
  const steps = generateHeapSteps(source)
  assert.deepEqual(steps.filter(step => step.pseudocodeLine === 1).map(step => step.active[0]), [2, 1, 0])
  assert.deepEqual(steps[0].values, source)
  assert.notEqual(steps[0].values, steps[1].values)
  assert.throws(() => { steps[0].values[0] = 99 }, TypeError)
  assert.throws(() => generateHeapSteps([1, undefined]), RangeError)
  assert.throws(() => generateHeapSteps(Array(13).fill(1)), RangeError)
  assert.throws(() => generateHeapSteps(Array(12).fill(1), { operation: 'insert', value: 1 }), RangeError)
  assert.throws(() => generateHeapSteps([2, 1], { operation: 'extract' }), RangeError)
})

test('Heap Sort matches a numeric reference and grows an ordered suffix with accurate counts', () => {
  for (const source of [[], [-2], [-3, 0, -3, 4, 0], [1, 2, 3, 4], [4, 3, 2, 1], Array(12).fill(7)]) {
    const expected = [...source].sort((a, b) => a - b)
    const steps = generateHeapSteps(Object.freeze(source), { operation: 'sort' })
    const last = steps.at(-1)
    assert.deepEqual(last.values, expected)
    assert.equal(last.end, 0)
    for (const step of steps) {
      assert.deepEqual(step.values.slice(step.end), expected.slice(step.end))
      assert.equal(step.reads, 2 * (step.comparisons + step.swaps))
      assert.equal(step.writes, 2 * step.swaps)
      assert.deepEqual([...step.values].sort((a,b)=>a-b), expected)
      assert(step.pseudocodeLine === null || step.pseudocodeLine <= 7)
    }
    assert.equal(last.comparisons, steps.filter(step => step.pseudocodeLine === 4).length)
    assert.equal(last.swaps, steps.filter(step => [5, 6].includes(step.pseudocodeLine)).length)
  }
  const pair = heap([2, 1], { operation: 'sort' })
  assert.deepEqual([pair.comparisons, pair.reads, pair.writes, pair.swaps], [1, 4, 2, 1])
  const swapDuringBuild = heap([1, 2], { operation: 'sort' })
  assert.deepEqual([swapDuringBuild.comparisons, swapDuringBuild.reads, swapDuringBuild.writes, swapDuringBuild.swaps], [1, 6, 4, 2])
})

function inspect(root, settled) {
  const ids = new Map()
  const visit = (node, min, max) => {
    if (!node) return 0
    assert(!ids.has(node.value))
    assert(node.value > min && node.value < max)
    assert(Object.isFrozen(node))
    ids.set(node.value, node.id)
    const left = visit(node.left, min, node.value), right = visit(node.right, node.value, max)
    assert.equal(node.height, 1 + Math.max(left, right))
    assert.equal(node.balance, left - right)
    if (settled) assert(Math.abs(node.balance) <= 1)
    return node.height
  }
  visit(root, -Infinity, Infinity)
  assert.equal(new Set(ids.values()).size, ids.size)
  return ids
}

test('AVL snapshots explain and fix the four rotation cases with valid height metadata', () => {
  for (const [sequence, label] of [
    [[30, 20, 10], 'LL'], [[10, 20, 30], 'RR'], [[30, 10, 20], 'LR'], [[10, 30, 20], 'RL'],
  ]) {
    const steps = generateAvlSteps(sequence)
    for (const step of steps) inspect(step.avl.root, step.settled)
    assert(steps.some(step => !step.balanced && step.rotation === label && step.message.includes('lệch')))
    assert.equal(steps.at(-1).avl.root.value, 20)
    assert.equal(steps.at(-1).avl.root.height, 2)
    assert.equal(steps.at(-1).balanced, true)
    assert.equal(steps.filter(step => step.rotation === label && /xoay (cây con|nút)/.test(step.message)).length, label === 'LR' || label === 'RL' ? 2 : 1)
  }
})

test('AVL cross-checks a Set, preserves node IDs, and rebalances multiple levels after deletion', () => {
  const original = [11, 2, 3, 10, 1, 9, 5, 12, 4, 6, 7, 8]
  const initial = generateAvlSteps(original).at(-1).avl
  const before = inspect(initial.root, true)
  const deletion = generateAvlSteps([], { tree: initial, value: 3, operation: 'delete' })
  assert(deletion.filter(step => step.rotation && step.message.includes('xoay nút')).length >= 2)
  assert.equal(inspect(initial.root, true).size, 12)
  let seed = 27
  for (let attempt = 0; attempt < 12; attempt++) {
    let tree = initial
    const values = new Set(original)
    const order = [...values]
    for (let i = order.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const j = seed % (i + 1)
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    for (const value of order) {
      const steps = generateAvlSteps([], { tree, operation: 'delete', value })
      values.delete(value)
      for (const step of steps) inspect(step.avl.root, step.settled)
      tree = steps.at(-1).avl
      const ids = inspect(tree.root, true)
      assert.deepEqual([...ids.keys()].sort((a,b)=>a-b), [...values].sort((a,b)=>a-b))
      for (const [key, id] of ids) assert.equal(id, before.get(key))
      const search = generateAvlSteps([], { tree, operation: 'search', value }).at(-1)
      assert.equal(search.result, false)
      const traversal = generateAvlSteps([], { tree, operation: 'traverse' }).at(-1)
      assert.deepEqual(traversal.visited, [...values].sort((a,b)=>a-b))
    }
    assert.equal(tree.root, null)
  }
  const duplicate = generateAvlSteps([], { tree: initial, operation: 'insert', value: 8 }).at(-1)
  assert.deepEqual(duplicate.avl, initial)
  const found = generateAvlSteps([], { tree: initial, operation: 'search', value: 8 }).at(-1)
  assert.equal(found.result, true)
  assert.throws(() => generateAvlSteps([], { tree: initial, operation: 'insert', value: 13 }), RangeError)
})

// red-black
function verifyTree(tree, balanced = true) {
  const inorder = [], seen = new Set()
  function walk(id, parent, low, high) {
    if (id === null) return 1
    assert(!seen.has(id))
    seen.add(id)
    const node = tree.nodes[id]
    assert(node && Object.isFrozen(node))
    assert(node.value > low && node.value < high)
    assert.equal(node.id, id)
    assert.equal(node.parent, parent)
    assert(['R', 'B'].includes(node.color))
    if (balanced && node.color === 'R') assert.notEqual(tree.nodes[parent]?.color, 'R')
    const left = walk(node.left, id, low, node.value)
    inorder.push(node.value)
    const right = walk(node.right, id, node.value, high)
    if (balanced) assert.equal(left, right)
    return left + Number(node.color === 'B')
  }
  if (balanced && tree.rootId !== null) assert.equal(tree.nodes[tree.rootId].color, 'B')
  assert(Object.isFrozen(tree) && Object.isFrozen(tree.nodes))
  const height = walk(tree.rootId, null, -Infinity, Infinity)
  assert.equal(seen.size, Object.keys(tree.nodes).length)
  return { inorder, height }
}

const end = (tree, operation, value) => generateRedBlackSteps(tree, operation, value).at(-1)
const ids = tree => new Map(Object.values(tree.nodes).map(item => [item.value, item.id]))

test('Red-black mixed updates preserve BST links, stable IDs and all settled invariants', () => {
  let random = 9121
  const next = () => (random = (Math.imul(random, 1664525) + 1013904223) >>> 0) >>> 8
  const cases = new Set(), directions = new Set()
  for (let run = 0; run < 45; run++) {
    let tree = buildRedBlack([])
    const reference = new Set()
    for (let turn = 0; turn < 135; turn++) {
      const value = next() % 24 - 12
      const operation = reference.size === 12 || next() % 2 ? 'delete' : 'insert'
      const before = ids(tree), serialized = JSON.stringify(tree)
      const steps = generateRedBlackSteps(deepFreeze(tree), operation, value)
      assert(steps.length <= redBlackStepLimit(reference.size))
      assert.equal(JSON.stringify(tree), serialized)
      for (let index = 0; index < steps.length - 1; index++) {
        const step = steps[index]
        verifyTree(step.redBlack, false)
        assert.equal(step.finished, false)
        assert.equal(step.committed, tree)
        if (step.rotation) directions.add(step.rotation)
        if (step.fixup === 'delete' && step.pseudocodeLine === 4) cases.add(step.message)
      }
      const last = steps.at(-1)
      assert(last.finished && !last.extraBlack)
      assert.equal(last.comparisons, steps.filter(step => step.pseudocodeLine === 2).length)
      assert.equal(last.rotations, steps.filter(step => step.rotation).length)
      assert.equal(last.recolors, steps.filter(step => step.pseudocodeLine === 5).length)
      tree = last.redBlack
      if (operation === 'insert') reference.add(value)
      else reference.delete(value)
      const oracle = verifyTree(tree)
      assert.deepEqual(oracle.inorder, [...reference].sort((a, b) => a - b))
      assert.equal(last.invariants.blackHeight, oracle.height)
      for (const [key, id] of ids(tree)) if (before.has(key)) assert.equal(id, before.get(key))
      if (turn % 7 === 0) assert.deepEqual(end(tree, 'traverse').visited, oracle.inorder)
    }
  }
  assert.deepEqual([...directions].sort(), ['left', 'right'])
  assert.equal(cases.size, 4)
})

test('Red-black handles temporary violations, successor transplant, empty and invalid operations', () => {
  const base = buildRedBlack([30, 10])
  const insertion = generateRedBlackSteps(base, 'insert', 20)
  assert(insertion.some(step => !step.invariants.redParents))
  assert.deepEqual(insertion.filter(step => step.rotation).map(step => step.rotation), ['left', 'right'])
  const tree = insertion.at(-1).redBlack
  const rootId = tree.rootId
  const successorId = ids(tree).get(30)
  const deleted = end(tree, 'delete', 20)
  assert(!Object.hasOwn(deleted.redBlack.nodes, rootId))
  assert.equal(end(deleted.redBlack, 'search', 30).result, successorId)
  assert.equal(end(deleted.redBlack, 'search', 20).result, null)
  const singleton = buildRedBlack([-999, -999])
  assert.equal(Object.keys(singleton.nodes).length, 1)
  assert.deepEqual(verifyTree(end(singleton, 'delete', -999).redBlack), { inorder: [], height: 1 })
  assert.equal(end(buildRedBlack([]), 'delete', 999).result, null)
  assert.throws(() => end(singleton, 'insert', 1000), RangeError)
  const full = buildRedBlack(Array.from({ length: 12 }, (_, index) => index))
  assert.throws(() => end(full, 'insert', 99), RangeError)
  assert.throws(() => { tree.nodes[successorId].color = 'R' }, TypeError)
})

// trie
const complete = (trie, operation, word) => generateTrieSteps(trie, operation, word).at(-1)

function readWords(node, prefix = '') {
  assert(Object.isFrozen(node) && Object.isFrozen(node.children))
  return Object.entries(node.children).reduce((words, [letter, child]) =>
    words.concat(readWords(child, prefix + letter)), node.terminal ? [prefix] : [])
}

test('Trie preserves shared prefixes, keeps IDs, and prunes only orphaned branches', () => {
  const original = deepFreeze(buildTrie(['an', 'ant', 'ante', 'ask']))
  const branch = original.root.children.a.children.n
  const steps = generateTrieSteps(original, 'delete', 'AN')
  const end = steps.at(-1)
  assert.equal(end.trie.root.children.a.children.n.id, branch.id)
  assert.equal(end.trie.root.children.a.children.n.children.t, branch.children.t)
  assert.deepEqual(readWords(end.trie.root).sort(), ['ante', 'ant', 'ask'].sort())
  assert.equal(end.writes, 1)
  assert.equal(end.pruned, 0)
  const pruned = complete(end.trie, 'delete', 'ante')
  assert.equal(pruned.pruned, 1)
  assert.equal(complete(pruned.trie, 'delete', 'ant').pruned, 2)
  assert.equal(pruned.writes, 2)
  assert.equal(pruned.lookups, 4)
  assert.equal(branch.terminal, true)
  assert(steps.slice(0, -1).every(step => !step.finished && step.committed === original))
  assert.throws(() => { end.path.push(9) }, TypeError)
})

test('Trie mixed operations agree with an independent Set model', () => {
  let trie = buildTrie([])
  const reference = new Set()
  const dictionary = ['an', 'ant', 'ante', 'a', 'ask', 'as', 'bat', 'bath', 'bar', 'bear']
  let random = 173
  const pick = size => ((random = (Math.imul(random, 1664525) + 1013904223) >>> 0) >>> 12) % size
  for (let index = 0; index < 1400; index++) {
    const operation = ['insert', 'delete', 'search', 'starts-with', 'autocomplete'][pick(5)]
    const word = dictionary[pick(dictionary.length)]
    const query = operation === 'starts-with' || operation === 'autocomplete' ? word.slice(0, 1 + pick(word.length)) : word
    const steps = generateTrieSteps(trie, operation, query)
    const last = steps.at(-1)
    assert(last.finished && steps.length <= trieStepLimit)
    if (operation === 'insert') reference.add(query)
    if (operation === 'delete') assert.equal(last.result, reference.delete(query))
    if (operation === 'search') assert.equal(last.result, reference.has(query))
    const suggestions = [...reference].filter(value => value.startsWith(query)).sort().slice(0, 8)
    if (operation === 'starts-with') assert.equal(last.result, suggestions.length > 0)
    if (operation === 'autocomplete') assert.deepEqual(last.suggestions, suggestions)
    trie = last.trie
    assert.equal(trie.size, reference.size)
    assert.deepEqual(readWords(trie.root).sort(), [...reference].sort())
  }
})

test('Trie validates input and reaches the exact autocomplete trace bound in the worst case', () => {
  const words = [...'bcdefghijk'].map(letter => 'a' + letter.repeat(7))
  const trie = buildTrie(words.toReversed())
  const steps = generateTrieSteps(trie, 'autocomplete', 'a')
  assert.equal(steps.length, trieStepLimit)
  assert.deepEqual(steps.at(-1).suggestions, words.slice(0, 8))
  assert.deepEqual(trieSuggestions(trie, ' A '), words.slice(0, 8))
  assert.equal(complete(trie, 'insert', words[0].toUpperCase()).writes, 0)
  assert.throws(() => complete(trie, 'insert', 'a'), RangeError)
  for (const invalid of ['', 'Â', 'a1', 'abcdefghi', 'a b']) {
    assert.throws(() => complete(trie, 'search', invalid), RangeError)
  }
  assert.equal(complete(buildTrie([]), 'delete', 'a').result, false)
})
