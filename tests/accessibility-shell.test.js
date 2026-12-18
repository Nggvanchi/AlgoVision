import test from 'node:test'
import assert from 'node:assert/strict'
import { SCREENS, isShown, withFullApp } from './helpers/app-dom.js'
import { Window } from 'happy-dom'
import { bootApp } from '../src/bootstrap.js'
import { readFile } from 'node:fs/promises'
import { initNavigation } from '../src/navigation.js'

// A11y headings.
{
  // Thứ bậc heading (người dùng trình đọc màn hình duyệt theo heading): h1 là tên ứng dụng, mỗi màn hình có đúng một h2
  // (tiêu đề trang), và cấp không nhảy quá một bậc khi đi xuống. Chỉ tính heading đang hiển thị (không nằm trong [hidden]).
  function visibleHeadings(document) {
    return [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')]
      .filter(isShown)
      .map((heading) => ({ level: Number(heading.tagName[1]), text: heading.textContent.replace(/\s+/g, ' ').trim() }))
  }

  const outline = (headings) => headings.map((heading) => `h${heading.level} ${heading.text.slice(0, 30)}`).join(' | ')

  function levelJumps(headings) {
    const jumps = []

    headings.forEach((heading, index) => {
      const previous = index === 0 ? 0 : headings[index - 1].level

      if (heading.level - previous > 1) {
        jumps.push(`h${previous || '(đầu)'} → h${heading.level} "${heading.text}"`)
      }
    })

    return jumps
  }

  // Trả danh sách lỗi của một màn hình (rỗng nếu đúng) để một lần chạy thấy hết mọi màn hình sai, không dừng ở màn hình đầu.
  function screenProblems(document, name) {
    const headings = visibleHeadings(document)
    const problems = []

    if (headings.length === 0) {
      return [`${name}: không có heading nào`]
    }

    if (headings[0].level !== 1) {
      problems.push(`${name}: heading đầu tiên phải là h1`)
    }

    const h1Count = headings.filter((heading) => heading.level === 1).length
    const h2Count = headings.filter((heading) => heading.level === 2).length

    if (h1Count !== 1) problems.push(`${name}: cần đúng một h1, đang có ${h1Count}`)
    if (h2Count !== 1) problems.push(`${name}: cần đúng một h2 (tiêu đề trang), đang có ${h2Count}`)

    for (const jump of levelJumps(headings)) {
      problems.push(`${name}: nhảy cấp ${jump}`)
    }

    if (problems.length > 0) {
      problems.push(`    thứ bậc ${name}: ${outline(headings)}`)
    }

    return problems
  }

  test('mọi màn hình có h1 đầu tiên, đúng một h2 và không nhảy cấp heading', async () => {
    await withFullApp(({ document }) => {
      const problems = []

      for (const screen of SCREENS) {
        screen.open(document)
        problems.push(...screenProblems(document, screen.name))
      }

      assert.deepEqual(problems, [])
    })
  })

  test('thứ bậc heading vẫn đúng khi chuyển màn hình qua lại (không còn heading của màn hình trước)', async () => {
    await withFullApp(({ document }) => {
      const order = [...SCREENS, ...[...SCREENS].reverse(), ...SCREENS.filter((_, index) => index % 2 === 0)]

      const problems = []

      for (const screen of order) {
        screen.open(document)
        problems.push(...screenProblems(document, `${screen.name} (sau khi chuyển qua lại)`))
      }

      assert.deepEqual(problems, [])
    })
  })

  test('hàm levelJumps bắt đúng các kiểu nhảy cấp (test âm cho chính bộ kiểm tra)', () => {
    const make = (...levels) => levels.map((level) => ({ level, text: `t${level}` }))

    assert.deepEqual(levelJumps(make(1, 2, 3, 4, 4, 3, 4)), [])
    assert.equal(levelJumps(make(1, 2, 4)).length, 1)
    assert.equal(levelJumps(make(2, 3)).length, 1, 'bắt đầu từ h2 là nhảy từ cấp 0')
    assert.equal(levelJumps(make(1, 2, 2, 4, 4, 6)).length, 2)
  })
}

// A11y skip link.
{
  // Skip link (R14): mỗi lần Tab đều đi qua 4 nút điều hướng của thanh bên trước khi tới nội dung. Liên kết "bỏ qua" là
  // phần tử focus đầu tiên và nhảy tới <main id="main-content" tabindex="-1">. Chỉ dùng neo thuần, không JS.
  const FOCUSABLE = 'a[href], button, select, input, textarea, [tabindex]:not([tabindex="-1"])'

  test('skip link là phần tử focus được đầu tiên, đứng trước thanh điều hướng và trỏ tới #main-content', async () => {
    await withFullApp(({ document }) => {
      const links = document.querySelectorAll('.skip-link')

      assert.equal(links.length, 1, 'đúng một skip link')

      const link = links[0]

      assert.equal(link.tagName, 'A')
      assert.equal(link.getAttribute('href'), '#main-content')
      assert.ok(link.textContent.trim().length > 0, 'skip link có chữ')
      assert.ok(document.querySelector(FOCUSABLE) === link, 'phần tử focus được đầu tiên trong DOM phải là skip link')

      const order = [...document.querySelectorAll('*')]

      assert.ok(order.indexOf(link) < order.indexOf(document.querySelector('.sidebar')), 'skip link đứng trước .sidebar')
      assert.ok(order.indexOf(link) < order.indexOf(document.querySelector('.nav-item')), 'skip link đứng trước mục điều hướng đầu tiên')
    })
  })

  test('đích #main-content là <main> duy nhất và nhận focus bằng mã (tabindex="-1")', async () => {
    await withFullApp(({ document }) => {
      const targets = document.querySelectorAll('#main-content')

      assert.equal(targets.length, 1, 'đúng một #main-content')

      const target = targets[0]

      assert.equal(target.tagName, 'MAIN')
      assert.equal(target.getAttribute('tabindex'), '-1')
      assert.equal(document.querySelectorAll('main').length, 1, 'chỉ một landmark main')

      target.focus()
      assert.ok(document.activeElement === target, 'focus() đưa focus vào #main-content')
    })
  })

  test('đích luôn tồn tại và hiển thị trên mọi màn hình, kể cả sau khi chuyển trang liên tục', async () => {
    await withFullApp(({ document }) => {
      const target = document.querySelector('#main-content')

      assert.ok(target !== null, 'thiếu #main-content')

      // Mở từng màn hình, rồi đảo thứ tự để bắt lỗi trạng thái hidden còn sót lại từ màn hình trước.
      for (const screen of [...SCREENS, ...[...SCREENS].reverse()]) {
        screen.open(document)

        assert.ok(document.querySelector('#main-content') === target, `${screen.name}: #main-content vẫn là phần tử cũ`)
        assert.ok(isShown(target), `${screen.name}: #main-content (hoặc tổ tiên) bị hidden`)
        assert.equal(target.hidden, false, `${screen.name}: #main-content.hidden`)
      }
    })
  })

  test('màn hình lỗi tải template không có skip link (không có điều hướng để bỏ qua)', async () => {
    const window = new Window()
    const { document } = window
    const previousDocument = globalThis.document

    globalThis.document = document

    try {
      document.body.innerHTML = '<div id="app"></div>'

      const root = document.querySelector('#app')

      await bootApp(root, {
        fetchImpl: () => Promise.reject(new Error('mất mạng')),
        start: () => assert.fail('không được gọi start khi tải lỗi'),
      })

      assert.ok(root.querySelector('.load-error') !== null, 'màn hình lỗi đã hiện')
      assert.ok(root.querySelector('.skip-link') === null, 'màn hình lỗi không có skip link')
    } finally {
      window.happyDOM.close()

      if (previousDocument === undefined) {
        delete globalThis.document
      } else {
        globalThis.document = previousDocument
      }
    }
  })
}

// Page heading.
{
  const template = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')

  // Tiêu đề trang (.page-heading) là một khối tĩnh dùng chung cho Sắp xếp, Tìm kiếm và Cấu trúc dữ liệu, nên chữ phải đúng
  // với cả ba: không được nói riêng về "thuật toán" khi đang ở trang cấu trúc dữ liệu.
  const OLD_HEADING = /Hiểu thuật toán qua từng bước/
  const OLD_EYEBROW = /HỌC THUẬT TOÁN TRỰC QUAN/

  function openPage(document, window, navSelector, cardSelector) {
    document.querySelector(navSelector).dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
    if (cardSelector) document.querySelector(cardSelector).dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
  }

  test('tiêu đề trang không còn "Hiểu thuật toán qua từng bước" ở Sắp xếp, Tìm kiếm và Cấu trúc dữ liệu', () => {
    const window = new Window()
    const { document } = window

    try {
      document.body.innerHTML = template
      initNavigation(document)
      const heading = document.querySelector('.page-heading')
      const pages = [
        ['Sắp xếp', '.nav-item[data-page=sorting]', null],
        ['Sắp xếp (chi tiết)', '.nav-item[data-page=sorting]', '.algorithm-card[data-algorithm=bubble]'],
        ['Tìm kiếm', '.nav-item[data-page=searching]', null],
        ['Cấu trúc dữ liệu', '.nav-item[data-page=structures]', null],
        ['Stack (chi tiết)', '.nav-item[data-page=structures]', '[data-structure-target=stack]'],
        ['Searching (chi tiết)', '.nav-item[data-page=searching]', '[data-search-algorithm=binary]'],
        ...['array', 'queue', 'linked-list', 'bst', 'hash-table', 'graph'].map(id => [id, '.nav-item[data-page=structures]', '[data-structure-target=' + id + ']']),
      ]

      for (const [label, nav, card] of pages) {
        openPage(document, window, nav, card)
        assert.equal(heading.hidden, card !== null, `${label}: chỉ thư viện riêng hiện khối giới thiệu`)
        assert.equal(heading.querySelector('h2').textContent.trim(), 'Hiểu từng bước, nắm chắc bản chất.')
        const text = heading.textContent.replace(/\s+/g, ' ').trim()
        assert.ok(text.includes('THƯ VIỆN ALGOVISION LAB'))
        assert.ok(text.includes('Quan sát cách dữ liệu thay đổi qua từng thao tác và khám phá logic phía sau các thuật toán và cấu trúc dữ liệu.'))
        assert.ok(!OLD_HEADING.test(text), `${label}: còn tiêu đề cũ: "${text}"`)
        assert.ok(!OLD_EYEBROW.test(text), `${label}: còn eyebrow cũ: "${text}"`)
        assert.ok(/cấu trúc dữ liệu/i.test(text), `${label}: tiêu đề phải bao cả cấu trúc dữ liệu: "${text}"`)
      }
    } finally {
      window.happyDOM.close()
    }
  })

  test('khối giới thiệu ẩn ở Dashboard và thư viện Giải thuật, hiện khi về Tất cả cấu trúc', () => {
    const window = new Window()
    const { document } = window
    try {
      document.body.innerHTML = template
      initNavigation(document)
      const heading = document.querySelector('.page-heading')
      const original = heading.innerHTML
      assert.equal(heading.hidden, true)
      document.querySelector('[data-dashboard-target="algorithms"]').click()
      assert.equal(heading.hidden, true, 'thư viện Giải thuật tổng hợp phải ẩn giới thiệu')
      const algorithmHeading = document.querySelector('#algorithm-library-heading')
      assert.ok(algorithmHeading !== null && !algorithmHeading.hidden && !algorithmHeading.hasAttribute('aria-hidden'), 'Giải thuật giữ h2 riêng trong cây trợ năng')
      assert.equal(algorithmHeading.textContent.trim(), 'Giải thuật')
      document.querySelector('[data-library-tab="structures"]').click()
      assert.equal(heading.hidden, false)
      assert.equal(algorithmHeading.hidden, true, 'không thêm h2 Giải thuật vào thư viện cấu trúc')
      document.querySelector('.nav-item[data-page="dashboard"]').click()
      assert.equal(heading.hidden, true)
      assert.equal(heading.innerHTML, original, 'không sửa/xóa nội dung giới thiệu')
    } finally { window.happyDOM.close() }
  })

  test('h2 Giải thuật đứng ngay trước panel ba section và chỉ hiện đúng thư viện gốc qua Quay lại', () => {
    const window = new Window()
    const { document } = window
    try {
      document.body.innerHTML = template
      initNavigation(document)
      const heading = document.querySelector('#algorithm-library-heading')
      const panel = document.querySelector('#algorithm-panel')
      assert.ok(heading !== null && panel !== null)
      assert.ok(panel.previousElementSibling === heading, 'h2 Giải thuật phải đứng ngay trước algorithm-panel')
      assert.ok(heading.parentElement === panel.parentElement, 'h2 không nằm trong panel')
      assert.deepEqual([...panel.children].map(n => n.id), ['sorting-algorithm-library', 'search-algorithm-library', 'graph-algorithm-library', 'weighted-graph-algorithm-library'])
      const events = []
      document.addEventListener('algovision:viewchange', event => {
        events.push({ page: event.detail.page, hidden: heading.hidden })
      })
      for (const page of ['sorting', 'searching', 'structures', 'dashboard']) {
        document.querySelector('.nav-item[data-page="' + page + '"]').click()
        assert.equal(heading.hidden, true, page + ': không hiện heading Giải thuật')
      }
      for (const [card, back] of [
        ['[data-algorithm="bubble"]', '[data-back-to-sorting-algorithms]'],
        ['[data-search-algorithm="binary"]', '[data-back-to-search-algorithms]'],
        ['#graph-algorithm-library [data-dashboard-open="structure:graph:bfs"]', '#graph-section [data-back-to-structures]'],
      ]) {
        document.querySelector('.nav-item[data-page="dashboard"]').click()
        document.querySelector('[data-dashboard-target="algorithms"]').click()
        assert.equal(heading.hidden, false)
        assert.ok(!heading.hasAttribute('aria-hidden'))
        document.querySelector(card).click()
        assert.equal(heading.hidden, true, 'chi tiết phải ẩn heading thư viện')
        document.querySelector(back).click()
        assert.equal(heading.hidden, false, 'Quay lại thư viện Giải thuật khôi phục h2')
      }
      assert.ok(events.every(event => event.hidden === (event.page !== 'algorithms')), 'hidden đã đồng bộ trước mọi viewchange')
    } finally { window.happyDOM.close() }
  })
}
