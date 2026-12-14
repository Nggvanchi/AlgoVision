import { extensionTopics, topics } from './lessons/catalog.js'
import { initGlobalSearch } from './library-filter.js'
import { syncIndicator, watchIndicators } from './motion.js'

const topicId = (kind, name) => `${kind}:${name}`

const pages = {
  dashboard: { title: 'Tổng quan' },
  sorting: { title: 'Thuật toán sắp xếp' },
  searching: { title: 'Thuật toán tìm kiếm' },
  structures: { title: 'Cấu trúc dữ liệu' },
  algorithms: { title: 'Giải thuật' },
}

const PRODUCT_NAME = 'AlgoVision Lab'

const pagePaths = {
  dashboard: '/', algorithms: '/algorithms', structures: '/structures',
  sorting: '/algorithms/sorting', searching: '/algorithms/searching',
}
// The catalog owns detail paths. BFS/DFS use structure routes.
const algorithmPaths = Object.fromEntries([...topics, ...extensionTopics]
  .filter(topic => topic.route.startsWith('/algorithms/'))
  .map(({ id, route }) => {
    const [name, suffix] = id === 'topological-sort' ? [id] : id.split(/-(sort|search)$/)
    return [topicId({ sort: 'sorting', search: 'searching' }[suffix] ?? 'weighted', name), route]
  }))

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'

// Icon từ sprite trong template (`<symbol id="icon-...">`). Nút của mục con chỉ ghép id từ data-structure-target, nên không có danh sách icon
// thứ hai trong JS; tests/sidebar-icons.test.js kiểm mỗi cấu trúc có symbol.
function createIcon(document, symbolId) {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg')
  const use = document.createElementNS(SVG_NAMESPACE, 'use')

  svg.setAttribute('focusable', 'false')
  use.setAttribute('href', `#${symbolId}`)
  svg.append(use)

  return svg
}

export function initNavigation(document) {
  const navItems = document.querySelectorAll('.nav-item')

  const dashboardSection = document.querySelector('#dashboard-section')
  const pageHeading = document.querySelector('.page-heading')
  const algorithmHeading = document.querySelector('#algorithm-library-heading')

  const sortingLibrary = document.querySelector('#sorting-algorithm-library')
  const sortingVisualizer = document.querySelector('#sorting-section')

  const searchLibrary = document.querySelector('#search-algorithm-library')
  const searchVisualizer = document.querySelector('#search-section')

  const structureLibrary = document.querySelector('#structure-library')
  const graphLibrary = document.querySelector('#graph-algorithm-library')
  const weightedLibrary = document.querySelector('#weighted-graph-algorithm-library')
  const weightedNavItems = [...document.querySelectorAll('[data-weighted-nav]')]
  const sortNavItems = [...document.querySelectorAll('[data-sort-nav]')]
  const searchNavItems = [...document.querySelectorAll('[data-search-nav]')]
  const extensionsInSidebar = new Map([
    ...weightedNavItems.map(item => [item, 'weighted:' + item.dataset.weightedNav]),
    ...sortNavItems.map(item => [item, 'sorting:' + item.dataset.sortNav]),
    ...searchNavItems.map(item => [item, 'searching:' + item.dataset.searchNav]),
  ])
  const libraryTabs = document.querySelector('.library-tabs')
  const libraryTabButtons = [...document.querySelectorAll('.library-tab')]
  watchIndicators([libraryTabs], 'aria-selected')
  // Hai panel bọc các section thư viện; panel ẩn khi mọi section con ẩn (không để lại vùng rỗng trong cây trợ năng).
  const libraryPanels = [document.querySelector('#structure-panel'), document.querySelector('#algorithm-panel')]
  const structureCards = [...document.querySelectorAll('[data-structure-target]')]
  // Mỗi thẻ data-structure-target="x" mở section #x-section; thêm cấu trúc mới không cần sửa file này.
  // Thẻ không có section tương ứng bị bỏ qua khi click (thư viện giữ nguyên).
  const structureSections = new Map(
    structureCards
      .map((card) => card.dataset.structureTarget)
      .map((target) => [target, document.querySelector(`#${target}-section`)])
      .filter(([, section]) => section !== null),
  )

  const lessonStructures = new Set(extensionTopics.filter(topic => topic.category === 'structures').map(topic => topic.id))
  const hasStructure = id => structureSections.has(id) || lessonStructures.has(id)
  const structureNavList = document.querySelector('#structure-nav-list')
  let structureNavItems = []

  let currentPage = 'dashboard'
  // Mở một màn chi tiết từ trang Giải thuật (thư viện gộp) thì nhớ để nút Quay lại về đúng trang đó; null khi mở từ nơi khác.
  // renderPage xóa giá trị này, nên đi đường khác (sidebar, Dashboard) không để lại nơi xuất phát cũ.
  let libraryOrigin = null
  // Cấu trúc đang mở ở màn chi tiết (null ở thư viện và mọi trang khác). Quyết định mục con nào active/aria-current.
  let currentStructure = null
  // Nhãn của thuật toán/cấu trúc đang mở ở màn chi tiết (null ở thư viện và trang khác); lấy từ chính DOM, không có danh sách thứ hai.
  let currentDetail = null
  let currentTopic = null
  let routesEnabled = false
  let applyingLocation = false
  const browser = document.defaultView
  const graphOperation = document.querySelector('#graph-operation')

  function pathForView() {
    if (Object.hasOwn(algorithmPaths, currentTopic)) return algorithmPaths[currentTopic]
    if (!currentStructure) return pagePaths[currentPage]
    const operation = graphOperation?.value
    const suffix = currentStructure === 'graph' && (operation === 'bfs' || operation === 'dfs') ? '/' + operation : ''
    return '/structures/' + currentStructure + suffix
  }

  function writeRoute() {
    if (!routesEnabled || applyingLocation) return
    const hash = '#' + pathForView()
    if (browser.location.hash !== hash) browser.history.pushState(null, '', hash)
  }

  function restoreRoute() {
    const { hash } = browser.location
    // Skip link là điều hướng nội trang, giữ workspace đang mở.
    if (hash === '#main-content' || hash === '#r2-main-content') return
    const path = hash ? hash.slice(1) : '/'
    if (path === pathForView()) return

    applyingLocation = true
    try {
      const page = Object.keys(pagePaths).find((key) => pagePaths[key] === path)
      const algorithm = Object.keys(algorithmPaths).find((key) => algorithmPaths[key] === path)
      const match = /^\/structures\/([a-z-]+)(?:\/(bfs|dfs))?$/.exec(path)
      if (page) showPage(page)
      else if (algorithm) openTopic(algorithm)
      else if (match && hasStructure(match[1]) && (!match[2] || match[1] === 'graph')) {
        openTopic('structure:' + match[1] + (match[2] ? ':' + match[2] : ''), true)
      } else {
        showPage('dashboard')
        browser.history.replaceState(null, '', '#/')
      }
    } finally {
      applyingLocation = false
    }
  }

  // Tổng quan giữ tiêu đề gốc của index.html; các màn khác là "<mục cuối> - AlgoVision".
  const baseTitle = document.title
  const breadcrumb = document.querySelector('.topbar .breadcrumb')

  const textOf = (element, fallback) => element?.textContent.replace(/\s+/g, ' ').trim() || fallback

  const sections = [dashboardSection, sortingLibrary, sortingVisualizer, searchLibrary,
    searchVisualizer, structureLibrary, graphLibrary, weightedLibrary, ...structureSections.values()].filter(Boolean)

  function hideAllSections() {
    for (const section of sections) section.hidden = true
  }

  // Mục cha (.nav-item) active theo trang; ở chi tiết một cấu trúc, mục con tương ứng cũng active. aria-current="page" chỉ
  // nằm trên ĐÚNG MỘT phần tử: mục con khi đang ở chi tiết cấu trúc, ngược lại là .nav-item của trang (mục cha không giữ
  // aria-current cùng lúc, nếu không trình đọc màn hình báo hai "trang hiện tại").
  function updateNavigation() {
    navItems.forEach((item) => {
      item.classList.toggle('active', item.dataset.page === currentPage)
    })
    structureNavItems.forEach((item) => {
      item.classList.toggle('active', item.dataset.structureNav === currentStructure)
    })

    const current = currentStructure === null
      ? [...navItems].find((item) => item.dataset.page === currentPage)
      : structureNavItems.find((item) => item.dataset.structureNav === currentStructure)

    ;[...navItems, ...structureNavItems].forEach((item) => {
      if (item === current) {
        item.setAttribute('aria-current', 'page')
      } else {
        item.removeAttribute('aria-current')
      }
    })
  }

  // Breadcrumb (chỉ chữ, mục cuối đậm) và document.title theo màn hình hiện tại. Không phát sự kiện nào.
  // Thanh tab chỉ hiện ở thư viện Cấu trúc và trang Giải thuật; tab đang chọn là tab trùng tên trang (aria-selected + roving tabindex).
  function syncLibraryTabs() {
    libraryTabs.hidden = !((currentPage === 'algorithms' && !currentDetail) || (currentPage === 'structures' && !structureLibrary.hidden))
    libraryTabButtons.forEach(tab => {
      const selected = tab.dataset.libraryTab === currentPage
      tab.setAttribute('aria-selected', String(selected))
      tab.tabIndex = selected ? 0 : -1
    })
    syncIndicator(libraryTabs, 'aria-selected')
  }

  function renderTopbar() {
    if (pageHeading) pageHeading.hidden = currentDetail !== null || currentPage === 'dashboard' || currentPage === 'algorithms'
    if (algorithmHeading) algorithmHeading.hidden = currentPage !== 'algorithms' || currentDetail !== null

    syncLibraryTabs()
    if (currentPage === 'sorting' || currentPage === 'searching') {
      const currentParent = [...navItems].find(item => item.dataset.page === currentPage)
      const currentChild = [...extensionsInSidebar.values()].includes(currentTopic)
      if (currentChild) currentParent?.removeAttribute('aria-current')
      else currentParent?.setAttribute('aria-current', 'page')
    }
    for (const [item, topic] of extensionsInSidebar) {
      const active = currentTopic === topic
      item.classList.toggle('active', active)
      if (active) item.setAttribute('aria-current', 'page')
      else item.removeAttribute('aria-current')
    }
    libraryPanels.forEach((panel) => {
      panel.hidden = [...panel.children].every((child) => child.hidden)
    })

    const labels = [PRODUCT_NAME, pages[currentPage].title]

    if (currentDetail !== null) labels.push(currentDetail)

    if (breadcrumb) {
      breadcrumb.replaceChildren(
        ...labels.map((label, index) => {
          const item = document.createElement('li')

          if (index === labels.length - 1) {
            const last = document.createElement('strong')

            last.textContent = label
            item.setAttribute('aria-current', 'page')
            item.append(last)
          } else {
            item.textContent = label
          }

          return item
        }),
      )
    }

    document.title = currentPage === 'dashboard' ? baseTitle : `${labels.at(-1)} - ${PRODUCT_NAME}`
  }

  // Báo cho các module mô phỏng biết màn hình vừa đổi để tự tạm dừng nếu bị ẩn.
  // topic là id chủ đề (vd 'sorting:bubble') khi mở màn chi tiết; null ở dashboard, thư viện và khi quay lại.
  function notifyViewChange(topic = null) {
    currentTopic = topic
    renderTopbar()
    writeRoute()

    const CustomEventClass = document.defaultView?.CustomEvent ?? CustomEvent

    document.dispatchEvent(
      new CustomEventClass('algovision:viewchange', {
        detail: { page: currentPage, topic },
      }),
    )
  }

  function showPage(pageName) {
    if (!Object.hasOwn(pages, pageName)) return

    renderPage(pageName)
    notifyViewChange()
  }

  function renderPage(pageName) {
    currentPage = pageName
    currentStructure = null
    currentDetail = null
    libraryOrigin = null

    hideAllSections()
    updateNavigation()

    if (pageName === 'dashboard') {
      dashboardSection.hidden = false
      return
    }

    if (pageName === 'sorting') {
      sortingLibrary.hidden = false
      return
    }

    if (pageName === 'searching') {
      searchLibrary.hidden = false
      return
    }

    if (pageName === 'structures') {
      structureLibrary.hidden = false
    }

    if (pageName === 'algorithms') {
      sortingLibrary.hidden = false
      searchLibrary.hidden = false
      graphLibrary.hidden = false
      if (weightedLibrary) weightedLibrary.hidden = false
    }
  }

  // Mở chi tiết từ trang Giải thuật: chuyển sang trang của thuật toán (không phát sự kiện) rồi nhớ nơi xuất phát.
  // Trả về false nếu đang ở một trang khác (thẻ ẩn, không có gì để mở).
  function enterFrom(page) {
    if (currentPage === 'algorithms') {
      renderPage(page)
      libraryOrigin = 'algorithms'
    }

    return currentPage === page
  }

  const detailViews = {
    sorting: { library: sortingLibrary, visualizer: sortingVisualizer, selector: '.algorithm-card[data-algorithm' },
    searching: { library: searchLibrary, visualizer: searchVisualizer, selector: '[data-search-algorithm' },
  }
  const extensionCard = (kind, algorithm) => `[data-av2-${kind === 'sorting' ? 'sort' : 'search'}="${algorithm}"]`
  const findAlgorithm = (kind, algorithm) => document.querySelector(
    `${detailViews[kind].selector}="${algorithm}"], ${extensionCard(kind, algorithm)}`)
  const algorithmLabel = (kind, algorithm) => textOf(findAlgorithm(kind, algorithm)?.querySelector('h4'), algorithm)

  function showAlgorithmDetail(kind, algorithm) {
    if (!enterFrom(kind)) return
    const { library, visualizer } = detailViews[kind]
    library.hidden = true
    visualizer.hidden = false
    currentDetail = algorithmLabel(kind, algorithm)
    notifyViewChange(topicId(kind, algorithm))
  }

  function showAlgorithmLibrary(kind) {
    if (currentPage !== kind) return
    if (libraryOrigin === 'algorithms') return showPage('algorithms')
    const { library, visualizer } = detailViews[kind]
    visualizer.hidden = true
    library.hidden = false
    currentDetail = null
    notifyViewChange()
  }

  navItems.forEach((item) => {
    item.addEventListener('click', () => {
      showPage(item.dataset.page)
    })
  })

  document.querySelectorAll('[data-dashboard-target]').forEach((card) => {
    card.addEventListener('click', () => {
      showPage(card.dataset.dashboardTarget)
    })
  })

  // Thẻ và chip của Dashboard mở thẳng một màn chi tiết: data-dashboard-open="<loại>:<tên>[:<thao tác>]" (sorting:bubble, searching:binary,
  // structure:graph:bfs). Đi qua chính thẻ thư viện / mục con có sẵn nên mỗi lần mở chỉ phát MỘT viewchange (topic của màn chi tiết).
  function openTopic(spec, fromLocation = false) {
    const [kind, name, operation] = spec.split(':')

    if (kind === 'weighted' && Object.hasOwn(algorithmPaths, spec)) {
      renderPage('algorithms')
      hideAllSections()
      currentDetail = textOf(weightedLibrary?.querySelector(`[data-dashboard-open="weighted:${name}"] h4`), name)
      notifyViewChange(spec)
      return
    }

    if (kind === 'structure') {
      if (!hasStructure(name)) return
      renderPage('structures')
      const selectedOperation = operation ?? (fromLocation && name === 'graph' ? 'has-edge' : null)
      if (name === 'graph' && selectedOperation && graphOperation && graphOperation.value !== selectedOperation) {
        // Đổi truy vấn qua Back/Forward vẫn dùng Pause và change của controller hiện tại.
        if (graphOperation.disabled) document.querySelector('#graph-pause')?.click()
        graphOperation.value = selectedOperation
        graphOperation.dispatchEvent(new browser.Event('change', { bubbles: true }))
      }
      openStructure(name)
      return
    }

    const view = detailViews[kind]
    if (!view) return
    renderPage(kind)
    findAlgorithm(kind, name)?.click()
  }

  for (const [item, topic] of extensionsInSidebar) item.onclick = () => openTopic(topic)

  document.querySelectorAll('[data-dashboard-open]').forEach((element) => {
    element.addEventListener('click', () => {
      const fromAlgorithms = currentPage === 'algorithms'

      openTopic(element.dataset.dashboardOpen)
      if (fromAlgorithms) libraryOrigin = 'algorithms'
    })
  })

  for (const [attribute, field, kind] of [
    ['algorithm', 'algorithm', 'sorting'], ['av2-sort', 'av2Sort', 'sorting'], ['av2-search', 'av2Search', 'searching'],
  ]) {
    document.querySelectorAll(`[data-${attribute}]`).forEach(card => {
      card.addEventListener('click', () => showAlgorithmDetail(kind, card.dataset[field]))
    })
  }

  document.querySelectorAll('[data-search-algorithm]').forEach((card) => {
    card.addEventListener('click', () => {
      const algorithm = card.dataset.searchAlgorithm
      const select = document.querySelector('#search-algorithm')

      if (select) {
        select.value = algorithm

        const EventClass = document.defaultView?.Event ?? Event

        select.dispatchEvent(
          new EventClass('change', { bubbles: true }),
        )
      }

      document.querySelectorAll('[data-search-algorithm]').forEach((item) => {
        item.classList.toggle('selected', item === card)
      })

      showAlgorithmDetail('searching', algorithm)
    })
  })

  // Đổi thuật toán bằng #search-algorithm ngay trong màn chi tiết (không phát viewchange): chỉ cập nhật breadcrumb và title.
  document.querySelector('#search-algorithm')?.addEventListener('change', (event) => {
    if (currentPage !== 'searching' || searchVisualizer.hidden) return

    currentDetail = algorithmLabel('searching', event.target.value)
    currentTopic = topicId('searching', event.target.value)
    renderTopbar()
    writeRoute()
  })

  document
    .querySelector('[data-back-to-sorting-algorithms]')
    ?.addEventListener('click', () => showAlgorithmLibrary('sorting'))

  document
    .querySelector('[data-back-to-search-algorithms]')
    ?.addEventListener('click', () => showAlgorithmLibrary('searching'))

  // Mở màn chi tiết của một cấu trúc và phát ĐÚNG MỘT viewchange (topic = structure:<tên>). Thẻ ở thư viện và mục con của
  // sidebar dùng chung hàm này. Trả về false khi không có section tương ứng (không đổi gì, không phát sự kiện).
  function openStructure(target) {
    if (!hasStructure(target)) return false

    structureLibrary.hidden = true
    structureSections.forEach((section, sectionTarget) => {
      section.hidden = sectionTarget !== target
    })
    currentStructure = target
    libraryOrigin = null
    currentDetail = textOf(structureNavItems.find((item) => item.dataset.structureNav === target)?.querySelector('.nav-label'), target)
    updateNavigation()
    notifyViewChange(topicId('structure', target))

    return true
  }

  structureCards.forEach((card) => {
    card.addEventListener('click', () => {
      if (currentPage !== 'structures') return

      openStructure(card.dataset.structureTarget)
    })
  })

  // Mục con của sidebar sinh từ chính các thẻ [data-structure-target] (nhãn lấy từ thẻ, icon là symbol SVG cùng tên), nên danh sách chỉ có một
  // nguồn. Nút dùng data-structure-nav và class nav-subitem, KHÔNG dùng data-structure-target (thuộc tính của thẻ: mục con
  // được sinh từ chính các thẻ có thuộc tính đó) và KHÔNG dùng class nav-item (nhiều test lấy .nav-item đầu tiên).
  function renderStructureNav() {
    if (!structureNavList) return

    structureCards
      .filter((card) => hasStructure(card.dataset.structureTarget))
      .forEach((card) => {
        const target = card.dataset.structureTarget
        const item = document.createElement('li')
        const button = document.createElement('button')
        const icon = document.createElement('span')
        const label = document.createElement('span')

        button.type = 'button'
        button.className = 'nav-subitem'
        button.dataset.structureNav = target
        icon.className = 'nav-icon'
        icon.setAttribute('aria-hidden', 'true')
        icon.append(createIcon(document, `icon-structure-${target}`))
        label.className = 'nav-label'
        label.textContent = card.querySelector('.structure-card-title')?.textContent.trim() ?? target
        button.append(icon, label)
        item.append(button)
        structureNavList.append(item)

        button.addEventListener('click', () => {
          // Bấm lại cấu trúc đang mở: không phát gì (không viewchange).
          if (currentPage === 'structures' && currentStructure === target) return

          // renderPage (không phát sự kiện) rồi openStructure: từ trang khác chỉ có MỘT viewchange, không có sự kiện
          // topic null xen giữa (sự kiện đó sẽ làm mô phỏng xử lý hai lần).
          if (currentPage !== 'structures') renderPage('structures')
          openStructure(target)
        })
      })

    structureNavItems = [...structureNavList.querySelectorAll('.nav-subitem')]
  }

  renderStructureNav()
  initGlobalSearch(document, openTopic)

  // Mẫu tabs của ARIA: ←/→ (vòng), Home, End chuyển tab và kích hoạt ngay; focus theo tab vừa chọn.
  function selectLibraryTab(tab) {
    tab.focus()

    if (tab.dataset.libraryTab !== currentPage) showPage(tab.dataset.libraryTab)
  }

  libraryTabButtons.forEach((tab, index) => {
    const last = libraryTabButtons.length - 1

    tab.addEventListener('click', () => selectLibraryTab(tab))

    tab.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return

      const target = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[event.key]

      if (target === undefined) return

      event.preventDefault()
      selectLibraryTab(libraryTabButtons[target])
    })
  })

  document.querySelectorAll('[data-back-to-structures]').forEach((button) => {
    button.addEventListener('click', () => {
      showPage(libraryOrigin === 'algorithms' ? 'algorithms' : 'structures')
    })
  })

  graphOperation?.addEventListener('change', () => {
    if (currentStructure === 'graph') writeRoute()
  })

  showPage('dashboard')
  // Đọc URL đầu tiên sau khi registry đã gắn controller vào các thẻ.
  return function startRoutes() {
    routesEnabled = true
    restoreRoute()
    const sync = () => restoreRoute()
    browser.addEventListener('popstate', sync)
    browser.addEventListener('hashchange', sync)
  }
}
