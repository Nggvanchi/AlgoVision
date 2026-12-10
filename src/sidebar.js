// Điều khiển sidebar desktop và rail 72px khi bề rộng viewport dưới 1280px.
// Trạng thái chỉ nằm trong bộ nhớ của phiên (mở lại trang thì về mặc định): file này KHÔNG chạm kho lưu trữ nào của
// trình duyệt (tests/meta/no-web-storage.test.js canh gác).
// Phải gọi SAU initNavigation: mục con của sidebar do navigation.js sinh ra.

export const NARROW_NOTICE_MAX = 767
// Khớp luật ẩn nút thu gọn trong style.css.
export const RAIL_MAX = 1279

// options.matchMedia: inject cho test (happy-dom không tính CSS); mặc định dùng matchMedia của cửa sổ.
export function initSidebar(document, { matchMedia } = {}) {
  const layout = document.querySelector('.app-layout')
  const sidebar = document.querySelector('#sidebar')
  const navItemSelector = '.nav-item'
  const collapseButton = document.querySelector('#sidebar-collapse')

  const mediaQuery = (text) => matchMedia ? matchMedia(text) : document.defaultView?.matchMedia?.(text)

  if (!layout || !sidebar || !collapseButton) {
    return {
      toggleCollapse() {}, isCollapsed: () => false, isAutoCollapsed: () => false,
    }
  }

  // --- Thu gọn -------------------------------------------------------------------------------------------------------

  const railQuery = mediaQuery(`(max-width: ${RAIL_MAX}px)`)
  const isRail = () => railQuery?.matches

  // collapsed là trạng thái HIỆU LỰC: thu gọn bằng tay (manualCollapsed, nhớ trong bộ nhớ, đổi được ở >= 1280px),
  // tự động thu gọn khi ở màn hình Visualizer desktop (autoCollapsed), HOẶC đang ở dải rail.
  let manualCollapsed = false
  let inVisualizer = false
  let stateBeforeVisualizer = null
  let autoCollapsed = false
  let collapsed = false

  // Tooltip là MỘT phần tử dùng chung, vị trí fixed: nếu là ::after của từng nút thì vùng cuộn .sidebar-scroll cắt mất.
  // Tên truy cập của mục luôn là chữ thật trong .nav-label (clip, không display: none); tooltip chỉ là phần phụ cho người nhìn.
  const tooltip = document.createElement('div')
  tooltip.className = 'sidebar-tooltip'
  tooltip.setAttribute('aria-hidden', 'true')
  layout.append(tooltip)

  function hideTooltip() {
    tooltip.classList.remove('is-visible')
  }

  function showTooltip(item) {
    if (!collapsed) return

    const rect = item.getBoundingClientRect()

    tooltip.textContent = item.querySelector('.nav-label')?.textContent.trim() ?? ''
    // Căn theo mép phải của sidebar (không phải của nút): nút nằm lọt trong lề của sidebar thu gọn.
    tooltip.style.left = `${sidebar.getBoundingClientRect().right + 8}px`
    tooltip.style.top = `${rect.top + rect.height / 2}px`
    tooltip.classList.add('is-visible')
  }

  const itemOf = (event) => event.target.closest(`${navItemSelector}, .nav-subitem`)

  // Chỉ focus bằng bàn phím mới hiện tooltip (:focus-visible); bấm chuột vào nút không làm tooltip nhấp nháy.
  function isKeyboardFocus(item) {
    try {
      return item.matches(':focus-visible')
    } catch {
      return true
    }
  }

  sidebar.addEventListener('mouseover', (event) => {
    const item = itemOf(event)
    if (item) showTooltip(item)
  })
  sidebar.addEventListener('mouseout', (event) => {
    if (itemOf(event)) hideTooltip()
  })
  sidebar.addEventListener('focusin', (event) => {
    const item = itemOf(event)
    if (item && isKeyboardFocus(item)) showTooltip(item)
  })
  sidebar.addEventListener('focusout', hideTooltip)

  function syncCollapsed() {
    if (inVisualizer && !isRail() && stateBeforeVisualizer === false) autoCollapsed = true

    collapsed = manualCollapsed || autoCollapsed || isRail()

    layout.classList.toggle('is-sidebar-collapsed', collapsed)
    collapseButton.setAttribute('aria-expanded', String(!collapsed))
    collapseButton.setAttribute('aria-label', collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên')
    hideTooltip()
  }

  function toggleCollapse() {
    manualCollapsed = isRail() ? !manualCollapsed : !collapsed

    if (inVisualizer) {
      autoCollapsed = false
      stateBeforeVisualizer = null
    }

    syncCollapsed()
  }

  function handleViewChange(topic) {
    const nextInVisualizer = topic !== null

    if (nextInVisualizer && !inVisualizer) {
      inVisualizer = true
      stateBeforeVisualizer = manualCollapsed
      syncCollapsed()
    } else if (!nextInVisualizer && inVisualizer) {
      inVisualizer = false
      autoCollapsed = false
      stateBeforeVisualizer = null
      syncCollapsed()
    }
  }

  document.addEventListener('algovision:viewchange', (event) => {
    handleViewChange(event.detail?.topic ?? null)
  })

  collapseButton.addEventListener('click', toggleCollapse)

  // Vào dải rail: CSS ẩn nút thu gọn. Nếu nút đang giữ focus thì chuyển sang mục điều hướng đang mở (hoặc mục đầu) để focus không rơi về body.
  // Chrome ẩn (display: none) và blur nút TRƯỚC khi báo change nên activeElement đã là body: nhớ nút vừa giữ focus. Cờ tắt khi focus sang
  // phần tử khác hoặc khi bấm chuột ở đâu đó (bấm ra ngoài = người dùng chủ động bỏ focus).
  let collapseHadFocus = false
  document.addEventListener('focusin', (event) => { collapseHadFocus = event.target === collapseButton })
  document.addEventListener('pointerdown', () => { collapseHadFocus = false })

  railQuery?.addEventListener?.('change', () => {
    const active = document.activeElement

    if (isRail() && (active === collapseButton || (collapseHadFocus && active === document.body))) {
      (sidebar.querySelector('.nav-item.active') ?? sidebar.querySelector('.nav-item'))?.focus()
    }

    syncCollapsed()
  })

  syncCollapsed()

  const notice = document.querySelector('.narrow-viewport-notice')
  const dismissButton = document.querySelector('#narrow-viewport-dismiss')

  if (notice && dismissButton) {
    const noticeQuery = mediaQuery(`(max-width: ${NARROW_NOTICE_MAX}px)`)
    let dismissed = false

    function syncNotice() {
      const hide = dismissed || !noticeQuery?.matches
      if (hide && notice.contains(document.activeElement)) {
        document.querySelector('#global-search-open')?.focus()
      }
      notice.hidden = hide
    }

    dismissButton.addEventListener('click', () => {
      dismissed = true
      syncNotice()
    })
    noticeQuery?.addEventListener?.('change', syncNotice)
    syncNotice()
  }

  // Escape tắt tooltip mà không cần dời con trỏ (WCAG 1.4.13).
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hideTooltip()
  })

  return {
    toggleCollapse,
    isCollapsed: () => collapsed,
    isAutoCollapsed: () => autoCollapsed,
  }
}
