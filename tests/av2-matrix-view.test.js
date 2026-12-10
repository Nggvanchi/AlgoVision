import assert from 'node:assert/strict'
import test from 'node:test'
import { SCREENS, withFullApp } from './helpers/app-dom.js'

const initial = ['10', '20', '30', '40', '50', '60']

async function withMatrix(check) {
  await withFullApp(({ document, window }) => {
    const open = (name) => {
      const sidebar = document.querySelector(`[data-structure-nav="${name}"]`)
      if (sidebar) sidebar.click()
      else SCREENS.find((screen) => screen.name === name)?.open(document)
      if (name !== 'dashboard') {
        const target = document.getElementById(`${name}-section`)
        assert.ok(target && !target.hidden, `Điều hướng phải mở màn ${name}`)
      }
    }
    open('matrix')
    const byId = (id) => document.getElementById(id)
    const panel = byId('array-matrix')
    assert.ok(panel, 'Thiếu panel Matrix trong template thật')
    const form = byId('array-matrix-form')
    const slots = byId('array-matrix-slots')
    const status = byId('array-matrix-status')
    assert.ok(form && slots && status, 'Matrix phải có form, ô dữ liệu và status')

    const cells = (id = slots.id) =>
      [...byId(id).querySelectorAll('.array-cell-value')].map((node) => node.textContent)

    function submit(operation, row, column, value = '') {
      const rowInput = byId('array-matrix-row')
      rowInput.value = row
      byId('array-matrix-column').value = column
      byId('array-matrix-value').value = value
      rowInput.focus()
      const submitter = form.querySelector(`button[value="${operation}"]`)
      const event = new window.SubmitEvent('submit', { bubbles: true, cancelable: true, submitter })
      assert.equal(form.dispatchEvent(event), false, 'Submit không được điều hướng trang')
      assert.ok(document.activeElement === rowInput, 'Controller phải giữ focus ở input')
    }

    return check({ byId, cells, form, open, panel, slots, status, submit, window })
  })
}

test('MAT-09/12: màn Matrix và form, hai hàng có ba ô và tọa độ rõ ràng', async () => {
  await withMatrix(({ panel, form, slots, status }) => {
    assert.equal(panel.closest('section').id, 'matrix-section')
    assert.equal(panel.closest('section').hidden, false)
    assert.match(panel.closest('section').querySelector('h2').textContent, /Matrix/)
    assert.equal(form.tagName, 'FORM')
    assert.equal(status.getAttribute('role'), 'status')
    assert.deepEqual([...form.querySelectorAll('button')].map((button) => [button.type, button.textContent.trim()]),
      [['submit', 'Access'], ['submit', 'Update'], ['reset', 'Reset']])
    assert.deepEqual([...form.querySelectorAll('input')].map((input) => [input.id, input.type, input.labels.length]),
      [['array-matrix-row', 'number', 1], ['array-matrix-column', 'number', 1], ['array-matrix-value', 'number', 1]])
    const rows = [...slots.children]
    assert.deepEqual(rows.map((row) => [...row.children].map((cell) =>
      [cell.querySelector('.array-cell-value').textContent, cell.querySelector('.array-cell-index').textContent])), [
      [['10', '(0, 0)'], ['20', '(0, 1)'], ['30', '(0, 2)']],
      [['40', '(1, 0)'], ['50', '(1, 1)'], ['60', '(1, 2)']],
    ])
  })
})

test('MAT-10/13: Access giữ nguyên ô; Update một ô; native Reset trả dữ liệu ban đầu', async () => {
  await withMatrix(({ byId, cells, form, slots, status, submit }) => {
    const firstCell = slots.querySelector('.array-cell')
    submit('access', '1', '2')
    assert.deepEqual(cells(), initial)
    assert.ok(slots.querySelector('.array-cell') === firstCell, 'Access không dựng lại các ô')
    assert.equal(status.textContent, 'Ô (1, 2): 60.')
    assert.equal(status.dataset.state, 'success')

    byId('array-matrix-row').value = '0'
    byId('array-matrix-column').value = '1'
    byId('array-matrix-value').value = '-2.5'
    form.querySelector('button[value="update"]').click()
    assert.deepEqual(cells(), ['10', '-2.5', '30', '40', '50', '60'])
    assert.equal(status.textContent, 'Ô (0, 1): -2.5.')

    form.querySelector('button[type="reset"]').click()
    assert.deepEqual(cells(), initial)
    assert.equal(byId('array-matrix-value').value, '', 'Native Reset phải xóa giá trị nhập')
    assert.match(status.textContent, /khôi phục Matrix/i)
    assert.equal(status.dataset.state, 'success')
  })
})

test('MAT-11/13: lỗi tọa độ hoặc giá trị không đổi ô, hiển thị lỗi và phục hồi khi sửa input', async () => {
  await withMatrix(({ cells, slots, status, submit }) => {
    submit('update', '0', '1', '77')
    const firstCell = slots.querySelector('.array-cell')
    for (const [operation, row, column, value, notice] of [
      ['access', '', '1', '', /nhập hàng/],
      ['access', '0', '', '', /nhập cột/],
      ['update', '1', '-1', '5', /phạm vi/],
      ['access', '0', '3', '', /phạm vi/],
      ['access', '0.5', '1', '', /số nguyên/],
      ['update', '1', '0', '', /nhập giá trị/],
    ]) {
      submit(operation, row, column, value)
      assert.deepEqual(cells(), ['10', '77', '30', '40', '50', '60'])
      assert.ok(slots.querySelector('.array-cell') === firstCell, 'Lỗi không dựng lại các ô')
      assert.equal(status.dataset.state, 'error')
      assert.match(status.textContent, notice)
    }
    submit('access', '0', '1')
    assert.equal(status.textContent, 'Ô (0, 1): 77.')
    assert.equal(status.dataset.state, 'success')
  })
})

test('MAT-14/15: bốn chế độ độc lập qua Reset và điều hướng thật', async () => {
  await withMatrix(({ byId, cells, form, open, submit, window }) => {
    open('array')
    byId('array-value').value = '71'
    byId('array-append').click()
    open('dynamic-array')
    byId('array-dynamic-value').value = '72'
    byId('array-dynamic-form').dispatchEvent(new window.Event('submit', { cancelable: true }))
    open('static-array')
    byId('array-static-index').value = '0'
    byId('array-static-value').value = '73'
    byId('array-static-form').querySelector('button[value="update"]').click()

    open('matrix')
    submit('update', '1', '2', '74')
    open('dashboard')
    assert.equal(byId('matrix-section').hidden, true)
    open('matrix')
    assert.equal(byId('matrix-section').hidden, false)
    assert.equal(byId('array-section').hidden, true)
    assert.equal(byId('static-array-section').hidden, true)
    assert.equal(byId('dynamic-array-section').hidden, true)
    assert.deepEqual(cells(), ['10', '20', '30', '40', '50', '74'])

    const otherStates = () => ['array-visualizer', 'array-dynamic-slots', 'array-static-slots'].map((id) => cells(id))
    const expected = [[...initial.slice(0, 5), '71'], ['72', 'Trống'], ['73', '20', '30', '40', '50']]
    assert.deepEqual(otherStates(), expected)
    form.querySelector('button[type="reset"]').click()
    assert.deepEqual(cells(), initial)
    assert.deepEqual(otherStates(), expected)
  })
})

test('MAT-16: học liệu tách truy cập trực tiếp, validation, bản sao, Reset, lưu trữ và DOM', async () => {
  await withMatrix(({ panel }) => {
    const notes = panel.parentElement.querySelector(':scope > .studio-notes[aria-label="Nội dung học tập"]')
    assert.ok(notes !== null)
    const text = notes.textContent
    assert.match(text, /index = row \* 3 \+ column/)
    assert.match(text, /đọc\/ghi trực tiếp.*O\(1\)/)
    assert.match(text, /Kiểm tra snapshot.*O\(rows × columns\)/)
    assert.match(text, /Update sao chép.*O\(rows × columns\)/)
    assert.match(text, /Reset và lưu trữ.*O\(rows × columns\)/)
    assert.match(text, /Dựng DOM.*O\(rows × columns\).*Access không dựng lại ô/s)
    assert.match(text, /không giả định JavaScript cấp phát bộ nhớ liên tục/)
  })
})
