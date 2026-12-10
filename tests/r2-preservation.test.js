import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { createR2Lesson, englishPseudocodeLine, supportedLessonIds } from '../src/lessons/lesson-traces.js'

const accentedLatin = /[À-ÖØ-öø-ɏ\u1e00-\u1eff]/u

test('All existing pseudocode exports can be rendered in English without changing line counts', async () => {
  const algorithms = new URL('../src/algorithms/', import.meta.url)
  let checked = 0
  for (const name of readdirSync(algorithms).filter(name => name.endsWith('.js'))) {
    const module = await import(new URL(name, algorithms))
    for (const [key, code] of Object.entries(module)) {
      if (!key.endsWith('Pseudocode') || !Array.isArray(code)) continue
      const lines = code.map(englishPseudocodeLine)
      assert.equal(lines.length, code.length)
      assert(lines.every(line => !accentedLatin.test(line)), `${name}/${key}: ${lines.join('\n')}`)
      checked++
    }
  }
  assert(checked > 20)
  for (const id of supportedLessonIds) assert(createR2Lesson(id).code.every(line => !accentedLatin.test(line)), id)
  assert.equal(englishPseudocodeLine('while Q không rỗng:'), 'while Q is not empty:')
  assert.equal(englishPseudocodeLine('    thay z bằng con duy nhất của z'), '    replace z with its only child')
})

test('Reference outputs have independent expected values, counters, topology and traversal order', () => {
  const last = id => createR2Lesson(id).steps.at(-1)
  for (const id of ['bubble-sort','selection-sort','insertion-sort']) assert.deepEqual(last(id).array,[12,24,30,36,42,48,54,60])
  assert.equal(last('linear-search').foundIndex,2);assert.equal(last('binary-search').foundIndex,6)
  const bst=last('bst');assert.equal(bst.tree.nodes[bst.foundId].value,30);assert.equal(bst.comparisons,3)
  const hash=last('hash-table');assert.deepEqual(hash.table.buckets[2].map(e=>e.key),[2,7,12]);assert.equal(hash.comparisons,2)
  assert.deepEqual(last('graph').outputIds,['v2','v3'])
  const bfs = last('bfs'), dfs = last('dfs')
  assert.deepEqual(bfs.distance,{v1:0,v2:1,v3:1,v4:2,v5:2})
  assert.deepEqual(bfs.orderIds,['v1','v2','v3','v4','v5'])
  assert.deepEqual(dfs.visitedIds,['v1','v2','v4','v3','v5'])
  assert.deepEqual(dfs.discovery,{v1:1,v2:2,v3:6,v4:3,v5:7})
})

test('Lesson routing distinguishes Graph, BFS, DFS and ignores unrelated routes', async () => {
  const { resolveLessonId } = await import('../src/lessons/shell.js')
  assert.equal(typeof resolveLessonId, 'function')
  for (const [spec, operation, expected] of [
    ['structure:graph', 'neighbors', 'graph'], ['structure:graph', 'bfs', 'bfs'],
    ['structure:graph', 'dfs', 'dfs'], ['structure:graph', 'has-edge', 'graph'],
    ['structure:array', 'dfs', 'array'], ['sorting:bubble', null, 'bubble-sort'],
    ['searching:binary', null, 'binary-search'], [null, null, null],
    ['unknown:array', null, null], ['structure:unknown', null, null],
  ]) assert.equal(resolveLessonId(spec, operation), expected)
})
