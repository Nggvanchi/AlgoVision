// Dựng toàn bộ ứng dụng trong happy-dom giống src/main.js: nạp template thật rồi gọi mọi init*.
// Dùng cho test cần nhìn cả trang (landmark, heading, vùng cuộn). Test của từng module vẫn dùng helper riêng.
import { Window } from 'happy-dom'
import { readFile } from 'node:fs/promises'
import { createFakeScheduler } from './fake-scheduler.js'
import { createFakeMatchMedia, DESKTOP_WIDTH } from './fake-media.js'
import { initLearningPanels } from '../../src/learning-panel.js'

export const template = await readFile(new URL('../../public/templates/app.html', import.meta.url), 'utf8')

// options.title: document.title ban đầu (index.html thật có <title>; Window mới của happy-dom thì rỗng).
// options.matchMedia: matchMedia giả cho initSidebar (xem tests/helpers/fake-media.js).
export async function withFullApp(run, options = {}) {
  const globals = ['document', 'window'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  const errors = []
  let window
  let document
  let scheduler

  try {
    window = new Window()
    document = window.document
    scheduler = createFakeScheduler()

    document.body.innerHTML = template
    if (options.title !== undefined) document.title = options.title

    globalThis.document = document
    globalThis.window = window

    initLearningPanels(document)
    const [navigation, sidebarModule, sorting, searching, array, stack, queue, linkedList, bst, hashTable, graph] = await Promise.all([
      import('../../src/navigation.js'),
      import('../../src/sidebar.js'),
      import('../../src/sorting.js'),
      import('../../src/searching.js'),
      import('../../src/array.js'),
      import('../../src/stack.js'),
      import('../../src/queue.js'),
      import('../../src/linked-list.js'),
      import('../../src/bst.js'),
      import('../../src/hash-table.js'),
      import('../../src/graph.js'),
    ])

    navigation.initNavigation(document)
    // Mặc định giả màn hình desktop 1280px: cửa sổ happy-dom rộng 1024 nằm trong dải rail 768-1279 nên nếu dùng matchMedia thật,
    // sidebar sẽ tự thu gọn và các test cũ (mặc định "mở rộng") đổi nghĩa. Test cần bề rộng khác truyền options.matchMedia.
    const matchMedia = options.matchMedia ?? createFakeMatchMedia(DESKTOP_WIDTH).matchMedia
    const sidebar = sidebarModule.initSidebar(document, { matchMedia })
    sorting.initSorting({ scheduler })
    searching.initSearching({ scheduler })
    array.initArray()
    stack.initStack(document)
    queue.initQueue(document)
    linkedList.initLinkedList(document)
    bst.initBst(document, { scheduler })
    hashTable.initHashTable(document, { scheduler })
    graph.initGraph(document, { scheduler })

    await run({ document, window, scheduler, sidebar })
  } catch (error) {
    errors.push(error)
  } finally {
    // Mỗi bước dọn độc lập: một lỗi không được ngăn close hoặc restore globals.
    for (const id of ['#reset-sort', '#search-pause', '#bst-pause', '#hash-table-pause', '#graph-pause']) {
      try {
        document?.querySelector(id)?.click()
      } catch (error) {
        errors.push(error)
      }
    }

    // Không xóa task cưỡng bức: task còn lại là lỗi của fixture.
    try {
      if (scheduler && scheduler.pendingCount !== 0) {
        throw new Error(`Scheduler còn ${scheduler.pendingCount} task sau cleanup`)
      }
    } catch (error) {
      errors.push(error)
    }

    try {
      if (window) await window.happyDOM.close()
    } catch (error) {
      errors.push(error)
    } finally {
      for (const [key, descriptor] of globals) {
        try {
          if (descriptor === undefined) delete globalThis[key]
          else Object.defineProperty(globalThis, key, descriptor)
        } catch (error) {
          errors.push(error)
        }
      }
    }
  }

  if (errors.length === 1) throw errors[0]
  if (errors.length > 1) throw new AggregateError(errors, 'Lỗi fixture và/hoặc cleanup')
}

function clickNav(document, page) {
  document.querySelector(`.nav-item[data-page="${page}"]`).click()
}

function openStructure(document, name) {
  clickNav(document, 'structures')
  document.querySelector(`[data-structure-target="${name}"]`).click()
}

function openGraphTraversal(document, operation) {
  openStructure(document, 'graph')

  const select = document.querySelector('#graph-operation')

  select.value = operation
  select.dispatchEvent(new document.defaultView.Event('change', { bubbles: true }))
  document.querySelector('#graph-apply').click()
}

// Mọi màn hình người dùng có thể thấy. Mỗi màn hình mở bằng thao tác thật của người dùng (click), không chỉnh hidden tay.
export const SCREENS = [
  { name: 'dashboard', open: (document) => clickNav(document, 'dashboard') },
  { name: 'sorting-library', open: (document) => clickNav(document, 'sorting') },
  {
    name: 'sorting-detail',
    open: (document) => {
      clickNav(document, 'sorting')
      document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
    },
  },
  { name: 'searching-library', open: (document) => clickNav(document, 'searching') },
  {
    name: 'searching-detail',
    open: (document) => {
      clickNav(document, 'searching')
      document.querySelector('[data-search-algorithm="linear"]').click()
    },
  },
  { name: 'structures-library', open: (document) => clickNav(document, 'structures') },
  ...['array', 'stack', 'queue', 'linked-list', 'bst', 'hash-table', 'graph'].map((name) => ({
    name,
    open: (document) => openStructure(document, name),
  })),
  { name: 'graph-bfs', open: (document) => openGraphTraversal(document, 'bfs') },
  { name: 'graph-dfs', open: (document) => openGraphTraversal(document, 'dfs') },
]

// Phần tử đang hiển thị: không nằm trong tổ tiên có thuộc tính hidden. happy-dom không nạp style.css nên đây là
// cách duy nhất ẩn trong template (navigation.js và các module chỉ bật tắt hidden).
export function isShown(element) {
  return element.closest('[hidden]') === null
}
