import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sceneForStep, fitStatusChips } from '../src/lessons/scene.js'
import { linearScene } from '../src/lessons/scene-linear.js'
import { createR2Lesson, supportedLessonIds, linearLessonIds } from '../src/lessons/lesson-traces.js'
import { traceArrayInsert, traceLinkedInsert, traceStackPush } from '../src/algorithms/r2-linear-traces.js'
const cells = scene => scene.marks.filter(mark=>mark.tag==='rect'&&(Object.hasOwn(mark.attrs,'data-index')||Object.hasOwn(mark.attrs,'data-node-id')))
test('All seven linear examples generate finite primitives without prebuilt markup',()=>{
  for(const id of linearLessonIds)for(const step of createR2Lesson(id).steps){
    const scene=linearScene(step);assert.deepEqual(scene,linearScene(step));assert(scene.width>=646&&scene.height>=313)
    assert.equal(cells(scene).length,step.values.length+(step.pendingValue!==undefined?1:0))
    for(const mark of scene.marks){assert(['rect','line','text'].includes(mark.tag));for(const value of Object.values(mark.attrs))if(typeof value==='number')assert(Number.isFinite(value));assert(!Object.keys(mark.attrs).some(k=>k.startsWith('on')))}
  }
})
test('Reference array insertion cell matches R2 coordinates and size',()=>{
  const a=createR2Lesson('array'), active=cells(linearScene(a.steps[6]))[1].attrs
  assert.deepEqual([active.x,active.y,active.width,active.height,active.fill],[164,124,72,59,'#FFF0C8'])
})
test('Dynamic copy highlights two cells; empty cells differ; matrix index is correct',()=>{
  const dynamic=cells(linearScene(createR2Lesson('dynamic-array').steps[3]));assert.deepEqual(dynamic.map(c=>c.attrs.fill),['#FFF0C8','#FFF0C8','#EDEEF2','#EDEEF2'])
  const matrix=cells(linearScene(createR2Lesson('matrix').steps[4]));assert.deepEqual([matrix[5].attrs.x,matrix[5].attrs.y,matrix[5].attrs.fill],[360,141,'#FFF0C8'])
})
test('Linked list pending ID is stable; long data extends the view without overlapping cells',()=>{
  const scene=linearScene(traceLinkedInsert([1,2,3],1,9)[3]);assert.equal(cells(scene)[3].attrs['data-node-id'],'n4')
  const long=Array.from({length:20},(_,i)=>i)
  assert(linearScene(traceArrayInsert(long,0,99).at(-1)).width>646)
  assert(linearScene(traceStackPush(long,99).at(-1)).height>313)
})

test('All 240 snapshots render finite deterministic SVG primitives', () => {
  let count=0
  for(const id of supportedLessonIds) for(const step of createR2Lesson(id).steps) {
    const scene=sceneForStep(step);assert.deepEqual(scene,sceneForStep(step));assert(scene.marks.length>0)
    for(const mark of scene.marks){assert(['rect','circle','line','text'].includes(mark.tag));for(const value of Object.values(mark.attrs))if(typeof value==='number')assert(Number.isFinite(value));assert(!Object.keys(mark.attrs).some(k=>k.startsWith('on')))}
    count++
  }
  assert.equal(count,240)
})

// Independent source oracle: primitive coordinates relative to panel origin (56, 326),
// extracted from the SHA-pinned HTML, not from production renderer output.
const reference = JSON.parse(readFileSync(new URL('./fixtures/r2-reference.json', import.meta.url)))
for (const ref of reference.topics.filter(topic => topic.referencePrimitives)) {
  test(`${ref.id}: reference cells and labels match geometry and semantic colors`, () => {
    const step = createR2Lesson(ref.id).steps[ref.referenceStep]
    const scene = sceneForStep(step)
    const actual = cells(scene).map(({attrs: a}) => [a.x, a.y, a.width, a.height, a.fill, a.stroke, a['stroke-width']])
    const round = row => row.map(v => typeof v === 'number' ? Math.round(v * 10000) / 10000 : v)
    assert.deepEqual(actual.map(round), ref.referencePrimitives.cells.map(round))
    const labels = scene.marks.filter(m => m.tag === 'text').slice(0, 16).map(({attrs: a, text}) => [a.x, a.y, a['font-size'], text])
    assert.deepEqual(labels.map(round), ref.referencePrimitives.labels.map(round))
  })
}

for (const ref of reference.topics.filter(topic => topic.referenceScene)) {
  test(`${ref.id}: reference shapes, labels and graph edges agree with source`, () => {
    const scene = sceneForStep(createR2Lesson(ref.id).steps[ref.referenceStep])
    const shapes = scene.marks.filter(m => m.tag === 'circle' || (m.tag === 'rect' && m.attrs.fill !== '#EEE8FC')).map(({tag,attrs:a}) => tag === 'circle'
      ? [tag,a.cx,a.cy,a.r,null,a.fill,a.stroke,a['stroke-width']]
      : [tag,a.x,a.y,a.width,a.height,a.fill,a.stroke,a['stroke-width']])
    const labels = scene.marks.filter(m => m.tag === 'text' && m.attrs.x !== 53).map(({attrs:a,text}) => [a.x,a.y,a['font-size'],text,a.fill,a['text-anchor']])
    const canonical = rows => rows.map(row => JSON.stringify(row)).sort()
    assert.deepEqual(canonical(shapes), canonical(ref.referenceScene.shapes))
    assert.deepEqual(canonical(labels), canonical(ref.referenceScene.labels))
    if (ref.referenceScene.edges.length) {
      const edges = scene.marks.filter(m => m.tag === 'line').map(({attrs:a}) => [a.x1,a.y1,a.x2,a.y2,a.stroke,a['stroke-width']])
      assert.deepEqual(canonical(edges), canonical(ref.referenceScene.edges))
    }
  })
}

// Chip width is typography-dependent; verify position and wording separately.
test('All 15 reference status chips preserve text and vertical position', () => {
  const entries = reference.topics.filter(ref => ref.referenceChip)
  assert.equal(entries.length, 15)
  for (const ref of entries) {
    const {marks} = sceneForStep(createR2Lesson(ref.id).steps[ref.referenceStep])
    const chip = marks.find(m => m.tag === 'rect' && m.attrs.fill === '#EEE8FC')
    const label = marks.find(m => m.tag === 'text' && m.attrs.x === 53 && m.attrs.y === chip.attrs.y + 20)
    assert.equal(chip.attrs.y, ref.referenceChip.y, ref.id)
    assert.equal(label.text, ref.referenceChip.label, ref.id)
  }
})

// Geometry APIs are injected here; real browser font measurements remain a separate gate.
test('Status chip fits measured text with two 14px insets, independent of label length', () => {
  const widths = []
  const rect = { getAttribute: () => '39', setAttribute: (key, value) => { assert.equal(key, 'width'); widths.push(Number(value)) } }
  const label = { getComputedTextLength: () => 148.5, previousElementSibling: rect }
  const scene = { querySelectorAll: () => [label] }
  fitStatusChips(scene)
  assert.deepEqual(widths, [176.5])
  label.getComputedTextLength = () => 25
  fitStatusChips(scene)
  assert.deepEqual(widths, [176.5, 60])
})

test('Status chip keeps fallback for hidden or unavailable geometry, then refits after display', () => {
  const widths = []
  const rect = { setAttribute: (_, value) => widths.push(Number(value)) }
  const label = { previousElementSibling: rect }
  const scene = { querySelectorAll: () => [label] }
  fitStatusChips(scene)
  for (const value of [0, NaN, Infinity, -1]) {
    label.getComputedTextLength = () => value
    fitStatusChips(scene)
  }
  assert.deepEqual(widths, [])
  label.getComputedTextLength = () => 250
  fitStatusChips(scene)
  assert.deepEqual(widths, [278])
})
