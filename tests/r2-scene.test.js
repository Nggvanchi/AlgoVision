import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { topics } from '../src/lessons/catalog.js'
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

// Historical Windows-regression digest: 68ead75df911a2d33164ec307d6f95ad1041979bf668e53cf3cec2523cee06e6.
// Owner-approved presentation corrections change exactly 21 scenes and five final highlight fields.
// The independent HTML oracle and historical lesson digest below remain separate from this exact regression.
test('Design fidelity correction preserves the exact corrected 240-step lesson and scene contract', () => {
  const data = topics.map(({ id }) => {
    const lesson = createR2Lesson(id)
    return { lesson, scenes: lesson.steps.map(sceneForStep) }
  })
  assert.equal(data.reduce((count, entry) => count + entry.scenes.length, 0), 240)
  assert.equal(createHash('sha256').update(JSON.stringify(data) + '\n').digest('hex'),
    '696dce7571f51bcfe17e8e0bd0e7c55537ab4a7035431f9ed45805ab78490f60')
})

test('Renderer preserves oversized width and height, resets ordinary view and replaces stale SVG', async () => {
  const { Window } = await import('happy-dom')
  const { renderR2Scene } = await import('../src/lessons/scene.js')
  const window = new Window(), host = window.document.createElement('div')
  try {
    const long = Array.from({length:20},(_,i)=>i)
    for (const step of [traceArrayInsert(long,0,99).at(-1),traceStackPush(long,99).at(-1)]) {
      renderR2Scene(host,step)
      assert.equal(host.children.length,1)
      const svg=host.firstElementChild, expected=sceneForStep(step)
      assert.equal(svg.getAttribute('viewBox'),`0 0 ${expected.width} ${expected.height}`)
      assert(svg.hasAttribute('data-oversized'))
      assert.equal(svg.getAttribute('role'),'img')
      assert(svg.getAttribute('aria-label').includes(step.message))
    }
    renderR2Scene(host,createR2Lesson('array').steps[0])
    assert.equal(host.children.length,1)
    assert(!host.firstElementChild.hasAttribute('data-oversized'))
  } finally { await window.happyDOM.close() }
})

test('Missing native SVG measurement leaves status chip width untouched', () => {
  const label = { previousElementSibling: { setAttribute() { assert.fail('Unexpected width update') } } }
  fitStatusChips({ querySelectorAll: () => [label] })
})

// Independent projection from SHA-pinned AlgoVision-R2-tuong-tac.html, not the candidate.
// SHA-256 prefixes cover translated, rounded primitive geometry, colors and labels.
// Measured status chip width is intentionally excluded; browser font layout is a separate gate.
const sourceDigests = {
  'array': [
    '8ad4f93f1edf5ff14e51d50c202d5bf68ad4f93f1edf5ff14e51d50c202d5bf6279be0202cd3bf7b7360bf2de77f2a81',
    'dc4a70263509f7e2876db82d9b2cd1c9b2e4566d8440a327a25bc62f8318163bda9462eb44ee2a088e4d0157f1e37d7d',
    '2feba950fbd8fe354bf7931375a4c7d81d9980bd63b90217fb95858879eb9693',
  ].join(''),
  'static-array': [
    '8ad4f93f1edf5ff14e51d50c202d5bf644509640b589299c18188976069246005d79236dfcffc6ccc1344cc2abb4d8f0',
    'e14f7412d75a1367c3d9657800cf8fc3d259c6501e39873eaeb56b690455e186',
  ].join(''),
  'dynamic-array': [
    '98d7def5a26dee4ed55b635847b7adb54f36230d1937481ea10200d70ecbacc5970816378a30ee81045650bac0313d3f',
    '0360aca1f27381d10e69e391641bd1bed05c079774c74b9dc946bf5a937035650cb4d661e8addc818c2d7c757b48ed14',
    '3e0a18d59b6fd880eb746f02e7909488',
  ].join(''),
  'matrix': [
    '2fa702bb5eba100ed3f7c4978b024f678f40befaacec7ab09248156d2ea57871fb36b220c21dc54361e8bcbc4907e831',
    '2fa702bb5eba100ed3f7c4978b024f67ab89d08bfc53a12723b17cdc0049883a93d6a42d15f5a00c781846bf103385f2',
  ].join(''),
  'stack': [
    '7acf0df49f37c32e888a56032ce45d437acf0df49f37c32e888a56032ce45d437acf0df49f37c32e888a56032ce45d43',
    '59db7f45a02325ac15269d92dbe74fbe59db7f45a02325ac15269d92dbe74fbe',
  ].join(''),
  'queue': [
    '432ef383a03d3ed7acce7a5a615641f0432ef383a03d3ed7acce7a5a615641f0c7fbddd76d2c159288ffc7de65ead7b8',
    '04ca79f5801db2e15180acc5918b12ec8baa5e1ba8edbb4d4fd56b489e54d862',
  ].join(''),
  'linked-list': [
    '29480ccf07d714ed27eb1bc8a00c161f3490ebbd76e7f704e916bf900c705685a81e1cfa76e91a1547847fbfb3ec8742',
    '653dbd150389062d5a569f66894566020f1f5ed4ec3dc43c330c37fa09d2a0ad0f1f5ed4ec3dc43c330c37fa09d2a0ad',
  ].join(''),
  'bst': [
    '49b833be453c493da3e93419f53b80a6b10e43438c0f4b720f26f852d15b40a354af964d9e93d7ae36c39aac2eebd7af',
    'c8f61e60aa5bb1f359c59f93555e3d09',
  ].join(''),
  'hash-table': [
    '94d080b3f440623c7a20fb494ac39fb1a1b7e28e261f42cdac554efcbfdca7361ed7564bc62114a13296375927ce8f07',
    '618d696bb4bb6547c0b426f1b02b0359f67c5bf556c76cd695ed2314753e79fc',
  ].join(''),
  'graph': [
    'eaca117c89d555ee77dea01d81c27adfeaca117c89d555ee77dea01d81c27adffdb565a8a9d9c5b944bc6f62125a7b6c',
    '53017f9616e44ea367fc7c5bb5902b8c3ada55a4692cd04b3530b252543e7048',
  ].join(''),
  'bubble-sort': [
    'feea25f270545e3c3d273cda6d6b5597236effc0889e00d8bb2d60d2b31dc054f2232ac17f86c8a3f26a5473a519f8ed',
    'afedbf60d8d1e1b3b8f2f4df37edc67dac0266bc251db7fc192da6e4b69af2c9b95dd2863875cc8c3b83073af7e6458f',
    'b1b18915667da98c7b8cad3bf57186942005c3a0a8702e6fc0db24607e722bec4a50efcc92a21c979ebc6a2cc7a6e1d7',
    '9163906a6603dbcbab16054362c78580783aee881f2ad926cc43a3b310689e183130b4133b9b6e8266703332f585013b',
    '7319d1bac7562ade0b2cced2de0564a20e6ae1a1b64d67ea04607f460bca4c4d85bf4558dce0290c5c20ecc424de5c7f',
    '1da7608114cf06f21c6b341090a15bc95324d0d7d988dbc9f367c4389e0bd5fc72c06644d126c3646966683042235141',
    'b9b07a53b478a015254354f2c7060973fa6138ae6a27b2760fcff5400b13c598eb61b289e1c288338baf9d60d2119fc6',
    'ff690c965e33d4de1be19ffd09e35a96841294271ab6e5b1ae3509952e4bfe3b11b6a0b41ddd43604b545fb15b31e6e6',
    'c24ed07ccbad49129c0ed715c089c34263e798c22a56584119bd17736cd6a16c49a0779fb148e734c138864394beb05f',
    'fe83881ade8964c0ce0b73a799f69d661ac97b5134a47baf747141302f9efb83606bc5314e3b309ef45693bf604787a7',
    '2d2d3272f96b71e3773ea0ceb7c3d5f65ebc435aad309ca70b767f3cc465af6edf03d51379fc785e72efe6a4a725ce2b',
    'da872a3f2ce05b31e9059eb751b7321737044c6b97a9dd1c144da13fd32e1e368b326ec7d14e56444f80583a9bd10c44',
    'a5dc6e083a975c3c4aaa7d7841072a5b4a5065c6741d0b2aaf246d3c97dd52682b93ea58f592eef8d505d583912acfa5',
    '8680a90e27a7b1330614d5f8cc91de582dedf44d7fa1d9501dba06989b7ee2f2c3e30d3c3d48d53cae328ea1016f2abc',
    'ba2fd0f8c36448454ddb412c643153bfba2fd0f8c36448454ddb412c643153bf',
  ].join(''),
  'selection-sort': [
    'feea25f270545e3c3d273cda6d6b5597236effc0889e00d8bb2d60d2b31dc054c7de1909d2208ee270b5d01236f3038f',
    '5b1ed87113b02ddbc5f0dd97384d7bf9739930566592e24f1d9fa10999739bdd81e9917a3052b206c7591e6d5ca0d98f',
    '53d626255b0df56d34419d40c99e52e9216ad32bfe91137c524897620f618b6db9b712a2115a271fe8c86f3db4e104e1',
    'ca13c2b8c1a8e5b253e9b9d10ed27c203bc248863ccbe302de9facfe1b4e97890ac7b258ce6543398b9a1f30ccf7f4c9',
    '5c95b275d80002c6ba78f9aa330bc66f3c839502842e09b53c218825681ae43257e37bbf883c7191b05782eded359643',
    '625646f4413cecd83907d6e586d797972c80865cc56b4fb634ec994dc3aa113df327d76578715886a4d1f1b247899e41',
    '6b3ddff5ed7de2b3304102a0b926c9a7f6452e6d23df2cea4df9fb8e8b18a2862cdc42145c2ab6ecaf6e0abf143764c2',
    '94c1da7cd0974568d16ff3a4d81687198ca2d4a1ad7e1203415b3321ee7fea44e0204d33f7e5dae0a2f38a690c415618',
    'f71a59e96aeb525436a61cfaf94759ff3e8a114f5f7d57770d5bbf62189a07bc2392b18581d752ecadf32bf27616acaa',
    '6773601af930faf6b643216b5fc3b4b79c47e3e61384688eab42c7eaff7c856b6436518daedebf74ca04d512c1cf2f51',
    '5452c1483e47a6a57fbb53828513f4302dd5d4ea3f8f43fc491668bf6fca9085cc53eff223f60f56f2019e62a8080b02',
    'a65afe6af51644656b1924038e8b62b4ec553593d5fc90c5cb1f3f6506b59c837eea965be3b156164772a8768621feca',
    '80a66b9b8fb891dbd220be59f1652a75caf762528c4243902204bca1c5e4dc4f2d9dd9f8395954c512ff8ab4f0b25d52',
    'e4910966d2f3ee5250d86aa2262a4317afde17fd6aa238c19ecdecb1da0e33eace3d559fe8943c2ec6a49254803ffd62',
    '1a74c78291f0e981c210fd1025911a558517c12e06a4cec5f1b9a3f83ec150a8a3ee65eeb873c11c4db0443035a8f3ed',
    '5d8a44487be4059d78fdff9f6354cdec33f32de05eae1edb3f05f7bac1de6d8d495818201e120fff1672ca752ba95b45',
    'c26712100e72fae6aa0a22166f7c1a4c33b0675209a3a85fca49c3a2d2e8741242824787141589f7dad31b898cb789e1',
  ].join(''),
  'insertion-sort': [
    'c7f319e10122f862197a422e42d6d31a55c8c8dc37be2a47b844554a409f34dabf89ab88853cd6be3814b07dfdc5d462',
    '331e79c6c9d5b5f47350bfa2940d2f54483d81f0ac5c2cfa609d6fb0b5111a33156ff864a4e1982f84f73dccdd83731d',
    '573906fd34617fb30457c324af5ec919d45c5ed837285c3ab5d6a6c3819177d47cd25ccf78213f20f45bb554498ee320',
    '89638fefa61c08bc1840b42dc6e3ae38753fdb25afc30be65ceb3599bd78c72fe537ab268996083fec46bf4fa53af4ac',
    '533dc9574e4e89693519d06be839c9f21d2e9430ff018ed6fdf53658329429278333fdd7b05155c074d415d34d8ad54a',
    '6f14d88ebe32468b01f773d24173da474adaa355b42eda74500cb44759740bdbec9385824ab6bd7e50ce7c52a985feaa',
    'bdea5b8de37212dc77930b952a5a52ed5da35990537fc514a22c37f54bfe3eead0d070934c5e373ce136e8d90ec21f59',
    'a3aaa9c1d72a243efc37ae196e0519f84a2a74dff44bfe5a99673355e6d89b77a5482fb6d11905bc1afcbf3e69ef341e',
    '8cdd57d6bde4b855299ebf6104b72c5fd958f328429a29181f8ad26e87212be28f995020a13099a44fb8bf8569417090',
    '96d83f92303ce95e1246899fb76030f0744bf6a506f8e75442b1fd73c2f071f13f629eeb9017d401d999a5c6781b9911',
    '547734c02d14174396fd61380a50f1184a74a3912764d39f659e5c4e69eba7a2fb7058bcf1d56f384586fd39386b15cc',
    'e705c56bbb8638bb5c7db4cb98f66bebec294fa4ee5343cf15a19b3706439ebf11d3e9fe2050b1153744ab1ee539abc3',
    'e678a3838b5198c2701a02abc9c30759bb6f058ce5951a6e493340f2d60100d6',
  ].join(''),
  'linear-search': [
    'a01d01b0588f87e6e15d97e37eeb66bfc61fc8853b9d3415d2b9639405ae1c673ca11de6f750b338a6fa876483571b93',
    'ee07588cf214ace95373438f3835e9c2',
  ].join(''),
  'binary-search': [
    '72e8846cc13de5a5e2cbf89b7be6ca904c5976b46d8d3cce18c73a31f4aa71eb34bc3b3b144fca83182f12d20c4c4c18',
    '3e944dd88d1bef1af09a0d7c5a4b4814',
  ].join(''),
  'bfs': [
    'a8e2b70a82d3acf7910f410ac8c3123b2c6ba1cc76375f8a07bcce638f3becb09db872abdfe25900997e6e93e4a55d38',
    '278809a365945cc6fc8df6e1a8736cd0ef8203912f49aab614b31c21a24ff7cfa63381a9194a94ab35126f2eb88e7772',
    '2a1c4710357542519a815db1e8f54528b68d3695f84d33c864f27c3295f0eba8cb9d367ecc300ac7b612af6fde0b4252',
    'a0723c2a4eeabfbeb3c246d2d93d5a8f8faeea314a4c576daf3e6eb9e76e03d6dafe903228263b072f60e9b1634fd72c',
    '8032a54075824e9109192e3383520103dc02296556311a2440c469cce2c3dc08efb2acba028aa5e4c20f6e8600c01e55',
    'c36f08326d0000324b54230d780dc208c54da46e9936762004222b291519c7233c63f62ab9fac8c99e86549789a5bd84',
    '41c53f7d47887c6cd05d6f9b40e1f02bec66fd884ee02f1a669f1d5cb006ee39',
  ].join(''),
  'dfs': [
    '808cebdc80a2d82471419913bfadbf0d9aee6d8139e6cdbc5f7f8946b00e7faeeeeb194e7a18ad2745c94381b3c5cd2e',
    'eeeb194e7a18ad2745c94381b3c5cd2e629596146e928d4b943f10ac4e2ef1db4a97b17b22362e1d7394108b5d3f2afc',
    'b2267871f4cfb89ed3042dfd87d3fee5b2267871f4cfb89ed3042dfd87d3fee5b050061495a48e40aa7ba9efe6d30f24',
    '3be7c6ec3ae2ec9d7a99e068275468cb7da753f657aa13c3c9478ebf14c8e71ebceb6435f7008ffde4e89f2976ce1d44',
    'fead9e73147877e8275b6e69328f1aa9fead9e73147877e8275b6e69328f1aa900b863ca5e18005fd7d7e539e166bfd1',
    '597baf179865e0c8c8f347adb5e144642f2c793c52eefee6cd12e946562316fd2f2c793c52eefee6cd12e946562316fd',
    '7aac2e3051f8ccc2ceccecfb262ec172c673d5134afa4d8b00a708e4b349829e4d0742302d0150c234feb3cb55b1c393',
    '793879773bcf92f661a6d2585d421553a435a9f0e3b865127abee9dfeb9024ab',
  ].join(''),
}

test('Every one of the 240 frames matches the independent HTML projection', () => {
  const n = v => Math.round(Number(v) * 10000) / 10000
  const project = marks => marks.map(({tag, attrs:a, text:t=''}) => tag === 'rect'
    ? [tag,n(a.x),n(a.y),a.fill === '#EEE8FC' && Number(a.x) === 39 && Number(a.height) === 29 ? null : n(a.width),n(a.height),a.fill,a.stroke ?? 'none',n(a['stroke-width'] ?? 1)]
    : tag === 'circle' ? [tag,n(a.cx),n(a.cy),n(a.r),a.fill,a.stroke,n(a['stroke-width'])]
      : tag === 'line' ? [tag,n(a.x1),n(a.y1),n(a.x2),n(a.y2),a.stroke,n(a['stroke-width'])]
        : [tag,n(a.x),n(a.y),n(a['font-size']),t,a.fill,a['text-anchor']]).map(row => JSON.stringify(row)).sort()
  let count = 0
  for (const {id} of topics) {
    const steps = createR2Lesson(id).steps
    assert.equal(sourceDigests[id].length, steps.length * 32)
    for (const [i, step] of steps.entries()) {
      const actual = createHash('sha256').update(JSON.stringify(project(sceneForStep(step).marks))).digest('hex').slice(0,32)
      assert.equal(actual, sourceDigests[id].slice(i*32,(i+1)*32), `${id}:${i}`)
      count++
    }
  }
  assert.equal(count,240)
})

test('Historical lesson semantics are unchanged except the five approved final highlight indices', () => {
  const lessons = topics.map(({id}) => {
    const lesson = structuredClone(createR2Lesson(id))
    if (['array','static-array','dynamic-array','matrix','stack'].includes(id)) {
      assert.equal(lesson.steps.at(-1).activeIndex, lesson.steps.at(-2).activeIndex)
      delete lesson.steps.at(-1).activeIndex
    }
    return lesson
  })
  assert.equal(createHash('sha256').update(JSON.stringify(lessons)+'\n').digest('hex'),
    '2060103de6e6ac78cc6dc1312c774a5e6861a6c71ef142857e3de2b268a981d2')
})

test('Linear highlights follow source and destination indices and actual capacity, not example frames', async () => {
  const {traceDynamicAppend} = await import('../src/algorithms/r2-linear-traces.js')
  const active = step => cells(linearScene(step)).filter(c => c.attrs.fill === '#FFF0C8').map(c => c.attrs['data-index'])
  const inserted = traceArrayInsert([8,9,10,11],2,99)
  assert.deepEqual(active(inserted[2]),[3,4])
  assert.deepEqual(active(inserted[3]),[2,3])
  assert.deepEqual(active(inserted.at(-1)),[2])
  const full = traceDynamicAppend({values:[1,2,3,4],capacity:4,copyCount:2},5)
  assert.deepEqual(active(full[1]),[0,1,2,3])
  assert.deepEqual(active(full.at(-1)),[4])
  const spare = traceDynamicAppend({values:[1,2],capacity:4,copyCount:2},3)
  assert.deepEqual(active(spare[1]),[])
  assert.deepEqual(active(spare.at(-1)),[2])
})

test('Corrected highlights survive controller completion, replay, invalid transitions and disposal', async () => {
  const {createR2LessonController} = await import('../src/lessons/lesson-controller.js')
  const pending = new Map()
  let serial = 0
  const scheduler = {schedule(fn) { const id = ++serial; pending.set(id,fn); return id }, cancel(id) { pending.delete(id) }}
  const controller = createR2LessonController({scheduler, loadLesson: id => id === 'invalid' ? null : createR2Lesson(id)})
  const active = () => {
    const {lesson,stepIndex} = controller.getSnapshot()
    return cells(sceneForStep(lesson.steps[stepIndex])).filter(c => c.attrs.fill === '#FFF0C8').map(c => c.attrs['data-index'])
  }
  try {
    controller.selectTab('know')
    controller.command('next')
    assert.throws(() => controller.open('invalid'), TypeError)
    controller.open('array', {reference:false})
    controller.open('array')
    controller.selectTab('invalid')
    assert.equal(controller.getSnapshot().tab,'run')
    controller.command('seek',999)
    assert.deepEqual(active(),[1])
    controller.command('toggle')
    assert.equal(controller.getSnapshot().stepIndex,0)
    assert.deepEqual(active(),[])
    assert.equal(pending.size,1)
    controller.command('toggle')
    assert.equal(pending.size,0)
    controller.command('seek',999)
    controller.selectTab('know')
    controller.command('next')
    controller.selectTab('run')
    assert.deepEqual(active(),[1])
    controller.command('unknown')
    controller.pause()
    controller.dispose()
    controller.open('matrix')
    controller.selectTab('know')
    controller.command('toggle')
    controller.pause()
    assert.equal(controller.getSnapshot().lesson,null)
    assert.equal(pending.size,0)
  } finally { controller.dispose() }
})
