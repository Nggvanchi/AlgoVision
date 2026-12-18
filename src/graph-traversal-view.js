import { hasEdge, hasVertex, listVertices } from './structures/graph.js'
import { labelOf } from './algorithms/graphStep.js'

// Phần hiển thị dùng chung cho BFS và DFS: cạnh cây suy từ parentIds của bước đang hiển thị.
// File này KHÔNG import src/graph.js (graph.js import các file view) để tránh vòng import.

// Cạnh cây: (parent[w], w) khi cả hai đỉnh và cạnh đều có trong đồ thị của bước.
export function treeEdges(step) {
  const { graph } = step
  return Object.entries(step.parentIds ?? {})
    .filter(([childId, parentId]) => parentId !== null && hasVertex(graph, childId) && hasEdge(graph, parentId, childId))
    .map(([childId, parentId]) => ({ from: parentId, to: childId }))
}

// edge là cạnh của layout ({ from, to }); vô hướng khớp cả hai chiều, có hướng chỉ khớp chiều parent → con.
export function isTreeEdge(step, edge) {
  const { graph, parentIds } = step
  const matches = (from, to) => from != null && parentIds?.[to] === from &&
    hasVertex(graph, to) && hasEdge(graph, from, to)
  return matches(edge.from, edge.to) || (!graph.directed && matches(edge.to, edge.from))
}

export function createCellFactory(document) {
  return (tag, text, attributes = {}) => {
    const element = document.createElement(tag)
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value)
    element.textContent = text
    return element
  }
}

export function renderTraversalTable(table, step, caption, headings, valuesOf) {
  const document = table.ownerDocument
  const cell = createCellFactory(document)
  const { graph } = step
  const head = document.createElement('thead')
  const heading = document.createElement('tr')
  heading.append(...headings.map(text => cell('th', text, { scope: 'col' })))
  head.append(heading)

  const body = document.createElement('tbody')
  for (const { id, label } of listVertices(graph)) {
    const parent = step.parentIds?.[id]
    const parentLabel = parent != null && hasVertex(graph, parent) ? labelOf(graph, parent) : '—'
    const row = document.createElement('tr')
    row.dataset.id = id
    if (id === step.currentVertexId) row.classList.add('is-current')
    row.append(cell('th', label, { scope: 'row' }), ...valuesOf(id, parentLabel).map(text => cell('td', text)))
    body.append(row)
  }
  table.replaceChildren(cell('caption', caption), head, body)
}

export function idsOf(step, field) {
  const { graph } = step
  return (step[field] ?? []).filter((id) => hasVertex(graph, id))
}

export function labelsText(graph, ids) {
  return ids.map((id) => labelOf(graph, id)).join(', ')
}

export function renderTraversalOrder(listElement, step, field, classPrefix, ariaLabel) {
  const document = listElement.ownerDocument
  const { graph } = step
  const order = idsOf(step, field)

  listElement.replaceChildren()
  listElement.setAttribute('aria-label', `${ariaLabel}: ${order.length ? labelsText(graph, order) : 'chưa có'}.`)
  if (order.length === 0) {
    const item = document.createElement('li')
    item.className = `${classPrefix}-empty`
    item.textContent = '(chưa có)'
    listElement.appendChild(item)
    return
  }

  for (const id of order) {
    const item = document.createElement('li')
    const label = labelOf(graph, id)
    item.className = `${classPrefix}-item`
    item.dataset.id = id
    item.dataset.label = label
    if (id === step.currentVertexId) {
      item.classList.add('is-current')
      item.setAttribute('aria-current', 'true')
      appendMarker(item)
    }
    item.append(label)
    listElement.appendChild(item)
  }
}

export function formatTraversalResult(step, field) {
  if (!step.finished || step.result === null) return 'Chưa có'
  const order = idsOf(step, field)
  return `Tới được ${order.length}/${listVertices(step.graph).length} đỉnh: ${labelsText(step.graph, order)}`
}

export function appendMarker(parent) {
  const marker = parent.ownerDocument.createElement('span')
  marker.className = 'graph-entry-marker'
  marker.setAttribute('aria-hidden', 'true')
  marker.textContent = '▶'
  parent.appendChild(marker)
}
