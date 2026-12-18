import { linkedListScene, linearScene } from './scene-linear.js'
import { advancedSortScene, divideSortScene, sortSearchScene } from './scene-sort-search.js'
import { treeGraphScene } from './scene-tree-graph.js'
import { hashScene, probeScene } from './scene-hash.js'
import { avlScene, heapScene } from './scene-ordered.js'
import { weightedScene } from './scene-weighted.js'
import { redBlackScene, trieScene } from './scene-trie-red-black.js'
import { queueScene } from './scene-queue.js'
import { queueBackIndex } from '../algorithms/queueOperations.js'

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
  const chips = Array.from(container.querySelectorAll('text[data-status-chip]'), label => [
    label.previousElementSibling, label.getComputedTextLength?.(),
  ])
  for (const [background, width] of chips) {
    if (width > 0 && Number.isFinite(width)) background.setAttribute('width', String(Math.max(60, width + 28)))
  }
}

function renderCompactCells(container, step, advance) {
  const doc = container.ownerDocument
  const layout = doc.getElementById('lesson-cells').content.firstElementChild.cloneNode(true)
  const [cells, status, cellTemplate] = layout.children
  const prototype = cellTemplate.content.firstElementChild
  cellTemplate.remove()
  const queue = step.queue
  const front = queue?.size ? queue.front : null
  const rear = queue ? queueBackIndex(queue) : null
  const values = queue ? step.working : step.values
  const previous = advance && container.querySelectorAll('.r2-cell')
  if (advance) layout.dataset.fxFrame = ''
  for (const [index, value] of values.entries()) {
    const active = queue ? step.indices.includes(index) : index === step.currentIndex
    const found = queue ? active && index === rear && !step.reads && !!step.writes : index === step.foundIndex
    const empty = value === null
    const excluded = !queue && (index < step.left || index > step.right)
    const item = prototype.cloneNode(true)
    const [number, tile, marker, description] = item.children
    number.textContent = String(index)
    tile.textContent = empty ? '·' : String(value)
    tile.dataset.state = found ? 'found' : active ? 'active' : empty || excluded ? 'empty' : 'default'
    if (previous && (found || active) && previous[index]?.dataset.state !== tile.dataset.state) {
      tile.dataset.fxMark = ''
    }
    marker.textContent = queue
      ? [index === front && 'F', index === rear && 'R'].filter(Boolean).join(' / ')
      : active ? 'mid' : ''
    if (queue) {
      tile.dataset.index = String(index)
      tile.dataset.queueValue = empty ? 'trống' : String(value)
    }
    description.textContent = `Ô ${index}: ${empty ? 'trống' : value}${found ? ', kết quả' : active ? ', đang xét' : excluded ? ', ngoài khoảng' : ''}`
    cells.append(item)
  }
  const labels = queue
    ? [`Front = ${front ?? '–'}`, `Rear = ${rear ?? '–'}`, `Size ${queue.size} / ${queue.capacity}`]
    : [`Mục tiêu ${step.target}`, `left = ${step.left}`, `right = ${step.right}`]
  for (const label of labels) {
    const chip = doc.createElement('span')
    chip.textContent = label
    status.append(chip)
  }
  cells.hidden = !values.length
  container.replaceChildren(layout)
}

// Insert snapshot text using textContent rather than markup.
export function renderR2Scene(container, step, positions, advance) {
  if (step.kind === 'binary-search' || step.queue?.kind === 'circular-queue') {
    renderCompactCells(container, step, advance)
    return
  }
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
