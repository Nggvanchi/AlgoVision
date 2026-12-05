import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { SCREENS, withFullApp } from './helpers/app-dom.js'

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
    SCREENS.find((entry) => entry.name === 'array').open(document)
    const section = document.querySelector('#array-section')
    const toggle = section.querySelector('#array-dynamic-toggle')
    const staticPanel = section.querySelector('#array-static')
    const initial = ['10', '20', '30', '40', '50']
    const values = (selector) => [...section.querySelectorAll(selector)].map((cell) => cell.textContent)
    const assertModes = (legacy, dynamic, fixed) => {
      assert.deepEqual(values(legacyArrayCells), legacy, 'Selector Array hiện tại chỉ được nhận ô legacy')
      assert.deepEqual(values('#array-dynamic-slots .array-cell-value'), dynamic, 'Dynamic Array giữ ô riêng')
      assert.deepEqual(values('#array-static-slots .array-cell-value'), fixed, 'Static Array giữ ô riêng')
    }

    section.querySelector('#array-value').value = '42'
    section.querySelector('#array-append').click()
    const legacy = [...initial, '42']
    toggle.click()
    section.querySelector('#array-dynamic-value').value = '73'
    section.querySelector('#array-dynamic-form').dispatchEvent(new window.Event('submit', { cancelable: true }))
    const dynamic = ['73', 'Trống']

    assert.equal(staticPanel.open, false)
    assertModes(legacy, dynamic, initial)

    staticPanel.open = true
    const staticForm = section.querySelector('#array-static-form')
    section.querySelector('#array-static-index').value = '2'
    section.querySelector('#array-static-value').value = '-9'
    const submitter = staticForm.querySelector('button[value="update"]')
    staticForm.dispatchEvent(new window.SubmitEvent('submit', { cancelable: true, submitter }))
    const fixed = ['10', '20', '-9', '40', '50']
    assertModes(legacy, dynamic, fixed)

    toggle.click()
    assert.equal(section.querySelector('#array-legacy-panel').hidden, false)
    assert.equal(section.querySelector('#array-dynamic-panel').hidden, true)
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
