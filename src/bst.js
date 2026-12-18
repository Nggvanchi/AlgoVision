import { fillText, showInputError as renderInputError } from './dom-helpers.js'
import { createSimulationController } from './simulation-controller.js'
import { renderPseudocode, highlightPseudocodeLine } from './pseudocode-view.js'
import { bindPauseOnViewChange, bindPlaybackControls, createStepTools } from './step-tools.js'
import { createSvgElement } from './svg-dom.js'
import { computeTreeLayout, TREE_LAYOUT } from './tree-layout.js'
import {
  buildTree,
  createTree,
  findNodeId,
  getHeight,
  getNodeCount,
  toInorderValues,
} from './structures/bst.js'
import { createBstStepFactory } from './algorithms/bstStep.js'
import { generateBstInsertSteps, bstInsertPseudocode } from './algorithms/bstInsert.js'
import { generateBstSearchSteps, bstSearchPseudocode } from './algorithms/bstSearch.js'
import { generateBstDeleteSteps, bstDeletePseudocode } from './algorithms/bstDelete.js'
import { generateBstTraversalSteps, bstTraversalPseudocode } from './algorithms/bstTraversal.js'
import { generateBstMinMaxSteps, bstMinMaxPseudocode } from './algorithms/bstMinMax.js'
import { generateBstHeightSteps, bstHeightPseudocode } from './algorithms/bstHeight.js'

// Giới hạn của giao diện (tầng cấu trúc chỉ yêu cầu số nguyên).
const MAX_NODES = 15
const MIN_VALUE = 1
const MAX_VALUE = 99

const BALANCED_PRESET = [50, 30, 70, 20, 40, 60, 80]
const DEGENERATE_PRESET = Array.from({ length: MAX_NODES }, (_, index) => index + 1)

const IDLE_MESSAGE = 'Chọn thao tác rồi bấm Thực hiện.'
const RESET_NOTE =
  'Đã tua minh họa về bước đầu. Cây hiện tại vẫn gồm kết quả thao tác trước; thao tác tiếp theo sẽ chạy trên cây đó.'

// Big-O phải khớp generator (xem tests/bst-complexity.test.js).
// Thao tác đi trên một đường từ gốc xuống: O(h), cài bằng vòng lặp nên bộ nhớ phụ O(1).
const PATH_COMPLEXITY = {
  tag: 'O(h)',
  best: 'O(1)',
  balanced: 'O(log n)',
  degenerate: 'O(n)',
  space: 'O(1)',
  spaceNote: 'Cài bằng vòng lặp, chỉ giữ vài biến con trỏ.',
}

// Thao tác phải thăm mọi nút: O(n) với mọi hình dạng cây; đệ quy tốn ngăn xếp O(h).
const FULL_COMPLEXITY = {
  tag: 'O(n)',
  best: 'O(n)',
  balanced: 'O(n)',
  degenerate: 'O(n)',
  space: 'O(h)',
  bestNote: 'Phải thăm mọi nút dù cây có hình dạng nào.',
  spaceNote: 'Ngăn xếp đệ quy sâu bằng chiều cao cây, tức O(n) khi cây suy biến.',
}

const unsortedTraversal = 'Dãy kết quả không bảo đảm tăng dần; đệ quy tốn ngăn xếp O(h+1).'
const TRAVERSAL_LEARNING = {
  inorder: {
    description:
      'Thăm cây con trái, rồi tới nút, rồi cây con phải. Với BST, Inorder luôn cho dãy giá trị tăng dần.',
    advantages:
      'Với cây hợp lệ, xuất dãy tăng nghiêm ngặt bằng duyệt lõi O(n); output cần O(n).',
    disadvantages:
      'Cài bằng đệ quy nên tốn ngăn xếp O(h); cây suy biến rất sâu có thể làm tràn ngăn xếp với dữ liệu lớn.',
  },
  preorder: {
    description:
      'Thăm gốc → trái → phải. Với BST khóa phân biệt, chèn lại dãy này khôi phục hình dạng và giá trị, không bảo đảm ID cũ.',
    advantages: 'Phù hợp để sao chép hoặc lưu lại cấu trúc cây.',
    disadvantages: unsortedTraversal,
  },
  postorder: {
    description:
      'Thăm cây con trái, cây con phải, rồi mới tới nút. Nút cha luôn được xử lý sau tất cả các con của nó.',
    advantages:
      'Phù hợp khi phải xử lý con trước cha: giải phóng cả cây, tính chiều cao hay kích thước của từng cây con.',
    disadvantages: unsortedTraversal,
  },
}

const traversal = (order) => ({
  name: order[0].toUpperCase() + order.slice(1),
  needsValue: false,
  complexity: FULL_COMPLEXITY,
  learning: TRAVERSAL_LEARNING[order],
  pseudocode: bstTraversalPseudocode[order],
  generate: (tree) => generateBstTraversalSteps(tree, order),
  formatResult: (step) => `Đã thăm ${step.output.length} nút`,
})

function minMax(kind) {
  const min = kind === 'min'
  const side = min ? 'trái' : 'phải'
  return {
    name: min ? 'Min' : 'Max',
    needsValue: false,
    complexity: { ...PATH_COMPLEXITY, bestNote: `Gốc không có con ${side}.` },
    learning: {
      description: `Giá trị ${min ? 'nhỏ' : 'lớn'} nhất nằm ở nút ${side} cùng: từ gốc đi sang ${side} mãi tới khi không còn con ${side}. Chỉ đi theo con trỏ, không cần so sánh khóa.`,
      advantages: 'Chỉ đi trên một đường, không phải xét toàn bộ phần tử như trên mảng chưa sắp xếp.',
      disadvantages: `Cây lệch ${side} (${min ? 'chèn dãy giảm dần' : 'như cây suy biến 1…15'}) buộc phải đi qua cả n nút.`,
    },
    pseudocode: bstMinMaxPseudocode[kind],
    generate: tree => generateBstMinMaxSteps(tree, kind),
    formatResult: step => step.result === null ? 'Cây rỗng' : String(step.result),
  }
}

export const bstOperations = {
  insert: {
    name: 'Insert',
    needsValue: true,
    complexity: { ...PATH_COMPLEXITY, bestNote: 'Cây rỗng, gốc trùng x, hoặc nhánh cần đi của gốc đang trống.' },
    learning: {
      description:
        'Đi trái nếu x nhỏ hơn, đi phải nếu lớn hơn; gặp null thì chèn, gặp khóa bằng thì bỏ qua. Chèn mới ở độ sâu d có C=d; gặp khóa trùng ở độ sâu d có C=d+1.',
      advantages:
        'Không phải dịch chuyển phần tử như chèn vào mảng đã sắp xếp; cây luôn giữ thứ tự nên Inorder cho dãy tăng dần.',
      disadvantages:
        'Thứ tự chèn quyết định hình dạng cây: chèn dãy đã sắp xếp tạo cây suy biến và mỗi lần chèn tốn O(n). BST thường không tự cân bằng (AVL, Red-Black thì có).',
    },
    pseudocode: bstInsertPseudocode,
    generate: generateBstInsertSteps,
    formatResult: (step) => (step.result === 'inserted'
      ? `Đã chèn ${step.value}`
      : `${step.value} đã tồn tại`),
  },
  search: {
    name: 'Search',
    needsValue: true,
    complexity: { ...PATH_COMPLEXITY, bestNote: 'Giá trị cần tìm nằm ngay ở gốc.' },
    learning: {
      description:
        'Mỗi lần so sánh loại bỏ cả một cây con: bằng thì tìm thấy, nhỏ hơn đi trái, lớn hơn đi phải. Đi tới chỗ trống (null) nghĩa là cây không có x.',
      advantages:
        'Khi cây cân bằng, đường tìm dài O(log n); BST hiện tại không tự cân bằng.',
      disadvantages: 'Trên cây suy biến, tìm kiếm trở thành duyệt tuần tự O(n).',
    },
    pseudocode: bstSearchPseudocode,
    generate: generateBstSearchSteps,
    formatResult: (step) => (step.result === 'found'
      ? `Tìm thấy ${step.value}`
      : `Không tìm thấy ${step.value}`),
  },
  delete: {
    name: 'Delete',
    needsValue: true,
    complexity: { ...PATH_COMPLEXITY, bestNote: 'x nằm ở gốc và gốc có tối đa một con.' },
    learning: {
      description:
        'Tìm z rồi xử lý: lá thì gỡ; một con thì nối con lên; hai con thì chép giá trị nhỏ nhất cây con phải vào z, giữ ID z rồi gỡ ID successor. Bước chép tạm trùng giá trị; cây cuối mới khôi phục thứ tự nghiêm ngặt.',
      advantages: 'Giữ đúng tính chất BST mà chỉ thay đổi cấu trúc quanh một đường từ gốc xuống.',
      disadvantages:
        'Đi tìm successor không tăng C; O(h) chỉ tính đường đi, chưa gồm copy cây và trace.',
    },
    pseudocode: bstDeletePseudocode,
    generate: generateBstDeleteSteps,
    formatResult: (step) => (step.result === 'deleted'
      ? `Đã xóa ${step.value}`
      : `Không tìm thấy ${step.value}`),
  },
  inorder: traversal('inorder'),
  preorder: traversal('preorder'),
  postorder: traversal('postorder'),
  min: minMax('min'),
  max: minMax('max'),
  height: {
    name: 'Height',
    needsValue: false,
    complexity: FULL_COMPLEXITY,
    learning: {
      description:
        'Chiều cao là số cạnh trên đường dài nhất từ gốc xuống lá. Quy ước: cây rỗng là −1, cây một nút là 0. Tính theo hậu tự: biết chiều cao hai con thì chiều cao nút = 1 + max(trái, phải).',
      advantages: 'Cho biết độ dài đường đi dài nhất; không phải tổng chi phí mô phỏng.',
      disadvantages:
        'Phải thăm mọi nút nên tốn O(n); nếu cần dùng thường xuyên thì nên lưu sẵn chiều cao trong mỗi nút (như cây AVL).',
    },
    pseudocode: bstHeightPseudocode,
    generate: generateBstHeightSteps,
    formatResult: (step) => String(step.result),
  },
}

const TRAVERSAL_OPERATIONS = new Set(['inorder', 'preorder', 'postorder'])

// Vẽ cây của một bước vào SVG. Id không có trong tree.nodes (nếu có) bị bỏ qua, không tô.
export function renderBstTree(svg, step) {
  const document = svg.ownerDocument
  const { tree } = step
  const exists = (id) => id !== null && id !== undefined && Object.hasOwn(tree.nodes, id)
  const pathIds = new Set((step.pathIds ?? []).filter(exists))
  const { positions, width, height } = computeTreeLayout(tree)
  const radius = TREE_LAYOUT.NODE_RADIUS

  svg.replaceChildren()
  svg.setAttribute('width', String(width))
  svg.setAttribute('height', String(height))
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`)

  const isOnPath = (id) => pathIds.has(id) || id === step.currentId

  for (const node of Object.values(tree.nodes)) {
    for (const childId of [node.left, node.right]) {
      if (!exists(childId)) continue

      const edge = createSvgElement(document, 'line', {
        x1: positions[node.id].x,
        y1: positions[node.id].y,
        x2: positions[childId].x,
        y2: positions[childId].y,
        class: 'bst-edge',
      })

      if (pathIds.has(node.id) && isOnPath(childId)) {
        edge.classList.add('is-path')
      }

      svg.appendChild(edge)
    }
  }

  for (const node of Object.values(tree.nodes)) {
    const { x, y } = positions[node.id]
    const group = createSvgElement(document, 'g', {
      class: 'bst-node',
      transform: `translate(${x} ${y})`,
      'data-id': node.id,
      'data-value': node.value,
    })

    if (pathIds.has(node.id)) group.classList.add('is-path')
    if (node.id === step.currentId) group.classList.add('is-current')
    if (node.id === step.successorId) group.classList.add('is-successor')

    if (node.id === step.foundId) {
      group.classList.add('is-found')
      group.appendChild(createSvgElement(document, 'circle', { r: radius + 4, class: 'bst-node-ring' }))
    }

    group.appendChild(createSvgElement(document, 'circle', { r: radius, class: 'bst-node-circle' }))

    const label = createSvgElement(document, 'text', { class: 'bst-node-label', 'text-anchor': 'middle', dy: '0.35em' })
    label.textContent = String(node.value)
    group.appendChild(label)

    if (Object.hasOwn(step.heights ?? {}, node.id)) {
      const heightLabel = createSvgElement(document, 'text', {
        class: 'bst-node-height',
        'text-anchor': 'middle',
        y: radius + 12,
      })
      heightLabel.textContent = `h=${step.heights[node.id]}`
      group.appendChild(heightLabel)
    }

    svg.appendChild(group)
  }

  return { positions, width, height }
}

export function initBst(document, options = {}) {
  const $ = id => document.getElementById('bst-' + id)

  const section = $('section')
  const operationSelect = $('operation')
  const valueInput = $('value')
  const applyButton = $('apply')
  const inputError = $('input-error')
  const balancedButton = $('preset-balanced')
  const degenerateButton = $('preset-degenerate')
  const clearButton = $('clear')
  const stepToolsRoot = document.querySelector('#bst-section [data-step-tools]')
  const treeFrame = $('tree-frame')
  const treeSvg = $('tree')
  const emptyMessage = $('empty')
  const outputRow = $('output-row')
  const outputValue = $('output')
  const resetButton = $('reset')
  const previousButton = $('previous')
  const nextButton = $('next')
  const runButton = $('run')
  const pauseButton = $('pause')
  const message = $('message')
  const status = $('status')
  const nodeCount = $('node-count')
  const heightValue = $('height')
  const currentValue = $('current-value')
  const comparisons = $('comparisons')
  const resultValue = $('result')
  const pseudocodeTitle = $('pseudocode-title')
  const pseudocodeCode = $('pseudocode')
  const complexityTag = $('complexity')
  const complexityTitle = $('complexity-title')
  const complexityCells = {
    best: $('complexity-best'),
    balanced: $('complexity-balanced'),
    degenerate: $('complexity-degenerate'),
    space: $('complexity-space'),
    bestNote: $('complexity-best-note'),
    spaceNote: $('complexity-space-note'),
  }
  const learningCells = {
    description: $('learning-description'),
    advantages: $('learning-advantages'),
    disadvantages: $('learning-disadvantages'),
  }

  const requiredElements = [
    stepToolsRoot, section, operationSelect, valueInput, applyButton, treeSvg,
    resetButton, previousButton, nextButton, runButton, pauseButton, message,
  ]

  if (requiredElements.some((element) => !element)) {
    console.error('Không thể khởi tạo BST: thiếu phần tử HTML cần thiết.')
    return
  }

  // Cây đã chốt: kết quả của thao tác gần nhất, được chốt ngay khi sinh bước.
  let committedTree = buildTree(BALANCED_PRESET)
  let idleMessage = IDLE_MESSAGE
  let renderedOperation = null


  const simulation = createSimulationController({
    getDelay: () => stepTools.getDelay(),
    onChange: render,
    scheduler: options.scheduler,
  })
  const stepTools = createStepTools(stepToolsRoot, simulation)

  function getSelectedOperation() {
    return bstOperations[operationSelect.value] ? operationSelect.value : 'insert'
  }

  function createIdleStep() {
    return createBstStepFactory(getSelectedOperation(), null)({
      tree: committedTree,
      message: idleMessage,
    })
  }

  // Mã giả, Big-O và lý thuyết chỉ vẽ lại khi đổi thao tác; mỗi bước chỉ đổi dòng được tô.
  function renderOperationInfo(operationName, line) {
    if (renderedOperation !== operationName) {
      const operation = bstOperations[operationName]

      renderPseudocode(pseudocodeCode, operation.pseudocode)
      if (pseudocodeTitle) pseudocodeTitle.textContent = `Mã giả: ${operation.name}`
      if (complexityTag) complexityTag.textContent = operation.complexity.tag
      if (complexityTitle) complexityTitle.textContent = operation.name.toUpperCase()
      fillText(complexityCells, operation.complexity)
      fillText(learningCells, operation.learning)
      renderedOperation = operationName
    }

    highlightPseudocodeLine(pseudocodeCode, line)
  }

  function renderTree(step) {
    const n = getNodeCount(step.tree)
    const h = getHeight(step.tree)
    const { positions } = renderBstTree(treeSvg, step)

    if (emptyMessage) emptyMessage.hidden = n > 0
    if (nodeCount) nodeCount.textContent = String(n)
    if (heightValue) heightValue.textContent = String(h)

    treeSvg.setAttribute(
      'aria-label',
      n === 0
        ? 'Cây BST rỗng: 0 nút, chiều cao -1.'
        : `Cây BST ${n} nút, chiều cao ${h}. Inorder: ${toInorderValues(step.tree).join(', ')}.`,
    )

    // Cây rộng hơn khung thì cuộn ngang để nút đang xét nằm giữa khung.
    const focus = positions[step.currentId]
    if (focus && treeFrame && treeFrame.scrollWidth > treeFrame.clientWidth) {
      treeFrame.scrollLeft = Math.max(0, focus.x - treeFrame.clientWidth / 2)
    }
  }

  function renderStats(step) {
    const operation = bstOperations[step.operation]
    const current = step.tree.nodes[step.currentId]

    if (currentValue) currentValue.textContent = current ? String(current.value) : '—'
    if (comparisons) comparisons.textContent = String(step.comparisons)
    if (resultValue) resultValue.textContent = step.finished ? operation.formatResult(step) : 'Chưa có'

    const isTraversal = TRAVERSAL_OPERATIONS.has(step.operation)
    if (outputRow) outputRow.hidden = !isTraversal
    if (outputValue) outputValue.textContent = step.output.length > 0 ? step.output.join(', ') : '—'
  }

  function renderControls({ stepCount, controls }) {
    renderPlaybackControls(stepCount, controls)
    valueInput.disabled = controls.pause || !bstOperations[getSelectedOperation()].needsValue
  }

  function render(snapshot) {
    stepTools.sync(snapshot)
    const step = snapshot.step ?? createIdleStep()

    renderTree(step)
    renderStats(step)
    renderOperationInfo(step.operation, step.pseudocodeLine)
    if (message.textContent !== step.message) message.textContent = step.message
    renderControls(snapshot)
  }

  const showInputError = text => renderInputError(inputError, text, valueInput)

  function clearStatus() {
    if (status) status.textContent = ''
  }

  // Trả về giá trị hợp lệ hoặc null (đã báo lỗi).
  function readValue(operation) {
    const raw = valueInput.value.trim()
    const value = Number(raw)

    if (raw === '' || !Number.isInteger(value) || value < MIN_VALUE || value > MAX_VALUE) {
      showInputError(`Giá trị phải là số nguyên từ ${MIN_VALUE} đến ${MAX_VALUE}.`)
      return null
    }

    // Kiểm tra trùng trước: giá trị đã có thì vẫn minh họa (kết quả "đã tồn tại") dù cây đầy.
    const isNewValue = findNodeId(committedTree, value) === null
    if (operation === 'insert' && isNewValue && getNodeCount(committedTree) >= MAX_NODES) {
      showInputError(`Cây đã đủ ${MAX_NODES} nút: hãy xóa bớt trước khi chèn giá trị mới.`)
      return null
    }

    return value
  }

  function applyOperation() {
    if (simulation.getSnapshot().state === 'running') return

    const operationName = getSelectedOperation()
    const operation = bstOperations[operationName]
    let value = null

    if (operation.needsValue) {
      value = readValue(operationName)
      if (value === null) return
    }

    showInputError('')
    clearStatus()

    const steps = operation.generate(committedTree, value)
    committedTree = steps.at(-1).tree
    simulation.load(steps)
  }

  function loadTree(tree, text) {
    committedTree = tree
    idleMessage = text
    showInputError('')
    clearStatus()
    simulation.load([])
  }

  function resetIllustration() {
    const hasSteps = simulation.getSnapshot().stepCount > 0
    simulation.reset()

    if (hasSteps && status) {
      status.textContent = RESET_NOTE
    }
  }

  applyButton.addEventListener('click', applyOperation)
  const lockedInputs = [applyButton, operationSelect, balancedButton, degenerateButton, clearButton]
  const renderPlaybackControls = bindPlaybackControls(nextButton, previousButton, runButton, pauseButton, simulation, lockedInputs)
  resetButton.addEventListener('click', resetIllustration)

  // Đổi thao tác thì bỏ minh họa cũ (cây đã chốt không mất), hiển thị mã giả của thao tác mới.
  operationSelect.addEventListener('change', () => {
    idleMessage = IDLE_MESSAGE
    showInputError('')
    clearStatus()
    simulation.load([])
  })

  balancedButton?.addEventListener('click', () => {
    loadTree(buildTree(BALANCED_PRESET), 'Đã nạp cây mẫu cân bằng 7 nút (h = 2).')
  })

  degenerateButton?.addEventListener('click', () => {
    loadTree(
      buildTree(DEGENERATE_PRESET),
      'Đã nạp cây suy biến: chèn 1, 2, …, 15 theo thứ tự tăng dần nên mọi nút chỉ có con phải (h = n − 1 = 14).',
    )
  })

  clearButton?.addEventListener('click', () => {
    loadTree(createTree(), 'Đã xóa toàn bộ cây. Hãy chèn giá trị đầu tiên.')
  })

  bindPauseOnViewChange(document, treeSvg, simulation)

  render(simulation.getSnapshot())
}
