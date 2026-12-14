import test from 'node:test'
import { test as testFromnodetest } from 'node:test'
import assert from 'node:assert/strict'
import * as invariants from './helpers/step-invariants.js'
import * as stepLimit from '../src/algorithms/stepLimit.js'
import { readFile } from 'node:fs/promises'
import { SCREENS, withFullApp } from './helpers/app-dom.js'
import { createFakeMatchMedia, evaluateQuery, DESKTOP_WIDTH, NARROW_WIDTH } from './helpers/fake-media.js'

// Step invariants.
{
  // Cấu hình mẫu: snapshot là { items: { id: … } }, trường tham chiếu currentId, đường đi pathIds.
  const hasItem = (step, id) => Object.hasOwn(step.snapshot.items, id)
  const options = {
    references: [{ field: 'currentId', exists: hasItem }],
    paths: [{ field: 'pathIds', exists: hasItem }],
    constantFields: ['operation'],
  }

  function makeSteps() {
    const items = { a: {}, b: {} }
    return [
      { snapshot: { items }, currentId: null, pathIds: [], operation: 'x', pseudocodeLine: null, finished: false },
      { snapshot: { items }, currentId: 'a', pathIds: ['a'], operation: 'x', pseudocodeLine: 1, finished: false },
      { snapshot: { items }, currentId: 'b', pathIds: ['a', 'b'], operation: 'x', pseudocodeLine: 2, finished: true },
    ]
  }

  test('assertStepInvariants chấp nhận mảng bước hợp lệ', () => {
    invariants.assertStepInvariants(makeSteps(), options)
  })

  test('assertStepInvariants báo lỗi khi trường tham chiếu trỏ tới id không có trong snapshot', () => {
    const steps = makeSteps()
    steps[1].currentId = 'ghost'
    assert.throws(() => invariants.assertStepInvariants(steps, options), /currentId = ghost/)
  })

  test('assertStepInvariants báo lỗi khi đường đi chứa id treo', () => {
    const steps = makeSteps()
    steps[2].pathIds = ['a', 'ghost']
    assert.throws(() => invariants.assertStepInvariants(steps, options), /pathIds chứa id treo ghost/)
  })

  test('assertStepInvariants báo lỗi khi đường đi làm mất phần tử vẫn còn trong snapshot', () => {
    const steps = makeSteps()
    steps[2].pathIds = ['b']
    assert.throws(() => invariants.assertStepInvariants(steps, options), /pathIds làm mất a/)
  })

  test('assertStepInvariants cho phép đường đi bỏ phần tử đã biến mất khỏi snapshot', () => {
    const steps = makeSteps()
    steps[2].snapshot = { items: { b: {} } }
    steps[2].pathIds = ['b']
    invariants.assertStepInvariants(steps, options)
  })

  // Trường dạng đối tượng (Graph): currentEdge { from, to } và matrixCell { rowId, colId }; idsOf trích các id cần kiểm.
  const objectOptions = {
    references: [
      { field: 'currentEdge', exists: hasItem, idsOf: (edge) => [edge.from, edge.to] },
      { field: 'matrixCell', exists: hasItem, idsOf: (cell) => [cell.rowId, cell.colId] },
    ],
  }

  function makeObjectSteps() {
    const items = { a: {}, b: {} }
    return [
      { snapshot: { items }, currentEdge: null, matrixCell: null, pseudocodeLine: null, finished: false },
      { snapshot: { items }, currentEdge: { from: 'a', to: 'b' }, matrixCell: { rowId: 'b', colId: 'a' }, pseudocodeLine: 1, finished: true },
    ]
  }

  test('assertStepInvariants: trường đối tượng hợp lệ (idsOf) được chấp nhận', () => {
    invariants.assertStepInvariants(makeObjectSteps(), objectOptions)
  })

  test('assertStepInvariants: currentEdge treo báo đúng id, không phải [object Object]', () => {
    const steps = makeObjectSteps()
    steps[1].currentEdge = { from: 'a', to: 'ghost' }
    assert.throws(() => invariants.assertStepInvariants(steps, objectOptions), /bước 1: currentEdge chứa id ghost/)
  })

  test('assertStepInvariants: matrixCell treo báo đúng id, không phải [object Object]', () => {
    const steps = makeObjectSteps()
    steps[1].matrixCell = { rowId: 'ghost', colId: 'a' }
    assert.throws(() => invariants.assertStepInvariants(steps, objectOptions), /bước 1: matrixCell chứa id ghost/)
  })

  test('assertStepInvariants báo lỗi khi trường hằng bị đổi, finished sai hoặc bước 0 tô mã giả', () => {
    const changed = makeSteps()
    changed[1].operation = 'y'
    assert.throws(() => invariants.assertStepInvariants(changed, options), /operation bị đổi/)

    const early = makeSteps()
    early[1].finished = true
    assert.throws(() => invariants.assertStepInvariants(early, options), /finished sai/)

    const highlighted = makeSteps()
    highlighted[0].pseudocodeLine = 1
    assert.throws(() => invariants.assertStepInvariants(highlighted, options), /bước 0 không tô/)
  })
}

// Step limit.
{
  const stepsOf = (count) => Array.from({ length: count }, (_, index) => ({ index }))

  test('assertWithinStepLimit: không ném khi số bước chưa vượt giới hạn, kể cả đúng bằng giới hạn', () => {
    assert.doesNotThrow(() => stepLimit.assertWithinStepLimit([], 0, 'DFS'))
    assert.doesNotThrow(() => stepLimit.assertWithinStepLimit(stepsOf(37), 38, 'DFS'))
    assert.doesNotThrow(() => stepLimit.assertWithinStepLimit(stepsOf(38), 38, 'DFS'))
  })

  test('assertWithinStepLimit: vượt giới hạn 1 bước thì ném RangeError nêu thao tác, số bước và giới hạn', () => {
    assert.throws(
      () => stepLimit.assertWithinStepLimit(stepsOf(39), 38, 'DFS'),
      (error) => error instanceof RangeError
        && error.message.startsWith('DFS: ')
        && error.message.includes('39 bước')
        && error.message.includes('giới hạn 38'),
    )
    assert.throws(() => stepLimit.assertWithinStepLimit(stepsOf(1), 0, 'Binary Search'), /^RangeError: Binary Search: /)
  })

  test('assertWithinStepLimit: giới hạn không phải số nguyên không âm thì ném TypeError (tránh chốt bị tắt âm thầm)', () => {
    // NaN làm phép so steps.length > limit luôn sai: chốt sẽ không bao giờ ném nếu không kiểm.
    for (const limit of [Number.NaN, undefined, null, -1, 2.5, '10', Infinity]) {
      assert.throws(() => stepLimit.assertWithinStepLimit([], limit, 'BFS'), TypeError, `limit = ${String(limit)}`)
    }
  })
}

// Visualizer registry.
{
  const test = testFromnodetest

  const legacyArrayCells = '#array-visualizer .array-cell-value'

  test('Registry dùng các visualizer thật và giữ scheduler của ứng dụng thử', async () => {
    const { initVisualizers } = await import('../src/visualizer-registry.js')
    assert.equal(typeof initVisualizers, 'function')

    await withFullApp(({ document, scheduler }) => {
      document.querySelector('.nav-item[data-page="structures"]').click()
      document.querySelector('[data-structure-target="stack"]').click()
      const stack = document.querySelector('#stack-visualizer')
      const before = stack.children.length
      document.querySelector('#stack-value').value = '42'
      document.querySelector('#stack-push').click()
      assert.equal(stack.children.length, before + 1)

      document.querySelector('.nav-item[data-page="sorting"]').click()
      document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
      document.querySelector('#run-sort').click()
      assert.equal(scheduler.pendingCount, 1)
    })
  })

  test('Import registry khi có DOM không tự gọi initializer', async (t) => {
    await withFullApp(async ({ document }) => {
      const query = t.mock.method(document, 'querySelector')
      const queryAll = t.mock.method(document, 'querySelectorAll')

      try {
        // Registry chuẩn đã được fixture dùng. URL riêng buộc thân module chạy lại trên DOM thật.
        await import('../src/visualizer-registry.js?import-audit')
        assert.equal(query.mock.callCount(), 0, 'Import không được truy vấn DOM để khởi tạo visualizer')
        assert.equal(queryAll.mock.callCount(), 0, 'Import không được truy vấn danh sách phần tử')
      } finally {
        query.mock.restore()
        queryAll.mock.restore()
      }
    })
  })

  test('Registry giữ đủ chín initializer theo thứ tự BASE; bootstrap và fixture gọi cùng entry', async () => {
    const [registry, main, fixture] = await Promise.all([
      readFile(new URL('../src/visualizer-registry.js', import.meta.url), 'utf8'),
      readFile(new URL('../src/main.js', import.meta.url), 'utf8'),
      readFile(new URL('./helpers/app-dom.js', import.meta.url), 'utf8'),
    ])
    // Oracle độc lập được chốt từ startApp ở BASE 4c976201.
    const expected = [
      'initSorting', 'initSearching', 'initArray', 'initStack', 'initQueue',
      'initLinkedList', 'initBst', 'initHashTable', 'initGraph',
    ]
    const entry = registry.match(/export function initVisualizers\([^)]*\) \{\n([\s\S]*?)\n\}/)
    assert.ok(entry, 'Registry phải export entry có thân hàm')
    const calls = entry[1].trim().split('\n').map((line) => line.trim().match(/^(init\w+)\([^)]*\)$/)?.[1])
    assert.deepEqual(calls, expected, 'Phải khởi tạo đúng chín visualizer theo thứ tự BASE')
    assert.match(main, /import \{ initVisualizers \} from '\.\/visualizer-registry\.js'/, 'Production phải import entry registry')
    assert.match(main, /function startApp\(\)\s*\{[^}]*\binitVisualizers\(document\)/, 'startApp phải gọi entry registry')
    assert.match(fixture, /const \[navigation, sidebarModule, registry\] = await Promise\.all\(\[[^\]]*import\('\.\.\/\.\.\/src\/visualizer-registry\.js'\)/, 'Fixture phải lấy registry từ cùng module')
    assert.match(fixture, /\bregistry\.initVisualizers\(document, \{ scheduler \}\)/, 'Fixture phải truyền fake scheduler vào cùng entry')
  })

  test('Array, Queue và Linked List xử lý thao tác thêm trên template thật qua registry', async () => {
    const cases = [
      ['array', legacyArrayCells, '#array-append'],
      ['queue', '.queue-cell-value', '#queue-enqueue'],
      ['linked-list', '.linked-list-node-value', '#linked-list-append'],
    ]

    await withFullApp(({ document }) => {
      for (const [screen, selector, action] of cases) {
        SCREENS.find((entry) => entry.name === screen).open(document)
        const section = document.querySelector(`#${screen}-section`)
        const values = () => [...section.querySelectorAll(selector)].map((cell) => cell.textContent)
        const initial = values()
        assert.ok(initial.length > 0, `${screen} phải vẽ dữ liệu ban đầu khi khởi tạo`)
        document.querySelector(`#${screen}-value`).value = '42'
        document.querySelector(action).click()
        assert.deepEqual(values(), [...initial, '42'], `${screen} phải thêm đúng một giá trị ở cuối`)
      }
    })
  })

  test('Registry giữ dữ liệu Array hiện tại, Dynamic Array và Static Array độc lập', async () => {
    await withFullApp(({ document, window }) => {
      const open = (name) => SCREENS.find((entry) => entry.name === name).open(document)
      open('array')
      const initial = ['10', '20', '30', '40', '50']
      const values = (selector) => [...document.querySelectorAll(selector)].map((cell) => cell.textContent)
      const assertModes = (legacy, dynamic, fixed) => {
        assert.deepEqual(values(legacyArrayCells), legacy, 'Selector Array hiện tại chỉ được nhận ô legacy')
        assert.deepEqual(values('#array-dynamic-slots .array-cell-value'), dynamic, 'Dynamic Array giữ ô riêng')
        assert.deepEqual(values('#array-static-slots .array-cell-value'), fixed, 'Static Array giữ ô riêng')
      }

      document.querySelector('#array-value').value = '42'
      document.querySelector('#array-append').click()
      const legacy = [...initial, '42']
      open('dynamic-array')
      document.querySelector('#array-dynamic-value').value = '73'
      document.querySelector('#array-dynamic-form').dispatchEvent(new window.Event('submit', { cancelable: true }))
      const dynamic = ['73', 'Trống']

      assert.equal(document.querySelector('#static-array-section').hidden, true)
      assertModes(legacy, dynamic, initial)

      open('static-array')
      const staticForm = document.querySelector('#array-static-form')
      document.querySelector('#array-static-index').value = '2'
      document.querySelector('#array-static-value').value = '-9'
      const submitter = staticForm.querySelector('button[value="update"]')
      staticForm.dispatchEvent(new window.SubmitEvent('submit', { cancelable: true, submitter }))
      const fixed = ['10', '20', '-9', '40', '50']
      assertModes(legacy, dynamic, fixed)

      open('array')
      assert.equal(document.querySelector('#array-section').hidden, false)
      assert.equal(document.querySelector('#dynamic-array-section').hidden, true)
      assertModes(legacy, dynamic, fixed)
    })
  })

  test('Fixture hủy timer Sorting trước close và phục hồi globals khi callback ném lỗi', async (t) => {
    const globals = ['document', 'window'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
    const failure = new Error('Lỗi callback khi Sorting đang chạy')
    let scheduler
    let close
    let closed = false
    let pendingAtClose
    let beforeCancel

    try {
      await assert.rejects(withFullApp(({ document, window, scheduler: fixtureScheduler }) => {
        scheduler = fixtureScheduler
        close = window.happyDOM.close.bind(window.happyDOM)
        t.mock.method(window.happyDOM, 'close', async () => {
          pendingAtClose = scheduler.pendingCount
          await close()
          closed = true
        })
        SCREENS.find((entry) => entry.name === 'sorting-detail').open(document)
        beforeCancel = scheduler.cancelCount
        document.querySelector('#run-sort').click()
        assert.equal(scheduler.pendingCount, 1, 'Phải có một timer thật của controller trong fake scheduler')
        throw failure
      }), (error) => error === failure, 'Phải giữ đúng lỗi callback ban đầu')
      assert.equal(pendingAtClose, 0, 'Phải hủy timer trước khi đóng Window')
      assert.equal(scheduler.pendingCount, 0, 'Sau fixture không được còn timer')
      assert.equal(scheduler.cancelCount, beforeCancel + 1, 'Phải hủy đúng timer đang chạy')
      assert.ok(closed, 'Phải đợi happyDOM.close hoàn tất')
      for (const [key, expected] of globals) {
        const actual = Object.getOwnPropertyDescriptor(globalThis, key)
        assert.deepEqual(Object.keys(actual ?? {}), Object.keys(expected ?? {}), `Descriptor toàn cục ${key} phải được phục hồi`)
        for (const field of Object.keys(expected ?? {})) {
          assert.ok(Object.is(actual[field], expected[field]), `Sai trường ${field} của descriptor ${key}`)
        }
      }
    } finally {
      if (close && !closed) await close()
    }
  })
}

// Fake media.
{
  // Helper matchMedia giả (R3): tính matches theo bề rộng cho từng query và chỉ báo 'change' cho query đổi kết quả.
  test('evaluateQuery: max-width, min-width và "min and max" tính đúng ở biên (767/768 và 1279/1280)', () => {
    assert.equal(evaluateQuery('(max-width: 767px)', 767), true)
    assert.equal(evaluateQuery('(max-width: 767px)', 768), false)
    assert.equal(evaluateQuery('(min-width: 768px)', 767), false)
    assert.equal(evaluateQuery('(min-width: 768px) and (max-width: 1279px)', 768), true)
    assert.equal(evaluateQuery('(min-width: 768px) and (max-width: 1279px)', 1279), true)
    assert.equal(evaluateQuery('(min-width: 768px) and (max-width: 1279px)', 1280), false)
    assert.equal(evaluateQuery('(min-width: 768px) and (max-width: 1279px)', 767), false)
  })

  test('evaluateQuery ném lỗi với query không hiểu được (không lặng lẽ trả false)', () => {
    assert.throws(() => evaluateQuery('(prefers-reduced-motion: reduce)', 1000), /không hiểu/)
  })

  test('createFakeMatchMedia: mặc định desktop 1280; true = hẹp 600; số = bề rộng đó', () => {
    assert.equal(createFakeMatchMedia().currentWidth(), DESKTOP_WIDTH)
    assert.equal(createFakeMatchMedia(false).currentWidth(), DESKTOP_WIDTH)
    assert.equal(createFakeMatchMedia(true).currentWidth(), NARROW_WIDTH)
    assert.equal(createFakeMatchMedia(1024).currentWidth(), 1024)
  })

  test('setWidth chỉ gọi listener của query đổi kết quả; setMatches giữ nghĩa cũ (true = hẹp, false = rộng)', () => {
    const media = createFakeMatchMedia(1280)
    const drawer = media.matchMedia('(max-width: 767px)')
    const rail = media.matchMedia('(min-width: 768px) and (max-width: 1279px)')
    const log = []

    drawer.addEventListener('change', (event) => log.push(['drawer', event.matches]))
    rail.addEventListener('change', (event) => log.push(['rail', event.matches]))

    media.setWidth(1024)
    assert.deepEqual(log, [['rail', true]], 'chỉ rail đổi khi 1280 -> 1024')
    assert.equal(drawer.matches, false)
    assert.equal(rail.matches, true)

    media.setWidth(700)
    assert.deepEqual(log.slice(1), [['drawer', true], ['rail', false]])

    media.setWidth(600)
    assert.equal(log.length, 3, 'không đổi kết quả thì không báo')

    media.setMatches(false)
    assert.equal(media.currentWidth(), DESKTOP_WIDTH)
    assert.equal(drawer.matches, false)
  })

  test('removeEventListener gỡ listener; listenerCount đếm đúng', () => {
    const media = createFakeMatchMedia(1280)
    const query = media.matchMedia('(max-width: 767px)')
    const listener = () => {}

    query.addEventListener('change', listener)
    assert.equal(media.listenerCount(), 1)
    query.removeEventListener('change', listener)
    assert.equal(media.listenerCount(), 0)
  })
}
