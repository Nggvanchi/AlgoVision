import test from 'node:test'
import assert from 'node:assert/strict'
import { withFullApp, SCREENS } from './helpers/app-dom.js'
import { VISUALIZER_MODULES } from './helpers/visualizer-modules.js'
import { readStyle, declarationValues } from './helpers/css-tokens.js'
import { Window } from 'happy-dom'
import * as pseudocodeView from '../src/pseudocode-view.js'

// Learning panel.
{
  for (const section of ['sorting', 'search', 'bst', 'hash-table', 'graph']) {
    test(`${section}: dropdown có nhãn, mặc định Mã giả và chỉ hiện đúng pane, giữ node/focus/live`, async () => {
      await withFullApp(({ document, window, scheduler }) => {
        const root = document.querySelector(`#${section}-section`)
        const panel = root.querySelector('.visualizer-panel')
        assert.equal(panel.querySelectorAll('select').length, 1, 'Learning Panel cần đúng một select')
        const select = panel.querySelector('select')
        assert.ok(select.closest('label') !== null, 'select cần nhãn thật')
        assert.deepEqual([...select.options].map(n => n.textContent), ['Mã giả', 'Trạng thái và độ phức tạp', 'Kiến thức'])
        assert.equal(select.value, 'pseudocode')
        assert.equal(panel.querySelectorAll('details,summary').length, 0)
        const panes = [...panel.querySelectorAll('[data-learning-pane]')]
        assert.deepEqual(panes.map(n => n.hidden), [false, true, true], 'mặc định chỉ hiện Mã giả')
        const nodes = panes.map(n => n.firstElementChild)
        const content = panes.map(n => n.innerHTML)
        const live = root.querySelector('[aria-live="polite"]')
        assert.ok(live !== null && live.closest('[data-learning-pane]') === null)
        const liveBefore = live.outerHTML
        const pending = scheduler.pendingCount
        select.focus()
        for (const value of ['complexity', 'knowledge', 'pseudocode', 'knowledge']) {
          select.value = value
          select.dispatchEvent(new window.Event('change', { bubbles: true }))
          assert.deepEqual(panes.filter(n => !n.hidden).map(n => n.dataset.learningPane), [value], 'chỉ pane đã chọn được hiện')
          assert.ok(document.activeElement === select, 'đổi pane phải giữ focus ở select')
          for (const [i, pane] of panes.entries()) {
            assert.ok(pane.firstElementChild === nodes[i], 'không dựng lại nội dung khi đổi pane')
            assert.equal(pane.innerHTML, content[i], 'đổi pane không sửa nội dung')
          }
          assert.equal(live.outerHTML, liveBefore, 'đổi pane không cập nhật live')
          assert.equal(scheduler.pendingCount, pending, 'đổi pane không đụng scheduler')
        }
      })
    })
  }

  test('dropdown giữ lựa chọn riêng từng màn qua điều hướng và đổi thuật toán', async () => {
    await withFullApp(({ document, window }) => {
      const selects = [...document.querySelectorAll('[data-learning-select]')]
      assert.equal(selects.length, 5, 'cần dropdown cho cả năm màn')
      const values = selects.map((_, i) => i % 2 ? 'complexity' : 'knowledge')
      for (const [i, select] of selects.entries()) {
        select.value = values[i]
        select.dispatchEvent(new window.Event('change', { bubbles: true }))
      }
      for (const screen of SCREENS) screen.open(document)
      assert.deepEqual(selects.map(n => n.value), values, 'không reset lựa chọn khi điều hướng')
      for (const [i, select] of selects.entries()) {
        const panel = select.closest('.visualizer-panel')
        assert.deepEqual([...panel.querySelectorAll('[data-learning-pane]:not([hidden])')].map(n => n.dataset.learningPane), [values[i]], 'mỗi màn chỉ hiện pane đã chọn riêng')
      }
    })
  })

  for (const module of VISUALIZER_MODULES) {
    test(`${module.name}: mã giả ẩn vẫn cập nhật theo bước và hiện lại đúng node`, async () => {
      await withFullApp(({ document, window }) => {
        module.start(document)
        const root = document.querySelector(module.section)
        const select = root.querySelector('[data-learning-select]')
        assert.ok(select !== null, 'cần dropdown')
        const code = root.querySelector('[data-learning-pane="pseudocode"] code')
        const before = code.innerHTML
        select.value = 'knowledge'
        select.dispatchEvent(new window.Event('change', { bubbles: true }))
        document.querySelector(module.next).click()
        assert.notEqual(code.innerHTML, before, 'mã giả vẫn phải cập nhật khi pane ẩn')
        const updated = code.innerHTML
        select.value = 'pseudocode'
        select.dispatchEvent(new window.Event('change', { bubbles: true }))
        assert.equal(code.innerHTML, updated)
        assert.ok(root.querySelector('[data-learning-pane="pseudocode"] code') === code, 'giữ node mã giả')
      })
    })
  }
}

// Panel accordion.
{
  // Hợp đồng R6b được chuyển sang dropdown v2-3d.1; giữ nội dung và nhãn truy cập.
  const SCREENS = [
    { name: 'Sắp xếp', section: '#sorting-section', live: '#simulation-message', pseudocode: '#learning-pseudocode', complexity: '.complexity-panel', knowledge: '#sorting-learning' },
    { name: 'Tìm kiếm', section: '#search-section', live: '#search-message', pseudocode: '#search-learning-pseudocode', complexity: '#search-complexity-panel', knowledge: '#search-learning' },
    { name: 'BST', section: '#bst-section', live: '#bst-message', pseudocode: '#bst-pseudocode', complexity: '#bst-complexity-panel', knowledge: '#bst-learning' },
    { name: 'Bảng băm', section: '#hash-table-section', live: '#hash-table-message', pseudocode: '#hash-table-pseudocode', complexity: '#hash-table-complexity-panel', knowledge: '#hash-table-learning' },
    { name: 'Đồ thị', section: '#graph-section', live: '#graph-message', pseudocode: '#graph-pseudocode', complexity: '#graph-complexity-panel', knowledge: '#graph-learning' },
  ]

  for (const screen of SCREENS) {
    test(`${screen.name}: ba pane đúng thứ tự, chỉ Mã giả hiện mặc định`, async () => {
      await withFullApp(({ document }) => {
        const section = document.querySelector(screen.section)
        const panes = [...section.querySelectorAll('[data-learning-pane]')]
        assert.deepEqual(panes.map(n => n.dataset.learningPane), ['pseudocode', 'complexity', 'knowledge'])
        assert.deepEqual(panes.map(n => n.hidden), [false, true, true])
        assert.equal(section.querySelectorAll('.visualizer-panel select').length, 1)
      })
    })

    test(`${screen.name}: mã giả, độ phức tạp và kiến thức nằm đúng pane`, async () => {
      await withFullApp(({ document }) => {
        const section = document.querySelector(screen.section)
        const [pseudocode, complexity, knowledge] = [...section.querySelectorAll('[data-learning-pane]')]

        assert.ok(pseudocode.querySelector(screen.pseudocode) !== null, 'mã giả phải ở pane Mã giả')
        assert.ok(complexity.querySelector(screen.complexity) !== null, 'bảng phân tích phải ở pane Độ phức tạp')
        assert.ok(knowledge.querySelector(screen.knowledge) !== null || knowledge.matches(screen.knowledge), 'góc kiến thức phải ở pane Kiến thức')

        assert.ok(knowledge.querySelector(screen.pseudocode) === null, 'Kiến thức không còn chứa mã giả (đã có pane riêng)')
        assert.ok(complexity.querySelector(screen.pseudocode) === null)
      })
    })

    test(`${screen.name}: <pre> mã giả có aria-labelledby trỏ tới tiêu đề nằm cùng pane Mã giả; mô tả Kiến thức không còn nhắc "mã giả"`, async () => {
      await withFullApp(({ document }) => {
        const section = document.querySelector(screen.section)
        const [pseudocode, , knowledge] = [...section.querySelectorAll('[data-learning-pane]')]
        const pre = pseudocode.querySelector('pre')
        const titleId = pre.getAttribute('aria-labelledby')

        assert.ok(titleId, '<pre> phải có aria-labelledby')
        assert.ok(pseudocode.querySelector(`#${titleId}`) !== null, `tiêu đề #${titleId} phải nằm trong pane Mã giả`)
        assert.ok(!/mã giả/i.test(knowledge.querySelector('.learning-heading')?.textContent ?? ''), 'mô tả Kiến thức không được nhắc mã giả (đã có pane riêng)')
      })
    })

    test(`${screen.name}: vùng aria-live giải thích bước nằm ngoài mọi pane`, async () => {
      await withFullApp(({ document }) => {
        const live = document.querySelector(screen.live)

        assert.ok(live !== null, `thiếu ${screen.live}`)
        assert.equal(live.getAttribute('aria-live'), 'polite')
        assert.ok(live.closest('[data-learning-pane]') === null, 'vùng live phải nằm ngoài pane có thể ẩn')
      })
    })
  }

  test('Array, Stack, Queue, Linked List (không có controller) không có pane', async () => {
    await withFullApp(({ document }) => {
      for (const id of ['array', 'stack', 'queue', 'linked-list']) {
        assert.equal(document.querySelectorAll(`#${id}-section [data-learning-pane]`).length, 0, id)
      }
    })
  })
}

// Panel accordion css.
{
  const css = readStyle()
  const value = (selector, property) => declarationValues(css, selector, property).at(-1)

  test('dropdown cao tối thiểu 44 px và là con trỏ bấm được', () => {
    assert.equal(value('.learning-panel-picker select', 'min-height'), '44px')
    assert.equal(value('.learning-panel-picker select', 'cursor'), 'pointer')
  })

  test('dropdown co trong panel và giữ giao diện select native', () => {
    assert.equal(value('.learning-panel-picker select', 'width'), '100%')
    assert.equal(value('.learning-panel-picker select', 'min-width'), '0')
    assert.equal(value('.learning-panel-picker select', 'appearance'), undefined)
    assert.ok(!css.includes('.panel-accordion'), 'không giữ CSS accordion thừa')
  })

  test('dropdown dùng vòng focus chung 2px --av-focus, không tắt outline', () => {
    assert.equal(value(':focus-visible', 'outline'), '2px solid var(--av-focus)')
    assert.equal(value(':focus-visible', 'outline-offset'), '2px')
    assert.equal(value('.learning-panel-picker select', 'outline'), undefined)
  })

  test('dropdown dùng token viền control, nền panel, chữ và bo góc', () => {
    assert.equal(value('.learning-panel-picker select', 'border'), '1px solid var(--border-control)')
    assert.equal(value('.learning-panel-picker select', 'background'), 'var(--panel)')
    assert.equal(value('.learning-panel-picker select', 'color'), 'var(--text)')
    assert.equal(value('.learning-panel-picker select', 'border-radius'), 'var(--av-radius-control)')
  })

  test('khối dropdown không có hex cứng', () => {
    const start = css.indexOf('/* Learning Panel Dropdown:')
    const end = css.indexOf('/* Thanh bước dùng chung (R6a)')

    assert.ok(start >= 0 && end > start)
    assert.ok(!/#[0-9a-f]{3,8}\b/i.test(css.slice(start, end)))
  })
}

// Pseudocode view.
{
  const { renderPseudocode, highlightPseudocodeLine } = pseudocodeView

  const lines = ['for i = 0 to n - 1', '    if A[i] == target', '        return i', 'return -1']

  function createCodeElement() {
    const window = new Window()
    const code = window.document.createElement('code')

    window.document.body.appendChild(code)

    return { window, code }
  }

  function getActiveLines(code) {
    return [...code.querySelectorAll('.pseudocode-line.is-active')].map((line) => Number(line.dataset.line))
  }

  test('renderPseudocode tạo mỗi dòng một phần tử, giữ nguyên thụt lề, đánh số từ 1', () => {
    const { window, code } = createCodeElement()

    try {
      renderPseudocode(code, lines)

      const lineElements = [...code.querySelectorAll('.pseudocode-line')]

      assert.deepEqual(lineElements.map((line) => line.textContent), lines)
      assert.deepEqual(lineElements.map((line) => line.dataset.line), ['1', '2', '3', '4'])
    } finally {
      window.happyDOM.close()
    }
  })

  test('renderPseudocode gán nội dung bằng textContent, không diễn giải HTML', () => {
    const { window, code } = createCodeElement()

    try {
      renderPseudocode(code, ['if A[j] < <b>x</b>'])

      const boldElement = code.querySelector('b')
      assert.ok(boldElement === null, 'Mã giả chứa thẻ HTML phải hiển thị nguyên văn, không tạo phần tử <b>')
      assert.equal(code.querySelector('.pseudocode-line').textContent, 'if A[j] < <b>x</b>')
    } finally {
      window.happyDOM.close()
    }
  })

  test('highlightPseudocodeLine tô đúng một dòng và gắn aria-current="step"', () => {
    const { window, code } = createCodeElement()

    try {
      renderPseudocode(code, lines)
      highlightPseudocodeLine(code, 2)

      assert.deepEqual(getActiveLines(code), [2])
      assert.equal(code.querySelector('[data-line="2"]').getAttribute('aria-current'), 'step')
      assert.equal(code.querySelectorAll('[aria-current]').length, 1)

      highlightPseudocodeLine(code, 4)

      assert.deepEqual(getActiveLines(code), [4])
      assert.equal(code.querySelector('[data-line="2"]').hasAttribute('aria-current'), false)
    } finally {
      window.happyDOM.close()
    }
  })

  test('highlightPseudocodeLine với null bỏ tô mọi dòng', () => {
    const { window, code } = createCodeElement()

    try {
      renderPseudocode(code, lines)
      highlightPseudocodeLine(code, 3)
      highlightPseudocodeLine(code, null)

      assert.deepEqual(getActiveLines(code), [])
      assert.equal(code.querySelectorAll('[aria-current]').length, 0)
    } finally {
      window.happyDOM.close()
    }
  })

  test('renderPseudocode vẽ lại thì xóa dòng cũ và không còn dòng nào được tô', () => {
    const { window, code } = createCodeElement()

    try {
      renderPseudocode(code, lines)
      highlightPseudocodeLine(code, 1)
      renderPseudocode(code, ['a', 'b'])

      assert.equal(code.querySelectorAll('.pseudocode-line').length, 2)
      assert.deepEqual(getActiveLines(code), [])
    } finally {
      window.happyDOM.close()
    }
  })
}
