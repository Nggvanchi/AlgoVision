import test from 'node:test'
import assert from 'node:assert/strict'
import { createR2LessonController } from '../src/lessons/lesson-controller.js'
import { createR2Lesson, supportedLessonIds } from '../src/lessons/lesson-traces.js'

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
