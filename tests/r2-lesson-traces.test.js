import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createR2Lesson, supportedLessonIds, linearLessonIds } from '../src/lessons/lesson-traces.js'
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
