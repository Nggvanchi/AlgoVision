import test from 'node:test'
import assert from 'node:assert/strict'
import { deepFreeze } from './helpers/deep-freeze.js'
import { createComparison, comparisonGroups, complexitySample, learningTopic } from '../src/learning/traces.js'
import { inspectExecution, explainStep } from '../src/learning/inspector.js'
import { createComparisonPlayer } from '../src/learning/comparison-player.js'
import { createR2Lesson } from '../src/lessons/lesson-traces.js'
import { createFakeScheduler } from './helpers/fake-scheduler.js'
import { practiceQuestions } from '../src/learning/practice.js'
import { buildRecursiveLesson, callState, withCallTrace } from '../src/learning/recursion.js'
import { learningPresets, loadLearningPreset } from '../src/learning/presets.js'
import { sceneForStep } from '../src/lessons/scene.js'
import { generateGraphDfsSteps } from '../src/algorithms/graphDfs.js'
import { buildGraph } from '../src/structures/graph.js'

// Model.
{
  test('LE-A sorting uses one unchanged input, produces ordered permutations and preserves independent snapshots', () => {
    for (const values of deepFreeze([[], [4], [2, -4, 2, 1], [7, 6, 5, 4, 3, 2, 1]])) {
      for (const left of comparisonGroups.sorting.ids) {
        const right = left === 'quick-sort' ? 'merge-sort' : 'quick-sort'
        const pair = createComparison('sorting', [left, right], { values })
        const expected = [...values].sort((a, b) => a - b)
        assert.deepEqual(pair.map(item => item.result), [expected, expected])
        assert(Object.isFrozen(pair[0].steps) && Object.isFrozen(pair[0].steps.at(-1)))
        assert.notEqual(pair[0].steps.at(0), pair[1].steps.at(0))
      }
    }
    const pair = createComparison('sorting', ['bubble-sort','selection-sort'], { values: [5, 1, 3] })
    assert.deepEqual(pair[0].counters(pair[0].steps.at(-1)).slice(0, 2).map(metric => metric.value), [3, 2])
    assert.equal(pair[1].counters(pair[1].steps.at(-1))[0].value, 3)
    assert.throws(() => createComparison('sorting', ['bubble-sort','binary-search'], { values: [1] }), /nhóm/)
    assert.throws(() => createComparison('sorting', ['bubble-sort','bubble-sort'], { values: [1] }), /hai thuật toán/)
    assert.throws(() => createComparison('sorting', ['counting-sort','bubble-sort'], { values: [-999, 999] }), /64/)
  })

  test('LE-A search compares membership and validates each returned original index, including duplicate keys', () => {
    for (const values of [[], [-2], [-4, -2, -2, -2, 0, 1, 7]]) {
      for (const target of [-5, -2, 0, 8]) for (const right of comparisonGroups.searching.ids.slice(1)) {
        const pair = createComparison('searching', ['linear-search', right], { values, target })
        const expected = values.includes(target)
        for (const trace of pair) {
          assert.equal(trace.result >= 0, expected)
          if (expected) assert.equal(values[trace.result], target)
          else assert.equal(trace.result, -1)
        }
      }
    }
    assert.throws(() => createComparison('searching', ['linear-search','binary-search'], { values: [2, 1], target: 1 }), /không giảm/)
  })

  test('LE-A graph pairs agree on shortest distances and forest weights using the same immutable graph', () => {
    const edges = [[0, 1, 4], [0, 2, 0], [2, 1, 1], [1, 3, 2]]
    const input = deepFreeze({ size: 5, edges, source: 'v1', target: 'v4', directed: true })
    const paths = createComparison('paths', ['dijkstra','bellman-ford'], input)
    assert.deepEqual(paths.map(trace => Object.values(trace.result)), [[0, 1, 0, 3, Infinity], [0, 1, 0, 3, Infinity]])
    assert.equal(paths[0].steps[0].weightedGraph, paths[1].steps[0].weightedGraph)
    assert.throws(() => createComparison('paths', ['dijkstra','bellman-ford'], { ...input, edges: [[0,1,-1]] }), /không âm/)
    assert.throws(() => createComparison('forest', ['prim','kruskal'], input), /vô hướng/)
    const forest = createComparison('forest', ['prim','kruskal'], { ...input, directed: false, edges: [[0,1,-4],[1,2,0],[0,2,3],[2,3,1]] })
    assert.deepEqual(forest.map(trace => trace.result), [{ total: -3, components: 2 }, { total: -3, components: 2 }])
  })

  test('LE-A complexity reports bounded measured operations and separate theoretical cases', () => {
    const bubble = complexitySample('bubble-sort', 8)
    assert.equal(bubble.sizes.length, 8)
    assert.deepEqual(bubble.measured.map(series => series.values.at(-1)), [7, 28])
    assert.equal(bubble.theory[0].values.at(-1), 8)
    assert.equal(bubble.theory[1].values.at(-1), 64)
    const selection = complexitySample('selection-sort', 8)
    assert.deepEqual(selection.measured.map(series => series.values.at(-1)), [28, 28])
    const binary = complexitySample('binary-search', 8)
    assert.deepEqual(binary.measured.map(series => series.values.at(-1)), [1, 4])
    assert.throws(() => complexitySample('bubble-sort', 13), /12/)
  })

  test('LE-A inspector projects native steps, branch evidence, precise storage and true adjacent deltas', () => {
    const merge = createComparison('sorting', ['merge-sort','bubble-sort'], { values: [4,1,0,1] })[0]
    const index = merge.steps.findIndex(step => step.buffer && step.written === 0)
    const state = inspectExecution(merge, index)
    assert.equal(state.line.number, merge.steps[index].pseudocodeLine)
    assert.deepEqual(state.stack.frames, merge.steps[index].stack)
    assert.equal(state.storage.find(metric => metric.label === 'Bộ đệm trộn').value, merge.steps[index].buffer.length)
    assert(state.changes.some(change => change.includes('A[0]')))
    const dfs = createR2Lesson('dfs')
    const dfsIndex = dfs.steps.findIndex(step => step.callStackIds.length === 2)
    assert.deepEqual(inspectExecution(dfs, dfsIndex).stack.frames, dfs.steps[dfsIndex].callStackIds)
    const selection = createR2Lesson('selection-sort')
    assert.equal(inspectExecution(selection, 0).stack, null)
    const binary = createR2Lesson('binary-search')
    const found = binary.steps.findIndex(step => step.foundIndex >= 0)
    assert(inspectExecution(binary, found).decision?.includes('=='))
    assert.equal(inspectExecution(binary, 0).line, null)
  })

  test('LE-A shared playback holds the shorter trace, syncs mode transitions, and cancels pending ticks', () => {
    const scheduler = createFakeScheduler()
    const player = createComparisonPlayer({ scheduler, getDelay: () => 25 })
    player.load([[0,1,2],[0,1,2,3,4,5]])
    player.shared.run()
    assert.equal(scheduler.pendingCount, 1)
    scheduler.advance(75)
    assert.deepEqual(player.positions(), [2,3])
    player.setMode('independent')
    assert.equal(scheduler.pendingCount, 0)
    player.panels[0].previous()
    assert.deepEqual(player.positions(), [1,3])
    player.panels[1].run()
    player.setMode('shared')
    assert.equal(scheduler.pendingCount, 0)
    assert.deepEqual(player.positions(), [2,3])
    player.shared.seek(5)
    assert.deepEqual(player.positions(), [2,5])
    player.shared.reset()
    assert.deepEqual(player.positions(), [0,0])
    player.shared.run()
    player.load([[0],[0,1]])
    assert.equal(scheduler.pendingCount, 0)
    assert.deepEqual(player.positions(), [0,0])
  })

  test('LE-A inspector reports real pointer and matrix deltas without writing to the trace', () => {
    const old = { list: { head: 0, tail: 1, nodes: [{ id: 0, next: 1, prev: null }, { id: 1, next: null, prev: 0 }] } }
    const next = { list: { head: 1, tail: 1, nodes: [{ id: 1, next: null, prev: null }] } }
    const lesson = deepFreeze({ topic: { id: 'doubly-linked-list' }, code: [], steps: [old, next] })
    const result = inspectExecution(lesson, 1)
    assert(result.variables.some(({ key, value }) => key === 'list.head' && value === '1'))
    assert(result.changes.some(change => change === 'list.head: 0 → 1'))
    assert(result.changes.some(change => change.includes('list.links[1]') && change.endsWith('prev: —')))
    assert.equal(result.line, null)
    assert.equal(result.decision, null)
    assert.equal(result.stack, null)
  })
}

// Model.
{
  const load = index => {
    const entry = learningPresets[index]
    return loadLearningPreset(learningTopic(entry[0]), {}, entry)
  }
  const final = lesson => lesson.steps.at(-1)
  const recur = (id, values) => buildRecursiveLesson(learningTopic(id), {}, values)

  test('LE-B derives practice answers from exact steps and independent value oracles', () => {
    const lesson = deepFreeze(recur('merge-sort', [-2,3,-5,2]))
    const question = practiceQuestions(lesson, 1)
    assert(question[0].answer.startsWith(lesson.steps[2].pseudocodeLine + '.'))
    assert.equal(question.at(-1).answer, String(Math.min(...lesson.values)))
    assert.equal(new Set(question[0].options).size, question[0].options.length)
    assert(Object.isFrozen(question) && Object.isFrozen(question[0].options))
    for (const [i, hasKey] of [[6, true],[7, false],[8, true],[9, true]]) {
      const search = load(i)
      const real = search.steps[0].values.includes(search.steps[0].target)
      assert.equal(real, hasKey)
      assert.equal(practiceQuestions(search, 0).at(-1).answer, hasKey ? 'Có' : 'Không')
    }
    const bubble = createR2Lesson('bubble-sort')
    const branch = practiceQuestions(bubble, 1).find(item => item.prompt.startsWith('Điều kiện'))
    assert(branch)
    assert.equal(branch.answer, 'Đúng') // Input starts 48, 24.
    const structure = createR2Lesson('dynamic-array')
    assert.equal(practiceQuestions(structure, 1).at(-1).answer, String(structure.steps[1].capacity))
    const bfs = createR2Lesson('bfs')
    assert.equal(practiceQuestions(bfs, 0).at(-1).answer, '5') // A reaches B/C, then D/E.
  })

  test('LE-B preset registry covers sorted arrays, duplicates, quick partition, empty, and singleton with immutable traces', () => {
    for (let i = 0; i < learningPresets.length; i++) {
      const lesson = load(i)
      assert(lesson.steps.length > 0 && lesson.steps.length < 1000)
      assert(Object.isFrozen(lesson) && Object.isFrozen(lesson.steps) && Object.isFrozen(lesson.steps[0]))
      for (const step of lesson.steps) {
        const scene = sceneForStep(step)
        assert(scene.width > 0 && scene.height > 0)
      }
    }
    assert.deepEqual(final(load(0)).array, [-2,0,0,3,7])
    assert.equal(final(load(0)).comparisons, 4)
    assert.equal(final(load(1)).comparisons, 10)
    assert.deepEqual(final(load(2)).array, [-2,1,1,3,3])
    assert.deepEqual(final(load(3)).array, [4,4,4,4,4])
    assert.deepEqual(final(load(4)).array, [])
    assert.deepEqual(final(load(5)).array, [0])
  })

  test('LE-B structure and graph presets expose bounded wraparound, rotation, disconnected components and negative cycles', () => {
    assert.deepEqual(final(load(10)).table.buckets[4].map(item => item.key), [4,9,14])
    assert.equal(final(load(11)).result, 'full')
    assert.deepEqual(final(load(11)).probedBuckets, [4,0,1,2,3])
    assert.equal(load(12).steps[0].queue.front, 2)
    assert.deepEqual(final(load(12)).queue.slots, [50,null,30,40])
    assert.equal(final(load(13)).avl.root.value, 20)
    assert.equal(final(load(14)).result, 4)
    assert.equal(final(load(15)).components, 3)
    assert.equal(final(load(15)).result, 'forest')
    assert.equal(final(load(16)).cycle, true)
    assert.equal(final(load(17)).distance.v4, -2)
    assert.equal(final(load(18)).distance.v2, -Infinity)
    assert.equal(final(load(18)).distance.v5, Infinity)
  })

  function assertBalanced(lesson) {
    const { frames } = lesson.recursion
    assert.equal(frames[0].parent, null)
    assert(Object.isFrozen(frames) && Object.isFrozen(frames[0]))
    for (const frame of frames) {
      assert(frame.entered <= frame.returned && frame.returned < lesson.steps.length)
      if (frame.base != null) assert(frame.base >= frame.entered && frame.base <= frame.returned)
      if (frame.parent !== null) {
        const caller = frames[frame.parent]
        assert(caller.entered < frame.entered && caller.returned > frame.returned)
        assert.equal(frame.depth, caller.depth + 1)
      }
      assert(callState(lesson.recursion, frame.entered).stack.includes(frame))
    }
    assert.deepEqual(callState(lesson.recursion, 0).frames, [])
    return frames
  }

  test('LE-B Merge and Quick observe actual recursive frames, ranges, base cases and sorted output', () => {
    for (const id of ['merge-sort', 'quick-sort']) for (const values of [[], [0], [3, -2, 1, 0, 3]]) {
      const lesson = recur(id, deepFreeze(values))
      const frames = assertBalanced(lesson)
      assert.deepEqual(frames[0].parameter, [0, values.length - 1])
      assert.deepEqual(frames[0].result, [...values].sort((a,b) => a-b))
      assert(frames.some(frame => frame.base !== null))
      assert(frames.filter(frame => frame.base !== null).every(frame => frame.parameter[0] >= frame.parameter[1]))
      if (values.length > 1) assert(frames.some(frame => frame.depth > 1))
    }
    assert.throws(() => withCallTrace(observe => { observe(0,'call',0); return [{}] }, ''),
      /Unbalanced recursion trace/)
  })

  test('LE-B recursive DFS matches the iterative traversal including reads, marks, return order and exact payload', () => {
    const graph = deepFreeze(buildGraph(false, 5, [[0,1],[0,2],[1,3],[2,3],[3,4]]))
    for (const representation of ['list','matrix']) {
      const reference = generateGraphDfsSteps(graph, 'v1', representation)
      const { steps, recursion } = withCallTrace(observe => generateGraphDfsSteps(graph, 'v1', representation, observe), '')
      assert.deepEqual(steps, reference)
      const frames = assertBalanced({ steps, recursion })
      assert.deepEqual(frames.map(frame => frame.parameter), ['A','B','D','C','E'])
      assert.deepEqual(frames.filter(frame => frame.base !== null).map(frame => frame.parameter), ['C','E'])
      assert.deepEqual(frames[0].result, ['A','B','D','C','E'])
    }
    assert.throws(() => generateGraphDfsSteps(buildGraph(false, 9, []), 'v1', 'list', () => {}), /8/)
    assertBalanced(recur('dfs'))
  })

  test('LE-B BST height shows null frames returning -1 and exact height on balanced and degenerate trees', () => {
    for (const [input, height] of [[[], -1], [[2],0], [[4,2,6,1,3,5,7],2], [[1,2,3,4,5],4]]) {
      const lesson = recur('bst', deepFreeze(input))
      const frames = assertBalanced(lesson)
      assert.equal(frames.length, 2 * input.length + 1)
      const bases = frames.filter(frame => frame.base !== null)
      assert.equal(bases.length, input.length + 1)
      assert(bases.every(frame => frame.result === -1 && frame.parameter === null))
      assert.deepEqual(inspectExecution(lesson, bases[0].entered).stack.frames,
        callState(lesson.recursion, bases[0].entered).stack.map(frame => frame.parameter))
      assert.equal(frames[0].result, height)
      assert.equal(final(lesson).result, height)
    }
  })

  test('LE-B explanation cites only the current narration, predicate, actual deltas and finishing state', () => {
    const lesson = createR2Lesson('bubble-sort')
    const first = explainStep(lesson, 0, inspectExecution(lesson, 0))
    assert.equal(first, lesson.steps[0].message)
    const second = explainStep(lesson, 1, inspectExecution(lesson, 1))
    assert.match(second, /A\[0\] > A\[1\] → đúng/)
    assert.match(second, /comparisons: 0 → 1/)
    const last = lesson.steps.length - 1
    assert.match(explainStep(lesson, last, inspectExecution(lesson, last)), /Trace đã tới bước cuối/)
  })
}

test('Execution Inspector reports actual sorting comparisons and Bubble Sort early exit', () => {
  const expected = {
    'selection-sort': ['A[1] < A[0] → đúng', 'A[2] < A[1] → sai', 'A[2] < A[1] → đúng'],
    'insertion-sort': ['A[0] > key → đúng', 'A[1] > key → đúng', 'A[0] > key → sai'],
    'quick-sort': ['A[0] < pivot → sai', 'A[1] < pivot → đúng'],
    'merge-sort': ['B[0] <= B[1] → sai', 'B[0] <= B[2] → đúng', 'B[1] <= B[2] → sai'],
    'bubble-sort': [
      'A[0] > A[1] → đúng', 'A[1] > A[2] → đúng', 'swapped == false → sai',
      'A[0] > A[1] → sai', 'swapped == false → đúng',
    ],
  }
  for (const [id, decisions] of Object.entries(expected)) {
    const opponent = id === 'bubble-sort' ? 'merge-sort' : 'bubble-sort'
    const [trace] = createComparison('sorting', [id, opponent], { values: [4, 1, 3] })
    assert.deepEqual(trace.steps.map((_, i) => inspectExecution(trace, i).decision).filter(Boolean), decisions, id)
  }
})

test('Execution Inspector distinguishes successful, rejected and stale Dijkstra heap work', () => {
  const [trace] = createComparison('paths', ['dijkstra', 'bellman-ford'], {
    size: 5,
    edges: [[0, 1, 4], [0, 2, 0], [2, 1, 1], [1, 3, 2], [2, 3, 7], [1, 2, 6]],
    source: 'v1',
    directed: true,
  })
  const inspect = phase => trace.steps.flatMap((step, index) =>
    step.phase === phase ? [inspectExecution(trace, index).decision] : [],
  )
  assert.deepEqual(Object.values(trace.result), [0, 1, 0, 3, Infinity])
  assert.deepEqual(inspect('inspect'), [
    'distance[vertex] + weight < distance[neighbor] → đúng',
    'distance[vertex] + weight < distance[neighbor] → đúng',
    'distance[vertex] + weight < distance[neighbor] → đúng',
    'distance[vertex] + weight < distance[neighbor] → đúng',
    'distance[vertex] + weight < distance[neighbor] → sai',
    'distance[vertex] + weight < distance[neighbor] → đúng',
  ])
  assert.deepEqual(inspect('stale'), [
    'queuedDistance != distance[vertex] → đúng',
    'queuedDistance != distance[vertex] → đúng',
  ])
})
