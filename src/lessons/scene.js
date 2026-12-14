import { linkedListScene, linearScene } from './scene-linear.js'
import { advancedSortScene, divideSortScene, sortSearchScene } from './scene-sort-search.js'
import { treeGraphScene } from './scene-tree-graph.js'
import { hashScene, probeScene } from './scene-hash.js'
import { avlScene, heapScene } from './scene-ordered.js'
import { weightedScene } from './scene-weighted.js'
import { redBlackScene, trieScene } from './scene-trie-red-black.js'
import { queueScene } from './scene-queue.js'

import { animateScene } from '../motion.js'
import { createSvgElement } from '../svg-dom.js'
export function sceneForStep(step, positions) {
  if (step.weightedGraph) return weightedScene(step, positions)
  if (step.avl) return avlScene(step)
  if (step.trie) return trieScene(step)
  if (step.redBlack) return redBlackScene(step)
  if (step.kind === 'binary-heap' || step.kind === 'heap-sort') return heapScene(step)
  if (step.tree || step.graph) return treeGraphScene(step)
  if (step.expansion) return probeScene(step)
  if (step.table) return hashScene(step)
  if (step.list) return linkedListScene(step)
  if (step.queue?.slots) return queueScene(step)
  if (step.advancedSort) return advancedSortScene(step)
  if (step.placed) return divideSortScene(step)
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
export function renderR2Scene(container, step, positions, advance) {
  const doc = container.ownerDocument
  const { width, height, marks } = sceneForStep(step, positions)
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
  if (advance) animateScene(container.firstElementChild, svg, step)
  container.replaceChildren(svg)
  fitStatusChips(container)
}
