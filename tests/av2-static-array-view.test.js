import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'

import { initArray } from '../src/array.js'
import { initNavigation } from '../src/navigation.js'

const template = readFileSync(new URL('../public/templates/app.html', import.meta.url), 'utf8')

async function withArray(check) {
  const window = new Window()
  const { document } = window
  try {
    document.body.innerHTML = template
    const find = (id) => {
      const node = document.getElementById(id)
      assert.ok(node, `Thiếu #${id} trong template thật`)
      return node
    }
    initNavigation(document)
    const open = (target) => document.querySelector(`[data-structure-nav="${target}"]`).click()
    open('static-array')
    const legacy = initArray({ document, initialNumbers: [7, 8] })
    const cells = (id) => [...find(id).querySelectorAll('.array-cell-value')].map((node) => node.textContent)
    const submit = (action, index, value = '') => {
      const form = find('array-static-form')
      find('array-static-index').value = index
      find('array-static-value').value = value
      const submitter = form.querySelector(`button[value="${action}"]`)
      assert.ok(submitter)
      const accepted = form.dispatchEvent(new window.SubmitEvent('submit', { bubbles: true, cancelable: true, submitter }))
      assert.equal(accepted, false, 'Thao tác không được điều hướng trang')
    }
    await check({ find, legacy, open, cells, submit, window })
  } finally {
    await window.happyDOM.close()
  }
}

test('STA-09: Static Array là một màn riêng, năm ô, size/capacity cố định', async () => {
  await withArray(({ find, cells }) => {
    const panel = find('array-static')
    const slots = find('array-static-slots')
    const section = panel.closest('section')
    assert.equal(section.id, 'static-array-section')
    assert.equal(section.hidden, false)
    assert.equal(find('array-section').hidden, true)
    assert.match(section.querySelector('h2').textContent, /Static Array/)
    assert.equal(find('array-static-size').textContent, '5')
    assert.equal(find('array-static-capacity').textContent, '5')
    assert.deepEqual(cells(slots.id), ['10', '20', '30', '40', '50'])
    assert.deepEqual([...slots.querySelectorAll('.array-cell-index')].map((node) => node.textContent), ['index 0', 'index 1', 'index 2', 'index 3', 'index 4'])
    assert.ok(find('array-static-form').parentElement === panel.parentElement, 'form thuộc cùng workspace')
    assert.deepEqual([...find('array-static-form').querySelectorAll('button')].map((node) => node.textContent.trim()), ['Access', 'Update', 'Reset'])
  })
})

test('STA-09: Access, Update, validation và Reset phản ánh đúng trạng thái', async () => {
  await withArray(({ find, cells, submit, window }) => {
    const status = find('array-static-status')
    assert.equal(status.getAttribute('role'), 'status')
    submit('access', '4')
    assert.match(status.textContent, /4.*50/)
    assert.deepEqual(cells('array-static-slots'), ['10', '20', '30', '40', '50'])

    submit('update', '2', '-1.5')
    assert.deepEqual(cells('array-static-slots'), ['10', '20', '-1.5', '40', '50'])
    assert.match(status.textContent, /2.*-1\.5/)
    for (const [action, index, value, notice] of [
      ['access', '', '', /nhập index/],
      ['access', '2.5', '', /số nguyên/],
      ['update', '5', '99', /phạm vi/],
      ['update', '2', '', /nhập giá trị/],
    ]) {
      submit(action, index, value)
      assert.match(status.textContent, notice)
      assert.deepEqual(cells('array-static-slots'), ['10', '20', '-1.5', '40', '50'])
    }
    find('array-static-form').dispatchEvent(new window.Event('reset', { bubbles: true }))
    assert.deepEqual(cells('array-static-slots'), ['10', '20', '30', '40', '50'])
    assert.match(status.textContent, /Khôi phục/i)
  })
})

test('STA-10: Static, Dynamic và Array hiện hữu giữ trạng thái riêng', async () => {
  await withArray(({ find, legacy, open, cells, submit, window }) => {
    open('array')
    find('array-value').value = '9'
    find('array-append').click()
    open('dynamic-array')
    find('array-dynamic-value').value = '42'
    find('array-dynamic-form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }))

    open('static-array')
    submit('update', '0', '-7')
    open('dynamic-array')
    open('static-array')
    assert.deepEqual(cells('array-static-slots'), ['-7', '20', '30', '40', '50'])
    assert.deepEqual(legacy.getNumbers(), [7, 8, 9])
    assert.deepEqual(cells('array-dynamic-slots'), ['42', 'Trống'])

    find('array-static-form').dispatchEvent(new window.Event('reset', { bubbles: true }))
    assert.deepEqual(cells('array-static-slots'), ['10', '20', '30', '40', '50'])
    assert.deepEqual(legacy.getNumbers(), [7, 8, 9])
    assert.equal(find('array-status').textContent, 'Đã thêm 9 vào cuối mảng.')
    assert.deepEqual(cells('array-dynamic-slots'), ['42', 'Trống'])
    assert.equal(find('array-dynamic-copies').textContent, '0')
  })
})
