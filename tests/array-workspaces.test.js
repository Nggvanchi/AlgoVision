import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'
import { initArray } from '../src/array.js'
import { declarationValues, parseStylesheet, readStyle } from './helpers/css-tokens.js'
import { initNavigation } from '../src/navigation.js'
import { SCREENS, withFullApp } from './helpers/app-dom.js'

// Array controller.
{
  function createArrayDOM() {
    const window = new Window()
    const { document } = window

    document.body.innerHTML = `
    <div id="array-visualizer"></div>
    <input id="array-value" />
    <input id="array-index" />
    <input id="array-target" />
    <input id="array-remove-index" />
    <button id="array-append"></button>
    <button id="array-insert"></button>
    <button id="array-remove"></button>
    <button id="array-find"></button>
    <button id="array-reset"></button>
    <p id="array-status"></p>
  `

    return { window, document }
  }

  test('khởi tạo Array Visualizer với mảng mặc định', () => {
    const { window, document } = createArrayDOM()

    try {
      const controller = initArray({ document })

      assert.deepEqual(controller.getNumbers(), [10, 20, 30, 40, 50])
      assert.equal(
        document.querySelectorAll('.array-cell').length,
        5,
      )
      assert.equal(
        document.querySelector('.array-cell-value').textContent,
        '10',
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('thêm phần tử vào cuối mảng', () => {
    const { window, document } = createArrayDOM()

    try {
      const controller = initArray({ document })

      document.querySelector('#array-value').value = '60'
      document.querySelector('#array-append').click()

      assert.deepEqual(
        controller.getNumbers(),
        [10, 20, 30, 40, 50, 60],
      )
      assert.equal(
        document.querySelectorAll('.array-cell').length,
        6,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('chèn phần tử vào index được chọn', () => {
    const { window, document } = createArrayDOM()

    try {
      const controller = initArray({ document })

      document.querySelector('#array-value').value = '25'
      document.querySelector('#array-index').value = '2'
      document.querySelector('#array-insert').click()

      assert.deepEqual(
        controller.getNumbers(),
        [10, 20, 25, 30, 40, 50],
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('xóa phần tử theo index', () => {
    const { window, document } = createArrayDOM()

    try {
      const controller = initArray({ document })

      document.querySelector('#array-remove-index').value = '1'
      document.querySelector('#array-remove').click()

      assert.deepEqual(
        controller.getNumbers(),
        [10, 30, 40, 50],
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('tìm kiếm giá trị có trong mảng', () => {
    const { window, document } = createArrayDOM()

    try {
      initArray({ document })

      document.querySelector('#array-target').value = '30'
      document.querySelector('#array-find').click()

      assert.match(
        document.querySelector('#array-status').textContent,
        /index 2/,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('hiển thị lỗi khi index không hợp lệ', () => {
    const { window, document } = createArrayDOM()

    try {
      initArray({ document })

      document.querySelector('#array-index').value = '-1'
      document.querySelector('#array-remove').click()

      assert.equal(
        document.querySelector('#array-status').dataset.state,
        'error',
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('reset khôi phục mảng ban đầu', () => {
    const { window, document } = createArrayDOM()

    try {
      const controller = initArray({ document })

      document.querySelector('#array-value').value = '60'
      document.querySelector('#array-append').click()
      document.querySelector('#array-reset').click()

      assert.deepEqual(
        controller.getNumbers(),
        [10, 20, 30, 40, 50],
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('xóa khi mảng đã rỗng hiện lỗi "đang rỗng"; xóa index sai khi chưa rỗng giữ thông báo cũ', () => {
    const { window, document } = createArrayDOM()

    try {
      const controller = initArray({ document })
      const status = document.querySelector('#array-status')
      const removeAt = (index) => {
        document.querySelector('#array-remove-index').value = String(index)
        document.querySelector('#array-remove').click()
      }

      removeAt(99)
      assert.equal(status.dataset.state, 'error')
      assert.match(status.textContent, /Index nằm ngoài phạm vi cho phép/)
      assert.ok(!/rỗng/.test(status.textContent), 'mảng chưa rỗng không được ghi "rỗng"')

      for (let i = 0; i < 5; i++) removeAt(0)
      assert.deepEqual(controller.getNumbers(), [])

      removeAt(0)
      assert.equal(status.dataset.state, 'error')
      assert.match(status.textContent, /đang rỗng/)
      assert.deepEqual(controller.getNumbers(), [])
    } finally {
      window.happyDOM.close()
    }
  })

  test('EDU3A2 array: copy từ template thật đúng phạm vi API', async () => {
    const window = new Window()
    try {
      window.document.body.innerHTML = readFileSync(new URL('../public/templates/app.html', import.meta.url), 'utf8')
      const section = window.document.querySelector('#array-section')
      assert.ok(section, 'module section tồn tại')
      const paragraphs = Array.from(section.querySelectorAll('p'), node => node.textContent.trim())
      for (const expected of [
    "Index từ 0. Thêm, chèn, xóa tạo mảng mới O(n). Tìm: tốt nhất O(1), xấu nhất O(n); chưa tính DOM.",
    "Thêm số hữu hạn vào cuối; giữ nguyên mảng đầu vào.",
    "Dùng giá trị ở ô Giá trị; chèn tại index nguyên từ 0 đến n.",
    "Xóa index nguyên từ 0 đến n−1; mảng rỗng báo lỗi.",
    "So sánh ===; trả index khớp đầu hoặc −1, không cần sắp xếp."
  ]) {
        assert.ok(paragraphs.includes(expected), 'EDU3A2 array copy: ' + expected)
      }
      for (const other of window.document.querySelectorAll('section[id]')) {
        if (other !== section) {
          assert.equal(other.textContent.includes("Index từ 0. Thêm, chèn, xóa tạo mảng mới O(n). Tìm: tốt nhất O(1), xấu nhất O(n); chưa tính DOM."), false, 'copy không rò sang module khác')
        }
      }
    } finally {
      await window.happyDOM.close()
    }
  })
}

// Array input focus css.
{
  const css = readStyle()
  const sheet = parseStylesheet(css)
  const values = (selector, property) => declarationValues(css, selector, property)

  test('ô nhập Array có vòng focus-visible 2px dùng token --av-focus', () => {
    assert.deepEqual(values('.array-operation-card input:focus-visible', 'outline'), ['2px solid var(--av-focus)'])
    assert.deepEqual(values('.array-operation-card input:focus-visible', 'outline-offset'), ['2px'])
  })

  test('vòng focus của Array không còn glow màu cứng thay thế token', () => {
    assert.deepEqual(values('.array-operation-card input:focus-visible', 'box-shadow'), [])
    assert.deepEqual(values('.array-operation-card input:focus', 'box-shadow'), [])
  })

  test('input BST và Hash Table không bị thêm rule focus riêng của Array', () => {
    assert.deepEqual(values('.bst-toolbar input:focus-visible', 'outline'), [])
    assert.deepEqual(values('.hash-toolbar input:focus-visible', 'outline'), [])
    assert.equal(sheet.rules.some((rule) => rule.selectors.includes('input:focus-visible')), false)
  })
}

// Array view.
{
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
      initNavigation(document)
      const open = (target) => document.querySelector(`[data-structure-nav="${target}"]`).click()
      open('array')
      const legacy = initArray({ document, initialNumbers: [10, 20] })
      const submit = (value) => {
        find('array-dynamic-value').value = value
        find('array-dynamic-form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }))
      }
      const stats = () => ['size', 'capacity', 'copies'].map((name) => find(`array-dynamic-${name}`).textContent)
      const slots = () => [...find('array-dynamic-slots').querySelectorAll('.array-cell-value')].map((cell) => cell.textContent)
      await check({ find, legacy, open, submit, stats, slots })
    } finally {
      await window.happyDOM.close()
    }
  }

  test('Chuyển màn hình Dynamic Array và giữ trạng thái Array hiện hữu', async () => {
    await withArray(({ find, legacy, open, submit, stats, slots }) => {
      const panel = find('dynamic-array-section')
      assert.equal(panel.hidden, true)
      assert.equal(find('array-section').hidden, false)

      find('array-value').value = '30'
      find('array-append').click()
      assert.deepEqual(legacy.getNumbers(), [10, 20, 30])
      assert.equal(find('array-status').textContent, 'Đã thêm 30 vào cuối mảng.')

      open('dynamic-array')
      assert.equal(panel.hidden, false)
      assert.equal(find('array-section').hidden, true)
      assert.equal(panel.ownerDocument.querySelector('#sidebar [aria-current="page"]').dataset.structureNav, 'dynamic-array')
      assert.deepEqual(stats(), ['0', '2', '0'])
      assert.deepEqual(slots(), ['Trống', 'Trống'])
      assert.equal(find('array-dynamic-slots').hasAttribute('tabindex'), false, 'Nhóm ô tự xuống dòng, chỉ đưa các control vào thứ tự Tab')
      submit('7')

      open('array')
      assert.equal(panel.hidden, true)
      assert.equal(find('array-section').hidden, false)
      assert.deepEqual(legacy.getNumbers(), [10, 20, 30])
      assert.equal(find('array-status').textContent, 'Đã thêm 30 vào cuối mảng.')
      open('dynamic-array')
      assert.deepEqual(stats(), ['1', '2', '0'])
      assert.deepEqual(slots(), ['7', 'Trống'])
    })
  })

  test('Append và resize cập nhật các ô và bộ đếm; Reset trả về trạng thái ban đầu', async () => {
    await withArray(({ find, open, submit, stats, slots }) => {
      open('dynamic-array')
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
    await withArray(({ find, open, submit, stats, slots }) => {
      open('dynamic-array')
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
}

// Static array view.
{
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
}

// Matrix view.
{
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
}
