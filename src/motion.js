// Effects follow committed UI state. They never schedule navigation or playback.
export function createRouteMotion(document) {
  const root = document.documentElement
  const window = document.defaultView
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  const reduced = () => document.hidden || preference.matches || root.hasAttribute('data-motion')
  let animation

  function cancel() {
    animation?.cancel()
    animation = undefined
  }
  function syncPreference() {
    if (reduced()) cancel()
  }
  const observer = new window.MutationObserver(syncPreference)
  observer.observe(root, { attributes: true, attributeFilter: ['data-motion'] })
  preference.addEventListener('change', syncPreference)
  document.addEventListener('visibilitychange', syncPreference)

  return {
    cancel,
    activate(content) {
      cancel()
      if (reduced()) return
      animation = content.animate?.([
        { opacity: 0, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ], { duration: 180, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
      animation?.finished?.catch(error => {
        if (error.name !== 'AbortError') throw error
      })
    },
    dispose() {
      cancel()
      observer.disconnect()
      preference.removeEventListener('change', syncPreference)
      document.removeEventListener('visibilitychange', syncPreference)
    },
  }
}

// Position the underline after the controller has committed the selected state.
export function syncIndicator(group, attribute) {
  const selected = group.querySelector(`[${attribute}="true"]`)
  if (!selected || !group.clientWidth) return
  const { offsetLeft, offsetWidth, offsetTop, offsetHeight } = selected
  group.style.setProperty('--fx-tab-x', `${offsetLeft}px`)
  group.style.setProperty('--fx-tab-width', `${offsetWidth}px`)
  group.style.setProperty('--fx-tab-top', `${offsetTop + offsetHeight - 2}px`)
  group.classList.add('fx-indicator')
}

export function watchIndicators(groups, attribute) {
  const Observer = groups[0]?.ownerDocument.defaultView?.ResizeObserver
  if (!Observer) return
  const observer = new Observer(entries => {
    const changed = new Set(entries.map(({ target }) => groups.includes(target) ? target : target.parentElement))
    for (const group of changed) if (group) syncIndicator(group, attribute)
  })
  for (const group of groups) {
    for (const item of [group, ...group.children]) observer.observe(item)
  }
  return observer
}

// Switching the keyframe cancels any prior effect, including during rapid filtering.
export function refreshFeedback(element) {
  element.dataset.fxFeedback = element.dataset.fxFeedback === 'a' ? 'b' : 'a'
}

// Coordinates come from committed SVG marks, without measuring layout.
function sceneItems(svg, ordered, swap) {
  const items = new Map()
  for (const shape of svg.children) {
    const { nodeId, entryId, orderedKey, index } = shape.dataset
    const key = nodeId ?? entryId ?? (ordered(orderedKey) ? orderedKey : swap.indexOf(+index))
    if (key !== undefined && key !== -1) items.set(key, items.has(key) ? null : shape)
  }
  return items
}

function moveFrom(element, x, y) {
  if (x || y) element.style.setProperty('--fx-from', `${x}px ${y}px`)
}

export function animateScene(previous, next, step) {
  next.setAttribute('data-fx-frame', '')
  if (previous?.getAttribute('viewBox') !== next.getAttribute('viewBox')) return
  const ordered = key => step.avl || step.redBlack || step.trie ||
    step.advancedSort && /^(item|output|digit):/.test(key)
  // A recorded two-position swap supplies identities even when values repeat.
  const swap = step.swapped?.length === 2 ? step.swapped : []
  const before = sceneItems(previous, ordered, swap)
  for (const [id, shape] of sceneItems(next, ordered, swap.slice().reverse())) {
    const old = before.get(id)
    if (!shape) continue
    if (!old) { shape.dataset.fxEnter = ''; continue }
    const x = shape.localName === 'circle' ? 'cx' : 'x'
    const y = shape.localName === 'circle' ? 'cy' : 'y'
    const dx = old.getAttribute(x) - shape.getAttribute(x)
    const dy = old.getAttribute(y) - shape.getAttribute(y)
    moveFrom(shape, dx, dy)
    const label = shape.nextElementSibling
    if (label?.localName === 'text') moveFrom(label, dx, dy)
  }
}

export function clearFrameMotion(scope) {
  scope.querySelector('#array-bars')?.getAnimations?.({ subtree: true }).forEach(effect => effect.cancel())
  for (const frame of scope.querySelectorAll('[data-fx-frame]')) frame.removeAttribute('data-fx-frame')
}

export function isBackdropClick(event) {
  if (event.target !== event.currentTarget) return false
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect()
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom
}
