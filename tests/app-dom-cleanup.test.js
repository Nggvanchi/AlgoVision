import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'
import { withFullApp, SCREENS } from './helpers/app-dom.js'

const keys = ['document', 'window']

function snapshotGlobals() {
  return keys.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
}

function restoreGlobals(snapshot) {
  for (const [key, descriptor] of snapshot) {
    if (descriptor === undefined) delete globalThis[key]
    else Object.defineProperty(globalThis, key, descriptor)
  }
}

function preserveGlobals(t) {
  const original = snapshotGlobals()
  t.after(() => restoreGlobals(original))
}

function assertRestored(snapshot) {
  for (const [key, expected] of snapshot) {
    const actual = Object.getOwnPropertyDescriptor(globalThis, key)
    assert.ok(Boolean(actual) === Boolean(expected), `Sai trạng thái tồn tại của ${key}`)
    if (expected) {
      for (const field of ['value', 'get', 'set', 'writable', 'enumerable', 'configurable']) {
        assert.ok(Object.is(actual[field], expected[field]), `Sai descriptor ${key}.${field}`)
      }
    }
  }
}

function deferred() {
  let resolve
  const promise = new Promise((done) => { resolve = done })
  return { promise, resolve }
}

// Giữ đường dọn độc lập cho cả lượt RED; không để Promise reject không được xử lý.
function trackClose(t, window, perform = (close) => close()) {
  const api = window.happyDOM
  const close = api.close.bind(api)
  let closing
  const spy = t.mock.method(api, 'close', () => {
    closing = Promise.resolve().then(() => perform(close))
    closing.catch(() => {})
    return closing
  })
  t.after(async () => {
    if (closing) await closing.catch(() => {})
    else await close()
  })
  return spy
}

// Các test trong file chạy tuần tự vì fixture thay globals của tiến trình.
test('CL-01: thành công thì đóng Window và khôi phục globals', async (t) => {
  preserveGlobals(t)
  const before = snapshotGlobals()
  let spy
  let closed = false
  await withFullApp(({ window, document }) => {
    assert.ok(globalThis.window === window && globalThis.document === document, 'Globals phải trỏ đúng fixture')
    spy = trackClose(t, window, async (close) => {
      await close()
      closed = true
    })
  })
  assert.equal(spy.mock.callCount(), 1, 'Window phải được đóng đúng một lần')
  assert.ok(closed, 'Phải đợi close hoàn tất')
  assertRestored(before)
})

test('CL-02: fixture chưa kết thúc khi Promise close còn chờ', async (t) => {
  preserveGlobals(t)
  const before = snapshotGlobals()
  const started = deferred()
  const release = deferred()
  let fixtureWindow
  let settled = false
  const task = withFullApp(({ window }) => {
    fixtureWindow = window
    trackClose(t, window, async (close) => {
      started.resolve()
      await release.promise
      await close()
    })
  })
  const outcome = task.then(
    () => { settled = true; return { ok: true } },
    (error) => { settled = true; return { ok: false, error } },
  )
  try {
    const began = await Promise.race([started.promise.then(() => true), outcome.then(() => false)])
    assert.ok(began, 'Phải bắt đầu close trước khi fixture kết thúc')
    await Promise.resolve()
    assert.ok(!settled, 'Fixture không được kết thúc khi close chưa hoàn tất')
    assert.ok(globalThis.window === fixtureWindow, 'Chưa được restore globals khi close đang chờ')
  } finally {
    release.resolve()
    await outcome
  }
  const result = await outcome
  if (!result.ok) throw result.error
  assertRestored(before)
})

test('CL-03: callback lỗi vẫn đóng Window và giữ lỗi gốc', async (t) => {
  preserveGlobals(t)
  const before = snapshotGlobals()
  const failure = new Error('Lỗi callback')
  let spy
  await assert.rejects(withFullApp(({ window }) => {
    spy = trackClose(t, window)
    throw failure
  }), (error) => error === failure, 'Phải giữ nguyên lỗi callback')
  assert.equal(spy.mock.callCount(), 1, 'Phải đóng Window khi callback lỗi')
  assertRestored(before)
})

test('CL-04: close reject vẫn khôi phục globals và báo lỗi', async (t) => {
  preserveGlobals(t)
  const before = snapshotGlobals()
  const failure = new Error('Lỗi close')
  await assert.rejects(withFullApp(({ window }) => {
    trackClose(t, window, async (close) => {
      await close()
      throw failure
    })
  }), (error) => error === failure, 'Không được bỏ qua lỗi close')
  assertRestored(before)
})

test('CL-05: setup lỗi trước init vẫn đóng Window đã tạo', async (t) => {
  preserveGlobals(t)
  const before = snapshotGlobals()
  // Dùng prototype API của Window thật để quan sát cả lỗi trước callback.
  const probe = new Window()
  const apiPrototype = Object.getPrototypeOf(probe.happyDOM)
  await probe.happyDOM.close()
  const close = apiPrototype.close
  const spy = t.mock.method(apiPrototype, 'close', function () {
    return close.call(this)
  })
  const failure = new Error('Lỗi setup title')
  let ran = false
  await assert.rejects(withFullApp(() => { ran = true }, {
    get title() { throw failure },
  }), (error) => error === failure, 'Phải giữ lỗi setup')
  assert.ok(!ran, 'Không được chạy callback khi setup lỗi')
  assert.equal(spy.mock.callCount(), 1, 'Phải đóng Window tạo trước lỗi setup')
  assertRestored(before)
})

test('CL-06: globals ban đầu không tồn tại phải được xóa', async (t) => {
  preserveGlobals(t)
  for (const key of keys) delete globalThis[key]
  const before = snapshotGlobals()
  await withFullApp(({ window }) => { trackClose(t, window) })
  assertRestored(before)
})

test('CL-07: globals có own property undefined vẫn giữ descriptor', async (t) => {
  preserveGlobals(t)
  for (const key of keys) {
    Object.defineProperty(globalThis, key, { value: undefined, writable: true, configurable: true, enumerable: false })
  }
  const before = snapshotGlobals()
  await withFullApp(({ window }) => { trackClose(t, window) })
  assertRestored(before)
})

test('CL-08: lỗi callback và cleanup cùng xảy ra vẫn đóng Window và giữ cả hai lỗi', async (t) => {
  preserveGlobals(t)
  const before = snapshotGlobals()
  const primary = new Error('Lỗi callback')
  const cleanup = new Error('Lỗi click cleanup')
  let spy
  let nextClick
  await assert.rejects(withFullApp(({ document, window }) => {
    spy = trackClose(t, window)
    t.mock.method(document.querySelector('#reset-sort'), 'click', () => { throw cleanup })
    nextClick = t.mock.method(document.querySelector('#search-pause'), 'click')
    throw primary
  }), (error) => error instanceof AggregateError && error.errors.length === 2 &&
    error.errors[0] === primary && error.errors[1] === cleanup, 'Phải giữ lỗi gốc và lỗi cleanup theo thứ tự')
  assert.equal(nextClick.mock.callCount(), 1, 'Lỗi một click không được bỏ qua click tiếp theo')
  assert.equal(spy.mock.callCount(), 1, 'Lỗi click không được bỏ qua close')
  assertRestored(before)
})

// SB-04: chạy controller thật, không tạo task thay cho thao tác của người dùng.
function setControl(document, selector, value) {
  const element = document.querySelector(selector)
  assert.ok(element, `Thiếu control ${selector}`)
  element.value = value
  element.dispatchEvent(new document.defaultView.Event('change', { bubbles: true }))
}

const isolationCases = [
  ['ISO-01', 'sorting-detail', '#run-sort', () => {}],
  ['ISO-02', 'searching-detail', '#search-run', (document) => {
    setControl(document, '#search-target', '90')
  }],
  ['ISO-03', 'bst', '#bst-run', (document) => {
    setControl(document, '#bst-operation', 'search')
    setControl(document, '#bst-value', '30')
    document.querySelector('#bst-apply').click()
  }],
  ['ISO-04', 'hash-table', '#hash-table-run', (document) => {
    setControl(document, '#hash-table-operation', 'search')
    setControl(document, '#hash-table-key', '12')
    document.querySelector('#hash-table-apply').click()
  }],
  ['ISO-05', 'graph-bfs', '#graph-run', () => {}],
]

for (const [id, screen, runSelector, prepare] of isolationCases) {
  test(`${id}: ${screen} hủy task trước close và restore globals`, async (t) => {
    preserveGlobals(t)
    const before = snapshotGlobals()
    let scheduler
    let cancelledBefore
    let pendingAtClose
    await withFullApp(({ document, window, scheduler: fixtureScheduler }) => {
      scheduler = fixtureScheduler
      SCREENS.find((entry) => entry.name === screen).open(document)
      prepare(document)
      assert.equal(scheduler.pendingCount, 0, 'Chưa chạy thì không có task')
      const run = document.querySelector(runSelector)
      assert.ok(run && !run.disabled, 'Nút chạy phải khả dụng')
      cancelledBefore = scheduler.cancelCount
      run.click()
      assert.equal(scheduler.pendingCount, 1, 'Phải thật sự có task đang chờ trước cleanup')
      trackClose(t, window, (close) => {
        pendingAtClose = scheduler.pendingCount
        return close()
      })
    })
    assert.equal(pendingAtClose, 0, 'Phải hủy task trước close')
    assert.equal(scheduler.pendingCount, 0, 'Không được để task sau fixture')
    assert.equal(scheduler.cancelCount, cancelledBefore + 1, 'Controller phải hủy đúng task')
    assertRestored(before)
  })
}

test('ISO-06: task ngoài controller bị báo lỗi và fixture kế tiếp cách ly', async (t) => {
  preserveGlobals(t)
  const before = snapshotGlobals()
  let firstScheduler
  let orphanId
  let spy
  let callbackRan = false
  let failure
  try {
    await withFullApp(({ window, scheduler }) => {
      firstScheduler = scheduler
      spy = trackClose(t, window)
      orphanId = scheduler.schedule(() => { callbackRan = true }, 100)
      assert.equal(scheduler.pendingCount, 1, 'Phải có task ngoài controller')
    })
  } catch (error) {
    failure = error
  }
  try {
    assert.equal(spy.mock.callCount(), 1, 'Vẫn phải close khi còn task')
    assertRestored(before)
    assert.equal(firstScheduler.pendingCount, 1, 'Không được xóa task để che lỗi')
    await withFullApp(({ scheduler }) => {
      assert.ok(scheduler !== firstScheduler, 'Fixture mới phải có scheduler riêng')
      assert.equal(scheduler.pendingCount, 0, 'Fixture mới phải sạch')
      scheduler.advance(100)
      assert.ok(!callbackRan, 'Không được chạy callback từ fixture cũ')
    })
    assertRestored(before)
    assert.ok(failure instanceof Error && failure.message === 'Scheduler còn 1 task sau cleanup',
      'Phải báo lỗi khi còn task sau cleanup')
  } finally {
    // Chỉ dọn task do chính test cố ý tạo sau khi kiểm tra postcondition.
    if (orphanId !== undefined) firstScheduler.cancel(orphanId)
  }
})
