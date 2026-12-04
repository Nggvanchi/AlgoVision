const SVG_NS = 'http://www.w3.org/2000/svg'

export function createSvgElement(document, name, attributes = {}) {
  const element = document.createElementNS(SVG_NS, name)

  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, String(value))
  }

  return element
}

export function appendText(document, parent, attributes, text) {
  const element = createSvgElement(document, 'text', attributes)
  element.textContent = text
  parent.appendChild(element)
  return element
}
