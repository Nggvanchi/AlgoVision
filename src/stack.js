import { pushStackElement, popStackElement, peekStackElement } from './structures/stack.js'
import { mountLinearView } from './linear-view.js'

export function initStack(document = window.document) {
  const getStack = mountLinearView(document, 'stack', [pushStackElement, popStackElement, peekStackElement], ['push', 'pop', 'peek'], [[true, 'top']])
  return { getStack }
}
