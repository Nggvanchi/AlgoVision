import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { topics, topicById, topicByRoute } from '../src/lessons/catalog.js'
import { knowledgeByTopic } from '../src/lessons/knowledge.js'
import { linearPseudocode } from '../src/algorithms/r2-linear-traces.js'
const englishLinearCode = {
  array: ['B ← copy(A)', 'for j = n−1 down to i:', '    B[j+1] ← B[j]', 'B[i] ← x', 'return B'],
  'static-array': ['require 0 ≤ i < n', 'B ← copy(A)', 'B[i] ← x', 'return B'],
  'dynamic-array': ['if size == capacity:', '    B ← allocate(2 × capacity)', '    copy A[0..size−1] into B', '    A ← B; capacity ← 2 × capacity', 'A[size] ← x', 'size ← size + 1'],
  matrix: ['validate row r and column c', 'k ← r × columns + c', 'B ← copy(A)', 'B[k] ← x', 'return B'],
  stack: ['validate stack and x', 'B ← copy(stack)', 'append x to B', 'return B'],
  queue: ['require queue is not empty', 'x ← queue[0]', 'B ← queue[1..n−1]', 'return (B, x)'],
  'linked-list': ['prev ← node at index i−1', 'p ← createNode(x)', 'p.next ← prev.next', 'prev.next ← p', 'size ← size + 1'],
}
const fixture = JSON.parse(readFileSync(new URL('./fixtures/r2-reference.json', import.meta.url)))

test('R2 catalogue has 17 topics, 34 pages and 240 reference steps', () => {
  assert.equal(topics.length,17)
  assert.equal(topics.filter(t=>t.category==='structures').length,10)
  assert.equal(topics.filter(t=>t.category==='algorithms').length,7)
  assert.deepEqual(topics.flatMap(t=>t.pdfPages),Array.from({length:34},(_,i)=>i+1))
  assert.equal(fixture.topics.reduce((n,t)=>n+t.stepCount,0),240)
  assert.equal(new Set(topics.map(t=>t.id)).size,17)
  assert.equal(new Set(topics.map(t=>t.route)).size,17)
  for(const ref of fixture.topics) {
    const {id,name,subtitle,category,route,referenceStep,pdfPages}=ref
    assert.deepEqual(topicById(id),{id,name,subtitle,category,route,referenceStep,pdfPages})
    assert.equal(topicByRoute(route),topicById(id))
    assert.deepEqual(knowledgeByTopic(id),ref.knowledge)
    assert.equal(ref.lines.length,ref.stepCount); assert.equal(ref.messages.length,ref.stepCount)
    if(Object.hasOwn(linearPseudocode,id)){ assert.equal(linearPseudocode[id].length,ref.code.length); assert.deepEqual(linearPseudocode[id],englishLinearCode[id]) }
  }
})
test('Catalogue is immutable; invalid routes and keys do not access the prototype',()=>{
  assert(Object.isFrozen(topics));assert(Object.isFrozen(topics[0]));assert(Object.isFrozen(topics[0].pdfPages))
  for(const key of ['__proto__','constructor','invalid',null]){
    assert.equal(topicById(key),null);assert.equal(topicByRoute(key),null);assert.equal(knowledgeByTopic(key),null)
  }
})
