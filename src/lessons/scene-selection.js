// Select a snapshot item by key without moving focus away from the scene.
export function mountSceneSelection(scene, selection, enabled) {
  let selected = null
  const candidates = () => [...scene.querySelectorAll('[data-ordered-key]')]
  function select(key, reveal) {
    selected = key
    let match
    for (const node of candidates()) {
      const active = key !== null && node.dataset.orderedKey === key
      node.toggleAttribute('data-ordered-selected', active)
      if (active && !match) match = node
    }
    if (!match) selected = null
    const description = match ? match.dataset.orderedLabel : ''
    if (selection.textContent !== description) selection.textContent = description
    if (reveal) match?.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
  }
  scene.addEventListener('click', event => {
    if (!enabled()) return
    const node = event.target.closest('[data-ordered-key]')
    if (!node) return
    scene.focus({ preventScroll: true })
    select(node.dataset.orderedKey, false)
  })
  scene.addEventListener('keydown', event => {
    if (!enabled() || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    const keys = [...new Set(candidates().map(node => node.dataset.orderedKey))]
    if (!keys.length) return
    event.preventDefault()
    const index = keys.indexOf(selected)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? keys.length - 1
      : index < 0 ? 0 : index + (event.key === 'ArrowLeft' ? -1 : 1)
    select(keys[Math.min(keys.length - 1, Math.max(0, next))], true)
  })
  return Object.freeze({
    reset() { selected = null; selection.textContent = '' },
    render() { if (enabled()) select(selected, false) },
  })
}
