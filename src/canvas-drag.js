import { clearFrameMotion } from './motion.js'

// Own pointer capture on the stable canvas. Positions stay with each renderer.
export function bindCanvasDrag(surface, selector, start, move, svg = () => surface) {
  let grip
  const position = event => {
    const matrix = svg()?.getScreenCTM?.()
    if (!matrix) return
    try {
      const { a, b, c, d, e, f } = matrix.inverse()
      const { clientX, clientY } = event
      const x = a * clientX + c * clientY + e, y = b * clientX + d * clientY + f
      if (Number.isFinite(x) && Number.isFinite(y)) return [x, y]
    } catch {
      // A hidden or singular SVG has no usable inverse transform.
    }
  }

  function cancel(event) {
    if (!grip || event && grip.pointer !== event.pointerId) return
    const { pointer } = grip
    grip = null
    surface.removeAttribute('data-dragging')
    if (surface.hasPointerCapture?.(pointer)) surface.releasePointerCapture(pointer)
  }

  surface.addEventListener('pointerdown', event => {
    if (grip || event.button !== 0) return
    const target = event.target.closest(selector)
    const point = target && position(event)
    const vertex = point && start(target)
    if (!vertex) return
    const [id, x, y] = vertex
    const pointer = event.pointerId
    surface.setPointerCapture?.(pointer)
    grip = { id, pointer, dx: x - point[0], dy: y - point[1] }
    clearFrameMotion(surface)
    surface.setAttribute('data-dragging', '')
    event.preventDefault()
  })
  surface.addEventListener('pointermove', event => {
    if (grip?.pointer !== event.pointerId) return
    const point = position(event)
    if (point) move(grip.id, point[0] + grip.dx, point[1] + grip.dy)
  })
  for (const type of ['pointercancel', 'pointerup', 'lostpointercapture']) surface.addEventListener(type, cancel)
  return cancel
}
