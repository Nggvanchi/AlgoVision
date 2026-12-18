import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { topics, topicById, topicByRoute } from '../src/lessons/catalog.js'
import { knowledgeByTopic } from '../src/lessons/knowledge.js'
import * as traces from '../src/algorithms/r2-linear-traces.js'
import { linearPseudocode } from '../src/algorithms/r2-linear-traces.js'
import { createR2LessonController } from '../src/lessons/lesson-controller.js'
import { createR2Lesson, supportedLessonIds, linearLessonIds } from '../src/lessons/lesson-traces.js'
import { insertArrayElement, updateStaticArray, appendDynamicArray, updateMatrixElement } from '../src/structures/array.js'
import { pushStackElement } from '../src/structures/stack.js'
import { dequeueQueue } from '../src/structures/queue.js'
import { LinkedList } from '../src/structures/linkedList.js'

// R2 catalog.
{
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
}

// R2 lesson controller.
{
  function fixture() {
    const pending = new Map(); let serial=0, changes=0
    const scheduler = { schedule(fn){const id=++serial;pending.set(id,fn);return id},cancel(id){pending.delete(id)} }
    const lesson=createR2LessonController({scheduler,onChange:()=>changes++})
    function tick(){for(const [id,fn] of [...pending]){pending.delete(id);fn()}}
    return {lesson,pending,tick,changes:()=>changes}
  }
  test('17 lessons generate independent real traces without loading fixtures',()=>{
    assert.equal(supportedLessonIds.length,17)
    for(const id of supportedLessonIds){const a=createR2Lesson(id),b=createR2Lesson(id);assert.deepEqual(a,b);assert.ok(a.steps!==b.steps)}
    assert.throws(()=>createR2Lesson('unknown'),RangeError)
  })
  test('Changing tabs pauses playback and preserves the step with one scheduler',()=>{
    const {lesson,pending,tick}=fixture();lesson.open('array',{reference:false});lesson.command('toggle');assert.equal(pending.size,1)
    tick();assert.equal(lesson.getSnapshot().stepIndex,1);assert.equal(pending.size,1)
    lesson.selectTab('know');assert.equal(pending.size,0);lesson.command('next');assert.equal(lesson.getSnapshot().stepIndex,1)
    lesson.selectTab('run');assert.equal(lesson.getSnapshot().stepIndex,1);assert.equal(lesson.getSnapshot().state,'paused')
    lesson.command('toggle');assert.equal(pending.size,1);lesson.dispose();assert.equal(pending.size,0)
  })
  test('Changing lessons preserves position and stops timers; invalid lessons preserve state',()=>{
    const {lesson,pending}=fixture();lesson.open('queue');assert.equal(lesson.getSnapshot().stepIndex,3)
    lesson.command('reset');lesson.command('next');lesson.command('toggle');assert.equal(pending.size,1)
    assert.throws(()=>lesson.open('unknown'));assert.equal(lesson.getSnapshot().lesson.topic.id,'queue');assert.equal(pending.size,1)
    lesson.open('matrix');assert.equal(pending.size,0);lesson.selectTab('know');lesson.open('queue');assert.equal(lesson.getSnapshot().stepIndex,1)
    lesson.open('matrix');assert.equal(lesson.getSnapshot().tab,'know');lesson.dispose()
  })
  test('Seek cancels the timer, replay restarts and reset returns to the first step',()=>{
    const {lesson,pending,tick}=fixture();lesson.open('static-array');lesson.command('toggle');lesson.command('seek',999);assert.equal(pending.size,0);assert.equal(lesson.getSnapshot().state,'completed')
    lesson.command('toggle');assert.equal(lesson.getSnapshot().stepIndex,0);assert.equal(pending.size,1)
    for(let i=0;i<4;i++)tick();assert.equal(pending.size,0);assert.equal(lesson.getSnapshot().state,'completed');lesson.command('reset');assert.equal(lesson.getSnapshot().stepIndex,0)
    lesson.dispose()
  })
}

// R2 linear traces.
{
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
}

// R2 lesson traces.
{
  const fixture = JSON.parse(readFileSync(new URL('./fixtures/r2-reference.json', import.meta.url)))

  test('42 linear steps match the source length and line mapping with computed values',()=>{
    let count=0
    for(const id of linearLessonIds){
      const lesson=createR2Lesson(id), ref=fixture.topics.find(t=>t.id===id)
      assert.equal(lesson.steps.length,ref.stepCount);assert.deepEqual(lesson.steps.map(step=>step.pseudocodeLine),ref.lines)
      assert.equal(lesson.topic.referenceStep,ref.referenceStep);assert(lesson.steps[ref.referenceStep]);count+=lesson.steps.length
    }
    assert.equal(count,42)
  })
  test('Important intermediate snapshots match source data',()=>{
    assert.deepEqual(createR2Lesson('array').steps.slice(2,6).map(s=>s.values),[[10,20,30,40,50,50],[10,20,30,40,40,50],[10,20,30,30,40,50],[10,20,20,30,40,50]])
    assert.deepEqual(createR2Lesson('dynamic-array').steps.slice(2,6).map(s=>s.values),[[null,null,null,null],[10,20,null,null],[10,20,null,null],[10,20,30,null]])
    const linked=createR2Lesson('linked-list').steps;assert.deepEqual(linked[3].values,[10,20,30]);assert.equal(linked[3].pendingValue,15);assert.equal(linked[3].pendingNext,linked[3].nodeIds[1]);assert.deepEqual(linked[4].values,[10,15,20,30])
    const queue=createR2Lesson('queue').steps;assert.equal(queue[2].removedValue,10);assert.deepEqual(queue[3].values,[20,30]);assert.equal(queue[3].front,0)
  })

  test('All 240 generated steps preserve reference line mapping and completion', () => {
    let total = 0
    for (const id of supportedLessonIds) {
      const lesson = createR2Lesson(id), ref = fixture.topics.find(t => t.id === id)
      assert.equal(lesson.steps.length, ref.stepCount)
      assert.deepEqual(lesson.steps.map(s => s.pseudocodeLine), ref.lines)
      assert.equal(lesson.code.length, ref.code.length)
      assert.deepEqual(lesson.steps.map(s => s.finished === true), lesson.steps.map((_, i) => i === lesson.steps.length - 1))
      total += lesson.steps.length
    }
    assert.equal(total, 240)
  })
}
