import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'

import { initArray } from '../src/array.js'

const template = readFileSync(new URL('../public/templates/app.html', import.meta.url), 'utf8')

async function withArray(check) {
  const window = new Window()
  const { document } = window
  try {
    document.body.innerHTML = template
    const find = (id) => {
      const element = document.getElementById(id)
      assert.ok(element, `Thiếu phần tử ${id} trên template thật`)
      return element
    }
    find('array-section').hidden = false
    const legacy = initArray({ document, initialNumbers: [10, 20] })
    const submit = (value) => {
      find('array-dynamic-value').value = value
      find('array-dynamic-form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }))
    }
    const stats = () => ['size', 'capacity', 'copies'].map((name) => find(`array-dynamic-${name}`).textContent)
    const slots = () => [...find('array-dynamic-slots').querySelectorAll('.array-cell-value')].map((cell) => cell.textContent)
    await check({ find, legacy, submit, stats, slots })
  } finally {
    await window.happyDOM.close()
  }
}

test('Chuyển chế độ Dynamic Array bằng nút chuẩn và giữ trạng thái Array hiện hữu', async () => {
  await withArray(({ find, legacy, submit, stats, slots }) => {
    const toggle = find('array-dynamic-toggle')
    const panel = find('array-dynamic-panel')
    assert.equal(toggle.getAttribute('aria-controls'), panel.id)
    assert.equal(toggle.getAttribute('aria-expanded'), 'false')
    assert.equal(panel.hidden, true)
    assert.equal(find('array-legacy-panel').hidden, false)

    find('array-value').value = '30'
    find('array-append').click()
    assert.deepEqual(legacy.getNumbers(), [10, 20, 30])
    assert.equal(find('array-status').textContent, 'Đã thêm 30 vào cuối mảng.')

    toggle.focus()
    toggle.click()
    assert.ok(toggle.ownerDocument.activeElement === toggle, 'Focus phải ở lại nút đổi chế độ')
    assert.equal(toggle.getAttribute('aria-expanded'), 'true')
    assert.equal(panel.hidden, false)
    assert.equal(find('array-legacy-panel').hidden, true)
    assert.equal(find('array-legacy-operations').hidden, true)
    assert.deepEqual(stats(), ['0', '2', '0'])
    assert.deepEqual(slots(), ['Trống', 'Trống'])
    assert.equal(find('array-dynamic-slots').hasAttribute('tabindex'), false, 'Nhóm ô tự xuống dòng, chỉ đưa các control vào thứ tự Tab')
    submit('7')

    toggle.click()
    assert.equal(toggle.getAttribute('aria-expanded'), 'false')
    assert.equal(panel.hidden, true)
    assert.equal(find('array-legacy-operations').hidden, false)
    assert.deepEqual(legacy.getNumbers(), [10, 20, 30])
    assert.equal(find('array-status').textContent, 'Đã thêm 30 vào cuối mảng.')
    toggle.click()
    assert.deepEqual(stats(), ['1', '2', '0'])
    assert.deepEqual(slots(), ['7', 'Trống'])
  })
})

test('Append và resize cập nhật các ô và bộ đếm; Reset trả về trạng thái ban đầu', async () => {
  await withArray(({ find, submit, stats, slots }) => {
    find('array-dynamic-toggle').click()
    submit('7')
    assert.deepEqual(stats(), ['1', '2', '0'])
    submit('7')
    assert.deepEqual(stats(), ['2', '2', '0'])
    submit('-4.5')
    assert.deepEqual(stats(), ['3', '4', '2'])
    assert.deepEqual(slots(), ['7', '7', '-4.5', 'Trống'])

    find('array-dynamic-reset').click()
    assert.deepEqual(stats(), ['0', '2', '0'])
    assert.deepEqual(slots(), ['Trống', 'Trống'])
  })
})

test('Validation của Dynamic Array giữ nguyên giá trị, capacity và bộ đếm', async () => {
  await withArray(({ find, submit, stats, slots }) => {
    find('array-dynamic-toggle').click()
    submit('9')
    submit('')
    const status = find('array-dynamic-status')
    assert.equal(status.getAttribute('role'), 'status')
    assert.match(status.textContent, /Vui lòng nhập/)
    assert.deepEqual(stats(), ['1', '2', '0'])
    assert.deepEqual(slots(), ['9', 'Trống'])

    for (let value = 1; value < 64; value++) submit(String(value))
    const full = slots()
    submit('99')
    assert.match(status.textContent, /64/)
    assert.deepEqual(stats(), ['64', '64', '62'])
    assert.deepEqual(slots(), full)
  })
})
