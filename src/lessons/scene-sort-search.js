import { colors, rect, text, chip, cell } from './scene-linear.js'

export function sortSearchScene(step) {
  const marks = []
  if (step.array) {
    const baseline = 205
    for (const [index, value] of step.array.entries()) {
      const state = step.swapped.includes(index) ? 'swap' : step.comparing.includes(index) ? 'active' : step.sortedIndices.includes(index) ? 'found' : 'default'
      const [fill, stroke, fg] = colors[state]
      const height = Math.max(25, value * 2.3), x = 46 + 69 * index
      marks.push(rect(x, baseline - height, 49, height, fill, stroke, 5, { 'data-index': index, 'data-state': state, 'stroke-width': 2 }), text(x + 24.5, baseline - 12, value, 20, fg, 'middle', 700), text(x + 24, 227, index, 13))
    }
    const label = step.key != null && step.kind === 'insertion-sort' ? `Khóa giữ riêng   ${step.key}` : step.kind === 'selection-sort' && step.pseudocodeLine === 5 ? `MIN   ${step.array[step.comparing[1]]}` : `So sánh   ${step.comparisons}      Đổi chỗ   ${step.swaps}`
    marks.push(...chip(label, 248))
  } else {
    const binary = step.kind === 'binary-search'
    for (const [index, value] of step.values.entries()) {
      const state = index === step.foundIndex ? 'found' : index === step.currentIndex ? 'active' : binary ? index < step.left || index > step.right ? 'empty' : 'default' : index < step.index ? 'read' : 'default'
      const x = 41.5 + 70.125 * index
      marks.push(text(x + 31.5625, 111, index, 13), ...cell(x, 124, 63.125, 59, value, state, { 'data-index': index, 'data-state': state, 'stroke-width': state === 'active' || state === 'found' ? 2 : 1 }))
    }
    marks.push(...chip(`Mục tiêu   ${step.target}${binary ? `      left = ${step.left}     right = ${step.right}` : ''}`))
  }
  return { width: 646, height: 313, marks }
}
