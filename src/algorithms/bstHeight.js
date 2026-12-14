import { createBstStepFactory } from './bstStep.js'

// Sinh các bước tính chiều cao theo số cạnh (cây rỗng = -1, một nút = 0).
// Theo thứ tự hậu tự: mỗi nút có một bước ở dòng 3 khi đã biết chiều cao của cả hai con.
export const bstHeightPseudocode = [
  'height(node):',
  '    if node == null: return -1',
  '    return 1 + max(height(node.left), height(node.right))',
]

const LINE = {
  EMPTY: 2,
  COMBINE: 3,
}

// The optional observer adds call and null-base steps for the recursion lesson.
// For n nodes this trace has one start, n calls, n+1 null leaves and n returns.
export function generateBstHeightSteps(tree, observe) {
  const createStep = createBstStepFactory('height', null)
  const steps = [createStep({ tree, message: 'Bắt đầu tính chiều cao (số cạnh trên đường dài nhất từ gốc xuống lá).' })]

  if (tree.rootId === null) {
    observe?.(steps.length, 'call', null)
    observe?.(steps.length, 'base')
    observe?.(steps.length, 'return', -1)
    steps.push(createStep({
      tree,
      pseudocodeLine: LINE.EMPTY,
      finished: true,
      result: -1,
      message: 'Cây rỗng có chiều cao -1.',
    }))

    return steps
  }

  const heights = {}
  const computedIds = []

  const measure = (nodeId) => {
    const node = tree.nodes[nodeId]
    if (observe) observe(steps.length, 'call', node?.value ?? null)
    if (nodeId === null) {
      if (observe) {
        observe(steps.length, 'base')
        observe(steps.length, 'return', -1)
        steps.push(createStep({ tree, pseudocodeLine: LINE.EMPTY, message: 'Nút rỗng trả chiều cao −1.' }))
      }
      return -1
    }
    if (observe) steps.push(createStep({ tree, currentId: nodeId, pseudocodeLine: 1,
      message: `Gọi height(${node.value}) để tính chiều cao của cây con.` }))

    const leftHeight = measure(node.left)
    const rightHeight = measure(node.right)
    const nodeHeight = 1 + Math.max(leftHeight, rightHeight)

    heights[nodeId] = nodeHeight
    computedIds.push(nodeId)

    steps.push(createStep({
      tree,
      currentId: nodeId,
      pathIds: [...computedIds],
      heights: { ...heights },
      pseudocodeLine: LINE.COMBINE,
      message: `Chiều cao của ${node.value} = 1 + max(${leftHeight}, ${rightHeight}) = ${nodeHeight}.`,
    }))

    observe?.(steps.length - 1, 'return', nodeHeight)
    return nodeHeight
  }

  const treeHeight = measure(tree.rootId)
  const last = steps.at(-1)
  last.finished = true
  last.result = treeHeight
  last.message = `${last.message} Chiều cao của cây là ${treeHeight}.`

  return steps
}
