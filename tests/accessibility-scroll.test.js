import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { withFullApp } from './helpers/app-dom.js'
import { createFakeMatchMedia } from './helpers/fake-media.js'
import { findScrollingSelectors } from './helpers/css-scroll-selectors.js'

// A11y scroll regions.
{
  const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')
  const withDrawerLayout = run => withFullApp(run, { matchMedia: createFakeMatchMedia(640).matchMedia })

  // Vùng cuộn nhận focus bàn phím (Chrome tự cho focus khi nội dung tràn), nên mỗi vùng phải có vai trò và tên để trình đọc
  // màn hình nói được "đang ở đâu". Test tìm vùng cuộn từ chính style.css (mọi luật overflow auto/scroll) để một vùng cuộn
  // mới thêm mà quên gắn nhãn sẽ làm test đỏ; phần khẳng định nằm ở DOM.
  function collectScrollRegions(document) {
    const regions = new Set()

    for (const { selector, rule } of findScrollingSelectors(css)) {
      let matches

      try {
        matches = document.querySelectorAll(selector)
      } catch (error) {
        throw new Error(`Selector cuộn "${selector}" không chạy được trong happy-dom (luật: ${rule}): ${error.message}`)
      }

      if (matches.length === 0) {
        throw new Error(
          `Selector cuộn "${selector}" không khớp phần tử nào trong template (luật: ${rule}). ` +
          'Luật CSS đã chết thì xóa; phần tử do JS tạo thì phải gắn nhãn ở nơi tạo và test này cần mở rộng.',
        )
      }

      matches.forEach((element) => regions.add(element))
    }

    return [...regions]
  }

  function accessibleName(document, element) {
    const labelledby = element.getAttribute('aria-labelledby')

    if (labelledby) {
      return labelledby
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent.replace(/\s+/g, ' ').trim() ?? '')
        .join(' ')
        .trim()
    }

    return (element.getAttribute('aria-label') ?? '').trim()
  }

  const describe = (element) => `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}${element.className ? `.${String(element.className).trim().replace(/\s+/g, '.')}` : ''}`

  // Bảng đặc tả: vùng cuộn → nhãn tĩnh (label) hoặc phần tử tiêu đề đặt tên (labelledby). Dùng chính khung bọc của phần tử con.
  const SPEC = [
    { find: (d) => d.getElementById('sidebar'), label: 'Thanh điều hướng', tabStop: false },
    { find: (d) => d.querySelector('.sidebar-nav'), label: 'Điều hướng chính', tabStop: false },
    ...['structures', 'algorithms', 'tools'].map(group => ({ find: d => d.getElementById(`nav-${group}-panel`), labelledby: `nav-${group}`, tabStop: false })),
    { find: (d) => d.querySelector('#learning-pseudocode').closest('pre'), labelledby: 'learning-pseudocode-title', tabStop: true },
    { find: (d) => d.querySelector('#search-learning-pseudocode').closest('pre'), labelledby: 'search-learning-pseudocode-title', tabStop: true },
    { find: (d) => d.querySelector('#bst-pseudocode').closest('pre'), labelledby: 'bst-pseudocode-title', tabStop: true },
    { find: (d) => d.querySelector('#hash-table-pseudocode').closest('pre'), labelledby: 'hash-table-pseudocode-title', tabStop: true },
    { find: (d) => d.querySelector('#graph-pseudocode').closest('pre'), labelledby: 'graph-pseudocode-title', tabStop: true },
    { find: (d) => d.querySelector('#comparison-array'), label: 'Mảng đã sắp xếp dùng để so sánh hai thuật toán', tabStop: true },
    { find: (d) => d.querySelector('#array-visualizer'), label: 'Các phần tử trong mảng', tabStop: true },
    { find: (d) => d.querySelector('#stack-visualizer'), label: 'Các phần tử trong Stack', tabStop: true },
    { find: (d) => d.querySelector('#queue-visualizer'), label: 'Các phần tử trong Queue', tabStop: true },
    { find: (d) => d.querySelector('#linked-list-visualizer'), label: 'Các nút trong danh sách liên kết đơn', tabStop: true },
    { find: (d) => d.querySelector('#bst-tree-frame'), label: 'Hình vẽ cây BST', tabStop: true },
    { find: (d) => d.querySelector('#hash-table-frame'), label: 'Hình vẽ bảng băm', tabStop: true },
    { find: (d) => d.querySelector('#graph-frame'), label: 'Hình vẽ đồ thị', tabStop: true },
    { find: (d) => d.querySelector('#graph-bfs-queue-frame'), label: 'Hàng đợi Q của BFS', tabStop: true },
    { find: (d) => d.querySelector('#graph-dfs-stack-frame'), label: 'Ngăn xếp gọi của DFS', tabStop: false },
    { find: (d) => d.querySelector('#graph-bfs-table').closest('.graph-panel-frame'), label: 'Bảng khoảng cách và đỉnh cha', tabStop: true },
    { find: (d) => d.querySelector('#graph-dfs-table').closest('.graph-panel-frame'), label: 'Bảng mốc vào, mốc ra và đỉnh cha', tabStop: true },
    { find: (d) => d.querySelector('#graph-adjacency-list').closest('.graph-panel-frame'), label: 'Danh sách kề', tabStop: true },
    { find: (d) => d.querySelector('#graph-adjacency-matrix').closest('.graph-panel-frame'), label: 'Ma trận kề', tabStop: true },
    { find: (d) => d.querySelector('#graph-complexity-table').closest('.graph-panel-frame'), label: 'Bảng chi phí thời gian và bộ nhớ theo cách biểu diễn', tabStop: true },
    { find: (d) => d.querySelector('#global-search'), labelledby: 'global-search-title', tabStop: false },
  ]

  test('mọi luật CSS cuộn parse được, chạy được và khớp phần tử trong template (lỗi thì báo rõ, không bỏ qua)', async () => {
    await withDrawerLayout(({ document }) => {
      assert.doesNotThrow(() => collectScrollRegions(document))
    })
  })

  test('mọi vùng cuộn khớp bảng đặc tả, gồm drawer và ba flyout', async () => {
    await withDrawerLayout(({ document }) => {
      const found = collectScrollRegions(document)
      const specified = SPEC.map((entry) => entry.find(document))

      assert.equal(found.length, SPEC.length, `vùng cuộn tìm thấy từ CSS: ${found.map(describe).join(', ')}`)
      assert.deepEqual(
        found.filter((element) => !specified.includes(element)).map(describe),
        [],
        'vùng cuộn có trong CSS nhưng chưa có trong bảng đặc tả của test',
      )
      assert.deepEqual(
        specified.filter((element) => !found.includes(element)).map(describe),
        [],
        'phần tử trong bảng đặc tả nhưng không có luật cuộn nào trong CSS',
      )
    })
  })

  test('mọi vùng cuộn có vai trò đúng đặc tả và tên truy cập khác rỗng sau khởi tạo', async () => {
    await withDrawerLayout(({ document }) => {
      const problems = []

      for (const element of collectScrollRegions(document)) {
        const role = element.getAttribute('role')
        if (element.id === 'global-search') {
          if (element.tagName !== 'DIALOG' || (role !== null && role !== 'dialog')) {
            problems.push(`${describe(element)}: role="${role}", cần DIALOG với role dialog ngầm định hoặc explicit`)
          }
        } else if (element.matches('#sidebar, .sidebar-nav, .nav-flyout')) {
          if (!element.matches('aside#sidebar, nav.sidebar-nav, section.nav-flyout[aria-labelledby]')) problems.push(`${describe(element)}: vùng điều hướng cần landmark có tên`)
        } else if (role !== 'group') {
          problems.push(`${describe(element)}: role="${role}", cần "group"`)
        }

        if (accessibleName(document, element) === '') {
          problems.push(`${describe(element)}: không có tên truy cập (aria-label hoặc aria-labelledby trỏ tới phần tử có chữ)`)
        }
      }

      assert.deepEqual(problems, [])
    })
  })

  test('nhãn của từng vùng cuộn đúng theo đặc tả (aria-label tĩnh hoặc aria-labelledby trỏ đúng tiêu đề)', async () => {
    await withFullApp(({ document }) => {
      for (const entry of SPEC) {
        const element = entry.find(document)

        if (entry.label !== undefined) {
          assert.equal(element.getAttribute('aria-label'), entry.label, describe(element))
          assert.equal(element.getAttribute('aria-labelledby'), null, `${describe(element)}: không dùng cả hai kiểu nhãn`)
        } else {
          assert.equal(element.getAttribute('aria-labelledby'), entry.labelledby, describe(element))
          assert.ok(document.getElementById(entry.labelledby) !== null, `thiếu phần tử #${entry.labelledby} để đặt tên cho ${describe(element)}`)
        }
      }
    })
  })

  test('chỉ vùng cuộn độc lập có thể tràn nhận tabindex=0; bỏ vùng có control con và khung DFS luôn vừa giới hạn', async () => {
    await withFullApp(({ document }) => {
      for (const entry of SPEC) {
        const element = entry.find(document)
        assert.equal(element.getAttribute('tabindex'), entry.tabStop ? '0' : null, describe(element))
      }

      const sidebar = document.querySelector('.sidebar-scroll')
      assert.ok(sidebar.querySelector('button, a[href], input, select, textarea'))
      assert.equal(document.querySelector('#graph-dfs-stack-frame').getAttribute('tabindex'), null)
    })
  })

  test('findScrollingSelectors kiểm tra cả luật khởi đầu chuyển động', () => {
    assert.deepEqual(findScrollingSelectors('@starting-style { .a { overflow: auto; } }').map(item => item.selector), ['.a'])
  })
}

// Css scroll selectors.
{
  const selectors = (css) => findScrollingSelectors(css).map((item) => item.selector)

  test('findScrollingSelectors: nhận overflow, overflow-x, overflow-y có auto hoặc scroll, bỏ hidden và visible', () => {
    const css = `
    .a { overflow: auto; }
    .b { overflow-x: scroll; color: red; }
    .c { margin: 0; overflow-y: auto !important; }
    .d { overflow: hidden; }
    .e { overflow-x: visible; overflow-y: hidden; }
    .f { overflow: hidden auto; }
  `

    assert.deepEqual(selectors(css), ['.a', '.b', '.c', '.f'])
  })

  test('findScrollingSelectors: tách selector theo dấu phẩy và bỏ qua chú thích', () => {
    const css = `
    /* .nope { overflow: auto; } */
    .x, .y pre { overflow-x: auto; }
  `

    assert.deepEqual(selectors(css), ['.x', '.y pre'])
  })

  test('findScrollingSelectors: đi vào @media nhưng bỏ qua @keyframes', () => {
    const css = `
    @media (max-width: 700px) { .m { overflow-x: auto; } }
    @keyframes spin { from { overflow: auto; } to { overflow: auto; } }
    .after { overflow: scroll; }
  `

    assert.deepEqual(selectors(css), ['.m', '.after'])
  })

  test('findScrollingSelectors: ngoặc không cân bằng ném lỗi rõ ràng, không bỏ qua im lặng', () => {
    assert.throws(() => findScrollingSelectors('.a { overflow: auto;'), /không cân bằng/)
    assert.throws(() => findScrollingSelectors('.a { overflow: auto; } }'), /không cân bằng/)
    assert.throws(() => findScrollingSelectors('@media (x) { .a { overflow: auto; }'), /không cân bằng/)
  })

  test('findScrollingSelectors: at-rule chưa hỗ trợ ném lỗi nêu tên', () => {
    assert.throws(() => findScrollingSelectors('@scope (.a) { .b { overflow: auto; } }'), /@scope/)
  })
}
