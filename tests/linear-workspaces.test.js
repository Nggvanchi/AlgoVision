import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'
import { readFile } from 'node:fs/promises'
import { initLinkedList } from '../src/linked-list.js'
import { initQueue } from '../src/queue.js'
import { initStack } from '../src/stack.js'

// Linked list controller.
{
  const templatePath = new URL(
    '../public/templates/app.html',
    import.meta.url,
  )

  const template = await readFile(templatePath, 'utf8')

  function createVisualizer() {
    const window = new Window()
    const { document } = window

    document.body.innerHTML = template

    const controller = initLinkedList(document)

    return { window, document, controller }
  }

  test('khởi tạo Linked List Visualizer với dữ liệu mặc định', () => {
    const { window, controller } = createVisualizer()

    try {
      assert.deepEqual(controller.getValues(), [10, 20, 30])
      assert.equal(controller.getSize(), 3)
    } finally {
      window.happyDOM.close()
    }
  })

  test('thêm phần tử vào cuối danh sách', () => {
    const { window, document, controller } = createVisualizer()

    try {
      document.querySelector('#linked-list-value').value = '40'
      document.querySelector('#linked-list-append').click()

      assert.deepEqual(controller.getValues(), [10, 20, 30, 40])
      assert.match(
        document.querySelector('#linked-list-status').textContent,
        /Đã thêm 40/,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('thêm phần tử vào đầu danh sách', () => {
    const { window, document, controller } = createVisualizer()

    try {
      document.querySelector('#linked-list-value').value = '5'
      document.querySelector('#linked-list-prepend').click()

      assert.deepEqual(controller.getValues(), [5, 10, 20, 30])
    } finally {
      window.happyDOM.close()
    }
  })

  test('chèn phần tử tại vị trí được chọn', () => {
    const { window, document, controller } = createVisualizer()

    try {
      document.querySelector('#linked-list-value').value = '15'
      document.querySelector('#linked-list-index').value = '1'
      document.querySelector('#linked-list-insert').click()

      assert.deepEqual(controller.getValues(), [10, 15, 20, 30])
    } finally {
      window.happyDOM.close()
    }
  })

  test('xóa phần tử tại vị trí được chọn', () => {
    const { window, document, controller } = createVisualizer()

    try {
      document.querySelector('#linked-list-index').value = '1'
      document.querySelector('#linked-list-remove').click()

      assert.deepEqual(controller.getValues(), [10, 30])
      assert.match(
        document.querySelector('#linked-list-status').textContent,
        /Đã xóa giá trị 20/,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('tìm thấy giá trị và hiển thị vị trí', () => {
    const { window, document } = createVisualizer()

    try {
      document.querySelector('#linked-list-target').value = '20'
      document.querySelector('#linked-list-find').click()

      assert.match(
        document.querySelector('#linked-list-status').textContent,
        /Tìm thấy 20 tại vị trí 1/,
      )

      assert.equal(
        document.querySelectorAll(
          '#linked-list-visualizer .linked-list-node.is-highlighted',
        ).length,
        1,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('thông báo khi không tìm thấy giá trị', () => {
    const { window, document } = createVisualizer()

    try {
      document.querySelector('#linked-list-target').value = '99'
      document.querySelector('#linked-list-find').click()

      assert.match(
        document.querySelector('#linked-list-status').textContent,
        /Không tìm thấy giá trị 99/,
      )

      assert.equal(
        document.querySelectorAll(
          '#linked-list-visualizer .linked-list-node.is-highlighted',
        ).length,
        0,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('hiển thị lỗi khi giá trị cần thêm bị bỏ trống', () => {
    const { window, document, controller } = createVisualizer()

    try {
      document.querySelector('#linked-list-value').value = ''
      document.querySelector('#linked-list-append').click()

      assert.deepEqual(controller.getValues(), [10, 20, 30])
      assert.match(
        document.querySelector('#linked-list-status').textContent,
        /Vui lòng nhập/,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('hiển thị lỗi khi vị trí chèn không hợp lệ', () => {
    const { window, document, controller } = createVisualizer()

    try {
      document.querySelector('#linked-list-value').value = '15'
      document.querySelector('#linked-list-index').value = '99'
      document.querySelector('#linked-list-insert').click()

      assert.deepEqual(controller.getValues(), [10, 20, 30])
      assert.match(
        document.querySelector('#linked-list-status').textContent,
        /Vị trí không hợp lệ/,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('VIS-01: trạng thái lỗi dùng bảng màu lỗi và trở lại màu thông tin sau khi thao tác', async () => {
    const { window, document, controller } = createVisualizer()

    try {
      const style = document.createElement('style')
      style.textContent = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8')
      document.head.append(style)

      const status = document.querySelector('#linked-list-status')
      const valueInput = document.querySelector('#linked-list-value')
      const appendButton = document.querySelector('#linked-list-append')
      const statusColors = () => {
        const { color, backgroundColor, borderTopColor } = window.getComputedStyle(status)
        return { color, backgroundColor, borderTopColor }
      }
      assert.equal(status.dataset.type, 'info')
      const initialColors = statusColors()

      valueInput.value = ''
      appendButton.click()
      assert.equal(status.dataset.type, 'error')
      assert.equal(status.textContent, 'Vui lòng nhập giá trị cần thêm là một số hợp lệ.')
      assert.ok(document.activeElement === valueInput, 'Lỗi nhập liệu đưa focus về ô giá trị')
      assert.deepEqual(controller.getValues(), [10, 20, 30])
      const errorColors = statusColors()

      valueInput.value = '40'
      appendButton.click()
      assert.equal(status.dataset.type, 'info')
      assert.equal(status.textContent, 'Đã thêm 40 vào cuối danh sách.')
      assert.deepEqual(controller.getValues(), [10, 20, 30, 40])
      assert.deepEqual(statusColors(), initialColors)

      document.querySelector('#linked-list-reset').click()
      assert.equal(status.dataset.type, 'info')
      assert.equal(status.textContent, 'Đã khôi phục danh sách liên kết ban đầu.')
      assert.deepEqual(controller.getValues(), [10, 20, 30])
      assert.deepEqual(statusColors(), initialColors)
      assert.equal(status.getAttribute('role'), 'status')
      assert.equal(status.getAttribute('aria-live'), 'polite')
      assert.deepEqual(errorColors, {
        color: '#B91C1C',
        backgroundColor: '#FEE2E2',
        borderTopColor: '#B91C1C',
      })
    } finally {
      await window.happyDOM.close()
    }
  })

  test('khôi phục danh sách và xóa trạng thái nhập', () => {
    const { window, document, controller } = createVisualizer()

    try {
      document.querySelector('#linked-list-value').value = '40'
      document.querySelector('#linked-list-append').click()

      document.querySelector('#linked-list-index').value = '1'
      document.querySelector('#linked-list-target').value = '20'
      document.querySelector('#linked-list-reset').click()

      assert.deepEqual(controller.getValues(), [10, 20, 30])
      assert.equal(document.querySelector('#linked-list-value').value, '')
      assert.equal(document.querySelector('#linked-list-index').value, '')
      assert.equal(document.querySelector('#linked-list-target').value, '')
    } finally {
      window.happyDOM.close()
    }
  })

  test('xóa khi danh sách đã rỗng hiện lỗi "đang rỗng"; xóa vị trí sai khi chưa rỗng giữ thông báo cũ', () => {
    const { window, document, controller } = createVisualizer()

    try {
      const status = document.querySelector('#linked-list-status')
      const removeAt = (index) => {
        document.querySelector('#linked-list-index').value = String(index)
        document.querySelector('#linked-list-remove').click()
      }

      removeAt(99)
      assert.match(status.textContent, /Vị trí không hợp lệ/)
      assert.ok(!/rỗng/.test(status.textContent), 'danh sách chưa rỗng không được ghi "rỗng"')

      for (let i = 0; i < 3; i++) removeAt(0)
      assert.deepEqual(controller.getValues(), [])

      removeAt(0)
      assert.match(status.textContent, /đang rỗng/)
      assert.deepEqual(controller.getValues(), [])
    } finally {
      window.happyDOM.close()
    }
  })

  test('EDU3A2 linked-list: copy từ template thật đúng phạm vi API', async () => {
    const window = new Window()
    try {
      window.document.body.innerHTML = readFileSync(new URL('../public/templates/app.html', import.meta.url), 'utf8')
      const section = window.document.querySelector('#linked-list-section')
      assert.ok(section, 'module section tồn tại')
      const paragraphs = Array.from(section.querySelectorAll('p'), node => node.textContent.trim())
      for (const expected of [
    "HEAD trỏ nút đầu, next cuối là NULL; index từ 0. Thêm, chèn, xóa đổi list tại chỗ; trả mảng mới O(n), chưa tính DOM.",
    "Nối đầu O(1), tìm cuối O(n); cả hai API trả toArray nên O(n).",
    "Chèn số hữu hạn tại index nguyên 0..size; API O(n) gồm toArray.",
    "Xóa index nguyên 0..size−1; trả giá trị đã xóa và mảng mới, O(n).",
    "Duyệt next, so sánh ===; trả index khớp đầu hoặc −1, không đổi list. Tốt nhất O(1), xấu nhất O(n)."
  ]) {
        assert.ok(paragraphs.includes(expected), 'EDU3A2 linked-list copy: ' + expected)
      }
      for (const other of window.document.querySelectorAll('section[id]')) {
        if (other !== section) {
          assert.equal(other.textContent.includes("HEAD trỏ nút đầu, next cuối là NULL; index từ 0. Thêm, chèn, xóa đổi list tại chỗ; trả mảng mới O(n), chưa tính DOM."), false, 'copy không rò sang module khác')
        }
      }
    } finally {
      await window.happyDOM.close()
    }
  })
}

// Queue controller.
{
  function createQueueDOM() {
    const window = new Window()
    const { document } = window

    document.body.innerHTML = `
    <div id="queue-visualizer"></div>

    <input id="queue-value" type="number" />

    <button id="queue-enqueue">Enqueue</button>
    <button id="queue-dequeue">Dequeue</button>
    <button id="queue-front">Front</button>
    <button id="queue-reset">Reset</button>

    <p id="queue-status" role="status"></p>
  `

    return { window, document }
  }

  test('khởi tạo Queue controller với dữ liệu mặc định', () => {
    const { window, document } = createQueueDOM()

    try {
      const controller = initQueue(document)

      assert.deepEqual(controller.getQueue(), [10, 20, 30])
      assert.equal(
        document.querySelectorAll('.queue-cell').length,
        3,
      )
      assert.equal(
        document.querySelector('.queue-front-label').textContent,
        'FRONT',
      )
      assert.equal(
        document.querySelector('.queue-rear-label').textContent,
        'REAR',
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('Enqueue thêm phần tử vào cuối Queue', () => {
    const { window, document } = createQueueDOM()

    try {
      const controller = initQueue(document)
      document.querySelector('#queue-value').value = '40'

      document.querySelector('#queue-enqueue').click()

      assert.deepEqual(controller.getQueue(), [10, 20, 30, 40])
      assert.equal(
        document.querySelector('.queue-rear-label')
          .previousSibling.textContent,
        '40',
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('Dequeue loại bỏ phần tử đầu tiên', () => {
    const { window, document } = createQueueDOM()

    try {
      const controller = initQueue(document)

      document.querySelector('#queue-dequeue').click()

      assert.deepEqual(controller.getQueue(), [20, 30])
      assert.equal(
        document.querySelector('.queue-front-label')
          .previousSibling.textContent,
        '20',
      )
      assert.match(
        document.querySelector('#queue-status').textContent,
        /10/,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('Front không làm thay đổi Queue', () => {
    const { window, document } = createQueueDOM()

    try {
      const controller = initQueue(document)

      document.querySelector('#queue-front').click()

      assert.deepEqual(controller.getQueue(), [10, 20, 30])
      assert.match(
        document.querySelector('#queue-status').textContent,
        /10/,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('Reset khôi phục Queue ban đầu', () => {
    const { window, document } = createQueueDOM()

    try {
      const controller = initQueue(document)

      document.querySelector('#queue-dequeue').click()
      document.querySelector('#queue-reset').click()

      assert.deepEqual(controller.getQueue(), [10, 20, 30])
      assert.equal(
        document.querySelectorAll('.queue-cell').length,
        3,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('hiển thị lỗi khi Enqueue không có giá trị', () => {
    const { window, document } = createQueueDOM()

    try {
      const controller = initQueue(document)
      document.querySelector('#queue-value').value = ''

      document.querySelector('#queue-enqueue').click()

      assert.deepEqual(controller.getQueue(), [10, 20, 30])
      assert.equal(
        document.querySelector('#queue-status').classList.contains('is-error'),
        true,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('thông báo khi Dequeue Queue rỗng', () => {
    const { window, document } = createQueueDOM()

    try {
      const controller = initQueue(document)

      for (let i = 0; i < 3; i++) {
        document.querySelector('#queue-dequeue').click()
      }

      assert.deepEqual(controller.getQueue(), [])
      assert.equal(
        document.querySelector('.queue-empty').textContent,
        'Queue đang rỗng.',
      )

      document.querySelector('#queue-dequeue').click()

      assert.equal(
        document.querySelector('#queue-status').classList.contains('is-error'),
        true,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('EDU3A2 queue: copy từ template thật đúng phạm vi API', async () => {
    const window = new Window()
    try {
      window.document.body.innerHTML = readFileSync(new URL('../public/templates/app.html', import.meta.url), 'utf8')
      const section = window.document.querySelector('#queue-section')
      assert.ok(section, 'module section tồn tại')
      const paragraphs = Array.from(section.querySelectorAll('p'), node => node.textContent.trim())
      for (const expected of [
    "FRONT ở đầu, REAR ở cuối. Enqueue/Dequeue tạo mảng mới; toàn API O(n) do kiểm dữ liệu/copy, chưa tính DOM.",
    "Lấy FRONT theo FIFO; Queue rỗng báo lỗi.",
    "Đọc FRONT O(1), không xóa; Queue rỗng báo lỗi."
  ]) {
        assert.ok(paragraphs.includes(expected), 'EDU3A2 queue copy: ' + expected)
      }
      for (const other of window.document.querySelectorAll('section[id]')) {
        if (other !== section) {
          assert.equal(other.textContent.includes("FRONT ở đầu, REAR ở cuối. Enqueue/Dequeue tạo mảng mới; toàn API O(n) do kiểm dữ liệu/copy, chưa tính DOM."), false, 'copy không rò sang module khác')
        }
      }
    } finally {
      await window.happyDOM.close()
    }
  })
}

// Stack controller.
{
  function createStackDOM() {
    const window = new Window()
    const { document } = window

    document.body.innerHTML = `
    <div id="stack-visualizer"></div>

    <input id="stack-value" type="number" />

    <button id="stack-push">Push</button>
    <button id="stack-pop">Pop</button>
    <button id="stack-peek">Peek</button>
    <button id="stack-reset">Reset</button>

    <p id="stack-status" role="status"></p>
  `

    return { window, document }
  }

  test('khởi tạo Stack controller với dữ liệu mặc định', () => {
    const { window, document } = createStackDOM()

    try {
      const controller = initStack(document)

      assert.deepEqual(controller.getStack(), [10, 20, 30])
      assert.equal(
        document.querySelectorAll('.stack-cell').length,
        3,
      )
      assert.match(
        document.querySelector('#stack-status').textContent,
        /sẵn sàng/,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('Push thêm giá trị vào đỉnh Stack', () => {
    const { window, document } = createStackDOM()

    try {
      const controller = initStack(document)
      document.querySelector('#stack-value').value = '40'

      document.querySelector('#stack-push').click()

      assert.deepEqual(controller.getStack(), [10, 20, 30, 40])
      assert.equal(
        document.querySelector('.stack-top-label').previousSibling.textContent,
        '40',
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('Pop xóa phần tử trên đỉnh Stack', () => {
    const { window, document } = createStackDOM()

    try {
      const controller = initStack(document)

      document.querySelector('#stack-pop').click()

      assert.deepEqual(controller.getStack(), [10, 20])
      assert.equal(
        document.querySelectorAll('.stack-cell').length,
        2,
      )
      assert.match(
        document.querySelector('#stack-status').textContent,
        /30/,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('Peek không làm thay đổi Stack', () => {
    const { window, document } = createStackDOM()

    try {
      const controller = initStack(document)

      document.querySelector('#stack-peek').click()

      assert.deepEqual(controller.getStack(), [10, 20, 30])
      assert.match(
        document.querySelector('#stack-status').textContent,
        /30/,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('Reset khôi phục Stack ban đầu', () => {
    const { window, document } = createStackDOM()

    try {
      const controller = initStack(document)

      document.querySelector('#stack-pop').click()
      document.querySelector('#stack-reset').click()

      assert.deepEqual(controller.getStack(), [10, 20, 30])
      assert.equal(
        document.querySelectorAll('.stack-cell').length,
        3,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('hiển thị lỗi khi Push mà không nhập giá trị', () => {
    const { window, document } = createStackDOM()

    try {
      const controller = initStack(document)

      document.querySelector('#stack-value').value = ''
      document.querySelector('#stack-push').click()

      assert.deepEqual(controller.getStack(), [10, 20, 30])
      assert.match(
        document.querySelector('#stack-status').textContent,
        /Vui lòng nhập giá trị/,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('hiển thị thông báo khi Pop Stack rỗng', () => {
    const { window, document } = createStackDOM()

    try {
      const controller = initStack(document)

      for (let i = 0; i < 3; i++) {
        document.querySelector('#stack-pop').click()
      }

      assert.deepEqual(controller.getStack(), [])
      assert.equal(
        document.querySelector('.stack-empty').textContent,
        'Stack đang rỗng.',
      )

      document.querySelector('#stack-pop').click()

      assert.deepEqual(controller.getStack(), [])
      assert.match(
        document.querySelector('#stack-status').textContent,
        /Stack đang rỗng/,
      )
    } finally {
      window.happyDOM.close()
    }
  })

  test('EDU3A2 stack: copy từ template thật đúng phạm vi API', async () => {
    const window = new Window()
    try {
      window.document.body.innerHTML = readFileSync(new URL('../public/templates/app.html', import.meta.url), 'utf8')
      const section = window.document.querySelector('#stack-section')
      assert.ok(section, 'module section tồn tại')
      const paragraphs = Array.from(section.querySelectorAll('p'), node => node.textContent.trim())
      for (const expected of [
    "TOP ở cuối mảng. Push/Pop tạo bản sao; Peek chỉ đọc. Toàn API O(n) do kiểm dữ liệu; chưa tính DOM.",
    "Lấy TOP theo LIFO; Stack rỗng báo lỗi.",
    "Đọc TOP O(1), không xóa; Stack rỗng báo lỗi."
  ]) {
        assert.ok(paragraphs.includes(expected), 'EDU3A2 stack copy: ' + expected)
      }
      for (const other of window.document.querySelectorAll('section[id]')) {
        if (other !== section) {
          assert.equal(other.textContent.includes("TOP ở cuối mảng. Push/Pop tạo bản sao; Peek chỉ đọc. Toàn API O(n) do kiểm dữ liệu; chưa tính DOM."), false, 'copy không rò sang module khác')
        }
      }
    } finally {
      await window.happyDOM.close()
    }
  })
}
