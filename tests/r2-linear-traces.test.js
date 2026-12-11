import test from 'node:test'
import assert from 'node:assert/strict'
import * as traces from '../src/algorithms/r2-linear-traces.js'
import { readFileSync } from 'node:fs'
import { insertArrayElement, updateStaticArray, appendDynamicArray, updateMatrixElement } from '../src/structures/array.js'
import { pushStackElement } from '../src/structures/stack.js'
import { dequeueQueue } from '../src/structures/queue.js'
import { LinkedList } from '../src/structures/linkedList.js'

const reference = JSON.parse(readFileSync(new URL('./fixtures/r2-reference.json', import.meta.url)))
const fixtures = [
  ['array', () => traces.traceArrayInsert(Object.freeze([10,20,30,40,50]),1,15), [10,15,20,30,40,50]],
  ['static-array', () => traces.traceStaticUpdate(Object.freeze([10,20,30,40,50]),2,99), [10,20,99,40,50]],
  ['dynamic-array', () => traces.traceDynamicAppend(Object.freeze({values:Object.freeze([10,20]),capacity:2,copyCount:0}),30), [10,20,30,null]],
  ['matrix', () => traces.traceMatrixUpdate(Object.freeze([10,20,30,40,50,60]),1,2,99), [10,20,30,40,50,99]],
  ['stack', () => traces.traceStackPush(Object.freeze([10,20,30]),40), [10,20,30,40]],
  ['queue', () => traces.traceQueueDequeue(Object.freeze([10,20,30])), [20,30]],
  ['linked-list', () => traces.traceLinkedInsert(Object.freeze([10,20,30]),1,15), [10,15,20,30]],
]
for (const [id, create, expected] of fixtures) {
  test(`${id}: dòng mã giả R2, kết quả độc lập, snapshot bất biến`, () => {
    const steps = create(); const ref = reference.topics.find(x => x.id === id)
    assert.deepEqual(steps.map(s => s.pseudocodeLine), ref.lines)
    assert.deepEqual(steps.map(s => s.finished), steps.map((_,i) => i === steps.length-1))
    assert.deepEqual(steps.at(-1).values, expected)
    for(const step of steps) { assert(Object.isFrozen(step)); assert(Object.isFrozen(step.values)); assert(step.message.length > 0) }
    assert.throws(() => { steps[0].values[0] = 100 }, TypeError)
    assert.deepEqual(create(),steps)
  })
}
test('Array shifts from the end, preserving snapshots and core results at every index', () => {
  for(const values of [[],[2],[2,2,3],[5,-1,0,3]]) for(let i=0;i<=values.length;i++) {
    const original = [...values]; const steps=traces.traceArrayInsert(Object.freeze(values),i,9)
    assert.equal(steps.length,values.length-i+4)
    assert.deepEqual(steps.at(-1).values,insertArrayElement(values,i,9))
    assert.deepEqual(values,original)
    for(let j=0;j<values.length-i;j++) assert.equal(steps[j+2].activeIndex,values.length-j)
  }
})
test('Static and matrix updates preserve all other cells at every valid index', () => {
  const a=[10,20,30,40,50], m=[10,20,30,40,50,60]
  for(let i=0;i<5;i++) assert.deepEqual(traces.traceStaticUpdate(a,i,-9).at(-1).values,updateStaticArray(a,i,-9))
  for(let r=0;r<2;r++) for(let c=0;c<3;c++) assert.deepEqual(traces.traceMatrixUpdate(m,r,c,-9).at(-1).values,updateMatrixElement(m,r,c,-9))
})
test('Dynamic array resize and non-resize copy counts match the core', () => {
  for(const capacity of [2,4,8,16,32,64]) for(const size of [0,capacity-1,capacity]) {
    const input={values:Array.from({length:size},(_,i)=>i),capacity,copyCount:capacity-2}
    if(capacity===64 && size===64){assert.throws(()=>traces.traceDynamicAppend(input,99),RangeError);continue}
    const expected=appendDynamicArray(input,99), steps=traces.traceDynamicAppend(input,99), last=steps.at(-1)
    assert.equal(last.capacity,expected.capacity);assert.equal(last.copyCount,expected.copyCount);assert.equal(last.size,expected.values.length)
    assert.deepEqual(last.values.slice(0,last.size),expected.values)
    assert.equal(steps.length,size===capacity?7:4)
  }
})
test('Stack and queue preserve LIFO/FIFO order and removed values',()=>{
  for(const a of [[1],[1,1,2],[3,-4,0]]){
    assert.deepEqual(traces.traceStackPush(a,9).at(-1).values,pushStackElement(a,9))
    const last=traces.traceQueueDequeue(a).at(-1), expected=dequeueQueue(a)
    assert.deepEqual(last.values,expected.queue);assert.equal(last.removedValue,expected.dequeuedValue)
  }
  assert.deepEqual(traces.traceStackPush([],9).at(-1).values,[9])
})
test('Linked list preserves IDs, pending links and boundary insertions',()=>{
  for(const a of [[],[1],[1,1,2]]) for(let i=0;i<=a.length;i++){
    const steps=traces.traceLinkedInsert(a,i,9), list=new LinkedList(a), expected=list.insertAt(i,9)
    assert.deepEqual(steps.at(-1).values,expected)
    const first=steps[0], last=steps.at(-1)
    assert.deepEqual(last.nodeIds.filter(id=>id!==last.insertedId),first.nodeIds)
    assert.equal(new Set(last.nodeIds).size,last.nodeIds.length)
    assert.equal(steps[3].pendingNext,first.nodeIds[i]??null)
    assert.equal(last.head,last.nodeIds[0]);assert.equal(last.size,a.length+1)
  }
})
test('Invalid input is rejected without generating fake traces',()=>{
  for(const fn of [()=>traces.traceArrayInsert([1],2,9),()=>traces.traceStaticUpdate([1],0,9),()=>traces.traceDynamicAppend({values:[],capacity:3,copyCount:1},9),()=>traces.traceMatrixUpdate([1,2,3,4,5,6],2,0,9),()=>traces.traceStackPush([1],NaN),()=>traces.traceQueueDequeue([]),()=>traces.traceLinkedInsert([1],-1,9)]) assert.throws(fn)
})


test('Final highlights retain the actual written index for different valid inputs', () => {
  for (const input of [[], [7], [7,8,9]]) {
    for (let i=0;i<=input.length;i++) {
      const a=traces.traceArrayInsert(input,i,42)
      assert.equal(a.at(-1).activeIndex,i)
      assert.deepEqual(a.at(-1).values,insertArrayElement(input,i,42))
    }
    const stack=traces.traceStackPush(input,42)
    assert.equal(stack.at(-1).activeIndex,input.length)
  }
  for(let i=0;i<5;i++) assert.equal(traces.traceStaticUpdate([7,8,9,10,11],i,42).at(-1).activeIndex,i)
  for(let r=0;r<2;r++) for(let c=0;c<3;c++) assert.equal(traces.traceMatrixUpdate([1,2,3,4,5,6],r,c,42).at(-1).activeIndex,r*3+c)
  for(const size of [0,1,2,3,4]) {
    const input={values:Array.from({length:size},(_,i)=>i),capacity:4,copyCount:2}
    const steps=traces.traceDynamicAppend(input,42)
    assert.equal(steps.at(-1).activeIndex,size)
    assert.equal(steps.at(-1).values[size],42)
  }
})
