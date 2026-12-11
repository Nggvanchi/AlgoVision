import { linearScene } from './scene-linear.js'
import { sortSearchScene } from './scene-sort-search.js'
import { treeGraphScene } from './scene-tree-graph.js'
import { hashScene } from './scene-hash.js'

import { createSvgElement } from '../svg-dom.js'
export function sceneForStep(step) {
  if (step.tree || step.graph) return treeGraphScene(step)
  if (step.table) return hashScene(step)
  if (step.array || step.kind.endsWith('-search')) return sortSearchScene(step)
  return linearScene(step)
}
// SVG text geometry is unavailable while a lesson is hidden or in a non-layout DOM.
// Keep the deterministic fallback until a visible browser can measure the actual font.
export function fitStatusChips(container) {
  for (const label of container.querySelectorAll('text[data-status-chip]')) {
    const measured = label.getComputedTextLength?.()
    if (!Number.isFinite(measured) || measured <= 0) continue
    label.previousElementSibling.setAttribute('width', String(Math.max(60, measured + 28)))
  }
}
// Insert snapshot text using textContent rather than markup.
export function renderR2Scene(container, step) {
  const doc = container.ownerDocument
  const { width, height, marks } = sceneForStep(step)
  const svg = createSvgElement(doc, 'svg', { viewBox: `0 0 ${width} ${height}`, width, height })
  if (width > 646 || height > 313) svg.setAttribute('data-oversized', '')
  svg.setAttribute('role', 'img')
  const labels = marks.filter(mark => mark.text !== undefined).map(mark => mark.text)
  svg.setAttribute('aria-label', `${step.message} Dữ liệu: ${labels.join(', ')}`)
  for (const mark of marks) {
    const el = createSvgElement(doc, mark.tag, mark.attrs)
    if (mark.text !== undefined) el.textContent = mark.text
    svg.append(el)
  }
  container.replaceChildren(svg)
  fitStatusChips(container)
}
