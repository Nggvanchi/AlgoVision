export const NARROW_NOTICE_MAX = 767

// One taskbar owns the rail, overlay and drawer state. Nothing is persisted.
export function initSidebar(document, { matchMedia = document.defaultView.matchMedia.bind(document.defaultView) } = {}) {
  const layout = document.querySelector('.app-layout')
  const sidebar = document.getElementById('sidebar')
  const shell = document.querySelector('.page-shell')
  const skip = document.querySelector('.skip-link')
  const toggle = document.getElementById('sidebar-collapse')
  const opener = document.getElementById('sidebar-open')
  const pin = document.getElementById('sidebar-pin')
  const backdrop = document.querySelector('.sidebar-backdrop')
  const narrow = matchMedia(`(max-width: ${NARROW_NOTICE_MAX}px)`)
  const coarse = matchMedia('(hover: none) and (pointer: coarse)')
  const hover = matchMedia('(hover: hover) and (pointer: fine)')
  const focusOptions = { preventScroll: true }
  const listeners = new document.defaultView.AbortController()
  const listen = (target, type, listener) => target.addEventListener(type, listener, { signal: listeners.signal })
  let mobile = false
  let open = false
  let pinned = false
  let pointerInside = false
  let modal = false
  let lastFocus
  const heldInert = []

  const tooltip = layout.querySelector('.sidebar-tooltip')
  const hideTooltip = () => tooltip.classList.remove('is-visible')

  function showTooltip(event) {
    const item = event.target.closest('.nav-item, .nav-subitem')
    if (!item || open || mobile || (event.type === 'focusin' && !item.matches(':focus-visible'))) return
    const rect = item.getBoundingClientRect()
    tooltip.textContent = item.querySelector('.nav-label').textContent.trim()
    tooltip.style.left = `${sidebar.getBoundingClientRect().right + 8}px`
    tooltip.style.top = `${rect.top + rect.height / 2}px`
    tooltip.classList.add('is-visible')
  }

  function render() {
    const nextModal = mobile && open
    layout.classList.toggle('is-sidebar-collapsed', !open)
    layout.toggleAttribute('data-taskbar-mobile', mobile)
    sidebar.toggleAttribute('inert', mobile && !open)
    if (nextModal) {
      sidebar.setAttribute('role', 'dialog')
      sidebar.setAttribute('aria-modal', 'true')
    } else {
      sidebar.removeAttribute('role')
      sidebar.removeAttribute('aria-modal')
    }
    if (modal !== nextModal) {
      if (nextModal) {
        for (const node of [shell, skip]) {
          if (node.hasAttribute('inert')) continue
          node.setAttribute('inert', '')
          heldInert.push(node)
        }
      } else {
        for (const node of heldInert.splice(0)) node.removeAttribute('inert')
      }
      modal = nextModal
    }
    opener.setAttribute('aria-expanded', String(nextModal))
    toggle.setAttribute('aria-expanded', String(open))
    toggle.setAttribute('aria-label', mobile ? 'Đóng điều hướng' : open ? 'Thu gọn thanh bên' : 'Mở rộng thanh bên')
    pin.setAttribute('aria-pressed', String(pinned))
    pin.hidden = mobile || !open
    hideTooltip()
  }

  function setOpen(next) {
    if (open === next) return
    const active = document.activeElement
    open = next
    render()
    if (mobile) (open ? toggle : opener).focus(focusOptions)
    else if (!open && active === pin) toggle.focus(focusOptions)
  }

  function toggleCollapse() {
    if (open) pinned = false
    setOpen(!open)
  }

  function closeTemporary() {
    if (mobile || !pinned) setOpen(false)
  }

  function syncMode() {
    const nextMobile = narrow.matches || coarse.matches
    if (mobile !== nextMobile) {
      const focused = document.activeElement
      const active = focused === document.body ? lastFocus : focused
      mobile = nextMobile
      open = !mobile && pinned
      pointerInside = false
      render()
      if (mobile && sidebar.contains(active)) opener.focus(focusOptions)
      if (!mobile && (sidebar.contains(active) || active === opener)) toggle.focus(focusOptions)
    }
  }

  function onKey(event) {
    if (event.key === 'Escape' && !event.defaultPrevented) {
      hideTooltip()
      if (!open || event.target.closest?.('dialog[open]')) return
      event.preventDefault()
      pinned = false
      setOpen(false)
      if (!mobile && sidebar.contains(document.activeElement)) toggle.focus(focusOptions)
    }
    if (!modal || event.key !== 'Tab') return
    const items = [...sidebar.querySelectorAll('button:not(:disabled), a[href]')]
      .filter(item => item.tabIndex >= 0 && !item.closest('[hidden]'))
    const boundary = event.shiftKey ? items[0] : items.at(-1)
    if (document.activeElement !== boundary && sidebar.contains(document.activeElement)) return
    event.preventDefault()
    const destination = event.shiftKey ? items.at(-1) : items[0]
    destination.focus(focusOptions)
  }

  listen(sidebar, 'pointerenter', event => {
    if (mobile || !hover.matches || event.pointerType === 'touch') return
    pointerInside = true
    setOpen(true)
  })
  listen(sidebar, 'pointerleave', event => {
    if (event.pointerType === 'touch') return
    pointerInside = false
    if (!mobile && !sidebar.contains(document.activeElement)) closeTemporary()
  })
  listen(sidebar, 'mouseover', showTooltip)
  listen(sidebar, 'mouseout', hideTooltip)
  listen(sidebar, 'focusin', showTooltip)
  listen(sidebar, 'focusout', event => {
    hideTooltip()
    if (!mobile && !pointerInside && !sidebar.contains(event.relatedTarget)) closeTemporary()
  })
  listen(sidebar, 'click', event => { if (event.target.closest('.nav-item, .nav-subitem')) closeTemporary() })
  listen(document, 'algovision:viewchange', closeTemporary)
  listen(document, 'keydown', onKey)
  listen(document, 'focusin', event => { lastFocus = event.target })
  listen(document, 'pointerdown', () => { lastFocus = null })
  listen(toggle, 'click', toggleCollapse)
  listen(opener, 'click', () => { if (mobile) setOpen(true) })
  listen(backdrop, 'click', () => { if (modal) setOpen(false) })
  listen(pin, 'click', () => { pinned = !pinned; render() })

  const notice = document.querySelector('.narrow-viewport-notice')
  let dismissed = false
  function syncNotice() {
    const hide = dismissed || !narrow.matches
    if (hide && notice.contains(document.activeElement)) document.getElementById('global-search-open').focus()
    notice.hidden = hide
  }
  listen(document.getElementById('narrow-viewport-dismiss'), 'click', () => {
    dismissed = true
    syncNotice()
  })
  function onWidth() { syncMode(); syncNotice() }

  // Explicit removal also supports MediaQueryList implementations without AbortSignal options.
  narrow.addEventListener('change', onWidth)
  coarse.addEventListener('change', syncMode)
  const onHoverChange = () => {
    if (!hover.matches && pointerInside) {
      pointerInside = false
      if (!sidebar.contains(document.activeElement)) closeTemporary()
    }
  }
  hover.addEventListener('change', onHoverChange)
  render()
  onWidth()

  return {
    toggleCollapse,
    isCollapsed: () => !open,
    dispose() {
      setOpen(false)
      listeners.abort()
      narrow.removeEventListener('change', onWidth)
      coarse.removeEventListener('change', syncMode)
      hover.removeEventListener('change', onHoverChange)
      tooltip.remove()
    },
  }
}
