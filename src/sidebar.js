export const NARROW_NOTICE_MAX = 767

export function initSidebar(document, { matchMedia = document.defaultView.matchMedia.bind(document.defaultView) } = {}) {
  const layout = document.querySelector('.app-layout')
  const sidebar = document.getElementById('sidebar')
  const opener = document.getElementById('sidebar-open')
  const closeButton = document.getElementById('sidebar-collapse')
  const notice = document.querySelector('.narrow-viewport-notice')
  const narrow = matchMedia(`(max-width: ${NARROW_NOTICE_MAX}px)`)
  const coarse = matchMedia('(hover: none) and (pointer: coarse)')
  const focusOptions = { preventScroll: true }
  const listeners = new document.defaultView.AbortController()
  const listen = (target, type, fn) => target.addEventListener(type, fn, { signal: listeners.signal })
  const tooltip = layout.querySelector('.sidebar-tooltip')
  const hideTooltip = () => tooltip.classList.remove('is-visible')
  const focusPage = () => document.querySelector('#main-content:not([hidden]), #r2-main-content').focus()
  const content = [document.querySelector('.page-shell'), document.querySelector('.skip-link')]
  const heldInert = new Set()
  let mobile
  let drawer = false
  let trigger = null
  let panel = null
  let lastFocus
  let dismissed = false

  function closePanel(restoreFocus = false) {
    if (!panel) return
    if (restoreFocus) trigger.focus(focusOptions)
    trigger.setAttribute('aria-expanded', 'false')
    panel.hidden = true
    trigger = panel = null
  }

  function setDrawer(open) {
    drawer = open
    layout.classList.toggle('is-sidebar-collapsed', !open)
    sidebar.toggleAttribute('inert', mobile && !open)
    opener.setAttribute('aria-expanded', String(open))
    if (open) {
      sidebar.setAttribute('aria-modal', 'true')
      sidebar.setAttribute('role', 'dialog')
      for (const node of content) {
        if (!node.hasAttribute('inert')) {
          node.setAttribute('inert', '')
          heldInert.add(node)
        }
      }
      closeButton.focus(focusOptions)
    } else {
      sidebar.removeAttribute('aria-modal')
      sidebar.removeAttribute('role')
      for (const node of heldInert) node.removeAttribute('inert')
      heldInert.clear()
      closePanel()
    }
    hideTooltip()
  }

  function closeDrawer() {
    setDrawer(false)
    opener.focus(focusOptions)
  }

  function closeNavigation() {
    if (!drawer && !panel) return
    const focusWasInside = sidebar.contains(document.activeElement)
    setDrawer(false)
    if (focusWasInside) focusPage()
  }

  function syncMode() {
    const nextMobile = narrow.matches || coarse.matches
    if (mobile !== nextMobile) {
      const active = document.activeElement === document.body ? lastFocus : document.activeElement
      const fallback = trigger ?? sidebar.querySelector('.rail-item')
      mobile = nextMobile
      layout.toggleAttribute('data-taskbar-mobile', mobile)
      setDrawer(false)
      if (sidebar.contains(active) || active === opener) (mobile ? opener : fallback).focus(focusOptions)
    }
    const hideNotice = dismissed || !narrow.matches
    if (hideNotice && notice.contains(document.activeElement)) document.getElementById('global-search-open').focus()
    notice.hidden = hideNotice
  }

  function onKey(event) {
    if (event.defaultPrevented || event.target.closest?.('dialog[open]')) return
    if (event.key === 'Escape') {
      hideTooltip()
      if (panel) closePanel(true)
      else if (drawer) closeDrawer()
      else return
      event.preventDefault()
    }
    if (!drawer || event.key !== 'Tab') return
    const items = [...sidebar.querySelectorAll('button, a[href]')]
      .filter(item => !item.disabled && item.tabIndex >= 0 && !item.closest('[hidden]'))
    const boundary = event.shiftKey ? items[0] : items.at(-1)
    if (document.activeElement !== boundary && sidebar.contains(document.activeElement)) return
    event.preventDefault()
    ;(event.shiftKey ? items.at(-1) : items[0]).focus(focusOptions)
  }

  function showTooltip(event) {
    const item = event.target.closest('.rail-item')
    if (!item || mobile || panel || (event.type === 'focusin' && !item.matches(':focus-visible'))) return
    const rect = item.getBoundingClientRect()
    tooltip.textContent = item.textContent.trim()
    tooltip.style.top = `${rect.top + rect.height / 2}px`
    tooltip.classList.add('is-visible')
  }

  listen(sidebar, 'pointerover', showTooltip)
  listen(sidebar, 'pointerout', hideTooltip)
  listen(sidebar, 'focusin', showTooltip)
  listen(sidebar, 'focusout', hideTooltip)
  listen(sidebar, 'click', event => {
    const button = event.target.closest('[data-nav-toggle]')
    if (button) {
      const reopen = trigger !== button
      closePanel()
      hideTooltip()
      if (reopen) {
        trigger = button
        panel = document.getElementById(button.getAttribute('aria-controls'))
        trigger.setAttribute('aria-expanded', 'true')
        panel.hidden = false
        ;(panel.querySelector('[aria-current=page]') ?? panel.querySelector('button')).focus()
      }
    } else if (event.target.closest('.nav-item, .nav-subitem:not([data-le-open])')) {
      closeNavigation()
    }
  })
  listen(document, 'algovision:viewchange', closeNavigation)
  listen(document, 'keydown', onKey)
  listen(document, 'focusin', event => { lastFocus = event.target })
  listen(document, 'pointerdown', event => {
    lastFocus = null
    if (panel && !sidebar.contains(event.target) && !drawer) closePanel(panel.contains(document.activeElement))
  })
  listen(opener, 'click', () => setDrawer(true))
  listen(closeButton, 'click', closeDrawer)
  listen(layout.querySelector('.sidebar-backdrop'), 'click', closeDrawer)
  listen(document.getElementById('narrow-viewport-dismiss'), 'click', () => {
    dismissed = true
    syncMode()
  })
  narrow.addEventListener('change', syncMode)
  coarse.addEventListener('change', syncMode)
  syncMode()

  return {
    isCollapsed: () => !drawer,
    dispose() {
      setDrawer(false)
      listeners.abort()
      narrow.removeEventListener('change', syncMode)
      coarse.removeEventListener('change', syncMode)
      tooltip.remove()
    },
  }
}
