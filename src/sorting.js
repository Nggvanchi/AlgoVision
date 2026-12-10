
import { generateBubbleSortSteps, bubbleSortPseudocode } from './algorithms/bubbleSort.js'
import { generateSelectionSortSteps, selectionSortPseudocode } from './algorithms/selectionSort.js'
import { generateInsertionSortSteps, insertionSortPseudocode } from './algorithms/insertionSort.js'
import { createSimulationController } from './simulation-controller.js'
import { renderPseudocode, highlightPseudocodeLine } from './pseudocode-view.js'
import { getBarStateClasses } from './sorting-bar-state.js'
import { bindPauseOnViewChange, createStepTools, createPlaybackToggle, getRunLabel } from './step-tools.js'

export function initSorting(options = {}) {
  const arrayBars = document.querySelector('#array-bars')
  const arraySize = document.querySelector('#array-size')
  const arrayCount = document.querySelector('#array-count')
  const visualizerTitle = document.querySelector('#visualizer-title')
  const visualizerDescription = document.querySelector('#visualizer-description')

  const runButton = document.querySelector('#run-sort')
  const pauseButton = document.querySelector('#pause-sort')
  const stepButton = document.querySelector('#step-sort')
  const resetButton = document.querySelector('#reset-sort')
  const previousButton = document.querySelector('#previous-step')
  const stepToolsRoot = document.querySelector('#sorting-section [data-step-tools]')
  const startButton = document.querySelector('#start-button')

  const comparisonCount = document.querySelector('#comparison-count')
  const swapCount = document.querySelector('#swap-count')
  const shiftCount = document.querySelector('#shift-count')
  const stepCount = document.querySelector('#step-count')
  const simulationMessage = document.querySelector('#simulation-message')
  // Nhãn chỉ dành cho Insertion Sort nên không nằm trong requiredElements:
  // thiếu nhãn không được làm hỏng Bubble và Selection (renderInsertionKey bỏ qua khi null).
  const insertionKeyLabel = document.querySelector('#insertion-key')
  const insertionKeyValue = document.querySelector('#insertion-key-value')
  // Chú giải trạng thái cột: mỗi mục khai báo thuật toán dùng nó trong data-algorithms (như chú giải Tìm kiếm).
  const sortLegendItems = document.querySelectorAll('#sort-legend [data-algorithms]')

  const algorithmCards = document.querySelectorAll('.algorithm-card[data-algorithm]')
  // Searching cũng có bảng Big-O cùng class: chỉ tìm trong section của Sorting.
  const sortingSection = arrayBars?.closest('.visualizer-section') ?? document
  const complexityTitle = sortingSection.querySelector('.complexity-heading span')
  const complexityCards = sortingSection.querySelectorAll('.complexity-card strong')
  
  const learningDescription = document.querySelector('#learning-description')
  const learningPseudocode = document.querySelector('#learning-pseudocode')
  const learningAdvantages = document.querySelector('#learning-advantages')
  const learningDisadvantages = document.querySelector('#learning-disadvantages')


  const requiredElements = [
    arrayBars,
    arraySize,
    arrayCount,
    visualizerTitle,
    visualizerDescription,
    runButton,
    pauseButton,
    stepButton,
    resetButton,
    previousButton,
    stepToolsRoot,
    comparisonCount,
    swapCount,
    shiftCount,
    stepCount,
    simulationMessage,
    startButton,
    complexityTitle,
    learningDescription,
    learningPseudocode,
    learningAdvantages,
    learningDisadvantages,
  ]

  if (requiredElements.some((element) => !element)) {
    console.error('Không thể khởi tạo mô phỏng sắp xếp: thiếu phần tử HTML.')
    return
  }

  const algorithmConfig = {
    bubble: {
      name: 'Bubble Sort',
      generateSteps: generateBubbleSortSteps,
      description: 'So sánh các phần tử liền kề và đổi chỗ khi cần thiết.',
      best: 'O(n)',
      average: 'O(n²)',
      worst: 'O(n²)',
      space: 'O(1)',
      learningDescription:
        'Mảng số hữu hạn, so sánh nhất quán. Duyệt cặp kề từ trái sang phải, swap khi trái > phải. Bất biến cuối lượt: hậu tố đã đúng vị trí, mọi phần tử tiền tố ≤ mọi phần tử hậu tố; ban đầu hậu tố rỗng, mỗi lượt thêm một phần tử lớn nhất. Minh họa: [5,2,4,1] → [2,4,1,5] → [2,1,4,5] → [1,2,4,5].',
      pseudocode: bubbleSortPseudocode,
      advantages:
        'Cờ swapped đặt lại mỗi lượt; không swap thì đoạn còn lại không giảm, dừng sớm. Với n ≥ 2: tốt nhất O(n) khi đã sắp xếp, xấu nhất O(n²) theo số so sánh. Swap kề chỉ khi > hỗ trợ ổn định lõi; chưa kiểm định danh phần tử.',
      disadvantages:
        'Lõi O(1) phụ; copy O(n), S snapshot: trace O(n·S). n≥2, hoán vị ngẫu nhiên đều các giá trị phân biệt: trung bình Θ(n²). Các claim này đã được owner nghiệm thu.',
    },

    selection: {
      name: 'Selection Sort',
      generateSteps: generateSelectionSortSteps,
      description: 'Tìm phần tử nhỏ nhất trong đoạn chưa sắp xếp.',
      best: 'O(n²)',
      average: 'O(n²)',
      worst: 'O(n²)',
      space: 'O(1)',
      learningDescription:
        'Tiền tố tăng dần, đúng vị trí, không lớn hơn hậu tố; ban đầu rỗng. Mỗi lượt minIndex = i, cập nhật khi gặp số nhỏ hơn; swap nếu minIndex ≠ i. Minh họa: [4,3,2,1] → [1,3,2,4] → [1,2,3,4] → [1,2,3,4].',
      pseudocode: selectionSortPseudocode,
      advantages:
        'n ≥ 2: n(n−1)/2 so sánh, tốt nhất và xấu nhất Θ(n²); swaps ≤ n−1.',
      disadvantages:
        'Lõi O(1) phụ; copy O(n), S snapshot: trace O(n·S). Swap không kề có thể phá ổn định; chưa kiểm định danh. n≥2, C cố định: trung bình Θ(n²) với mọi phân phối hợp lệ. Các claim này đã được owner nghiệm thu.',
    },

    insertion: {
      name: 'Insertion Sort',
      generateSteps: generateInsertionSortSteps,
      description: 'Chèn từng phần tử vào vị trí phù hợp trong đoạn đã sắp xếp.',
      best: 'O(n)',
      average: 'O(n²)',
      worst: 'O(n²)',
      space: 'O(1)',
      learningDescription:
        'Với số hữu hạn, so sánh nhất quán: đầu mỗi lượt, tiền tố đã không giảm. Giữ riêng key, chỉ dời phần tử > key sang phải rồi chèn key. Snapshot giữa lượt có thể chứa bản sao tạm. Minh họa: [3,1,2] → [1,3,2] → [1,2,3].',
      pseudocode: insertionSortPseudocode,
      advantages:
        'Lõi, n≥2: tốt nhất Θ(n) khi đã không giảm, xấu nhất Θ(n²); trung bình Θ(n²) với hoán vị ngẫu nhiên đều các giá trị phân biệt. Chỉ dời khi > key giữ ổn định lõi; chưa kiểm định danh.',
      disadvantages:
        'I₀: số nghịch thế ban đầu; H: shifts, C: comparisons, W: swaps. n≥1: H=I₀, W=0, I₀≤C≤I₀+n−1. Lõi O(1) phụ; copy O(n), S snapshot: trace O(n·S). Các claim này đã được owner nghiệm thu.',
    },
  }

  const syncToggle = createPlaybackToggle(runButton, pauseButton, stepButton)
  const stepTools = createStepTools(stepToolsRoot, { seek: (index) => simulation.seek(index) })

  let numbers = []
  let selectedAlgorithm = 'bubble'

  const simulation = createSimulationController({
    getDelay: stepTools.getDelay, // đọc tốc độ ở mỗi tick nên đổi tốc độ không cần tạo lại timer
    onChange: renderSimulation,
    scheduler: options.scheduler,
  })

  function generateArray(size) {
    const result = []

    for (let i = 0; i < size; i++) {
      result.push(Math.floor(Math.random() * 91) + 10)
    }

    return result
  }

  let renderedStepIndex = -1

  function renderBars(currentStep) {
    arrayBars.innerHTML = ''

    currentStep.array.forEach((number, index) => {
      const bar = document.createElement('div')
      const value = document.createElement('span')

      bar.className = 'array-bar'
      bar.style.height = `${number}%`
      bar.dataset.index = index
      bar.classList.add(...getBarStateClasses(currentStep, index))

      value.className = 'bar-value'
      value.textContent = number

      const label = document.createElement('span')
      label.className = 'bar-index'
      label.textContent = String(index)
      bar.append(value, label)
      arrayBars.appendChild(bar)
    })
  }

  function animateBars([first, second]) {
    if (second === undefined || document.documentElement.hasAttribute('data-motion')) return
    if (!document.defaultView.matchMedia('(prefers-reduced-motion: no-preference)').matches) return

    const left = arrayBars.children[first]
    const right = arrayBars.children[second]
    if (typeof left.animate !== 'function') return

    const shift = right.getBoundingClientRect().left - left.getBoundingClientRect().left
    if (!shift) return
    const options = { duration: 240, easing: 'ease-out' }
    left.animate([{ transform: `translateX(${shift}px)` }, { transform: 'none' }], options)
    right.animate([{ transform: `translateX(${-shift}px)` }, { transform: 'none' }], options)
  }

  // Chỉ bước của Insertion Sort có trường key (null ở bước đầu và bước cuối), nên trạng thái nhãn suy ra
  // hoàn toàn từ bước đang hiển thị: không có biến trạng thái riêng để rò sau Đặt lại hay đổi thuật toán.
  // Insertion không có key: giữ chỗ (is-idle, visibility: hidden) để bố cục không nhảy giữa các bước.
  function renderInsertionKey(currentStep) {
    if (!insertionKeyLabel || !insertionKeyValue) {
      return
    }

    const isInsertion = 'key' in currentStep
    const hasKey = isInsertion && currentStep.key !== null

    insertionKeyLabel.hidden = !isInsertion
    insertionKeyLabel.classList.toggle('is-idle', !hasKey)
    insertionKeyValue.textContent = hasKey ? `Đang chèn: ${currentStep.key}` : ''
  }

  function renderSimulation({ step, stepIndex, stepCount: totalSteps, controls }) {
    stepTools.sync({ stepIndex, stepCount: totalSteps })

    if (!step) {
      return
    }

    if (stepIndex !== renderedStepIndex || stepIndex === 0) {
      renderBars(step)
      if (stepIndex === renderedStepIndex + 1) animateBars(step.swapped)
      renderedStepIndex = stepIndex
    }
    renderInsertionKey(step)
    highlightPseudocodeLine(learningPseudocode, step.pseudocodeLine)

    comparisonCount.textContent = step.comparisons
    swapCount.textContent = step.swaps
    shiftCount.textContent = step.shifts ?? 0
    stepCount.textContent = `${stepIndex + 1} / ${totalSteps}`
    if (simulationMessage.textContent !== step.message) simulationMessage.textContent = step.message
    arrayCount.textContent = `${numbers.length} phần tử`

    runButton.textContent = getRunLabel(controls.runMode, `Chạy ${algorithmConfig[selectedAlgorithm].name}`)
    runButton.disabled = !controls.run
    pauseButton.disabled = !controls.pause
    syncToggle()
    stepButton.disabled = !controls.next
    previousButton.disabled = !controls.previous
    resetButton.disabled = !controls.reset
  }

  function createNewArray() {
    numbers = generateArray(Number(arraySize.value))
    simulation.load(algorithmConfig[selectedAlgorithm].generateSteps(numbers))
  }

  function selectAlgorithm(algorithm) {
    if (!algorithmConfig[algorithm]) {
      return
    }

    selectedAlgorithm = algorithm

    algorithmCards.forEach((card) => {
      card.classList.toggle('selected', card.dataset.algorithm === algorithm)
    })

    const config = algorithmConfig[selectedAlgorithm]

    visualizerTitle.textContent = config.name
    visualizerDescription.textContent = config.description

    learningDescription.textContent = config.learningDescription
    renderPseudocode(learningPseudocode, config.pseudocode)
    learningAdvantages.textContent = config.advantages
    learningDisadvantages.textContent = config.disadvantages

    complexityTitle.textContent = config.name.toUpperCase()

    sortLegendItems.forEach((item) => {
      item.hidden = !item.dataset.algorithms.split(' ').includes(algorithm)
    })

    if (complexityCards.length >= 4) {
      complexityCards[0].textContent = config.best
      complexityCards[1].textContent = config.average
      complexityCards[2].textContent = config.worst
      complexityCards[3].textContent = config.space
    }

    createNewArray()
  }

  algorithmCards.forEach((card) => {
    card.addEventListener('click', () => {
      selectAlgorithm(card.dataset.algorithm)
    })
  })

  runButton.addEventListener('click', simulation.run)
  pauseButton.addEventListener('click', simulation.pause)
  stepButton.addEventListener('click', simulation.next)
  previousButton.addEventListener('click', simulation.previous)
  resetButton.addEventListener('click', simulation.reset)

  startButton.addEventListener('click', createNewArray)
  arraySize.addEventListener('change', createNewArray)

  bindPauseOnViewChange(document, arrayBars, simulation)

  selectAlgorithm(selectedAlgorithm)
}
