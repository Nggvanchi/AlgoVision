
import { generateBubbleSortSteps, bubbleSortPseudocode } from './algorithms/bubbleSort.js'
import { generateSelectionSortSteps, selectionSortPseudocode } from './algorithms/selectionSort.js'
import { generateInsertionSortSteps, insertionSortPseudocode } from './algorithms/insertionSort.js'
import { createSimulationController } from './simulation-controller.js'
import { renderPseudocode, highlightPseudocodeLine } from './pseudocode-view.js'
import { clearFrameMotion } from './motion.js'
import { getBarStateClasses } from './sorting-bar-state.js'
import { bindPauseOnViewChange, createStepTools, createPlaybackToggle, getRunLabel } from './step-tools.js'

export function initSorting(options = {}) {
  const $ = id => document.getElementById(id)
  const arrayBars = $('array-bars')
  const arraySize = $('array-size')
  const arrayCount = $('array-count')
  const visualizerTitle = $('visualizer-title')
  const visualizerDescription = $('visualizer-description')

  const runButton = $('run-sort')
  const pauseButton = $('pause-sort')
  const stepButton = $('step-sort')
  const resetButton = $('reset-sort')
  const previousButton = $('previous-step')
  const stepToolsRoot = document.querySelector('#sorting-section [data-step-tools]')
  const startButton = $('start-button')

  const comparisonCount = $('comparison-count')
  const swapCount = $('swap-count')
  const shiftCount = $('shift-count')
  const stepCount = $('step-count')
  const simulationMessage = $('simulation-message')
  // Nhãn chỉ dành cho Insertion Sort nên không nằm trong requiredElements:
  // thiếu nhãn không được làm hỏng Bubble và Selection (renderInsertionKey bỏ qua khi null).
  const insertionKeyLabel = $('insertion-key')
  const insertionKeyValue = $('insertion-key-value')
  // Chú giải trạng thái cột: mỗi mục khai báo thuật toán dùng nó trong data-algorithms (như chú giải Tìm kiếm).
  const sortLegendItems = document.querySelectorAll('#sort-legend [data-algorithms]')

  const algorithmCards = document.querySelectorAll('.algorithm-card[data-algorithm]')
  // Searching cũng có bảng Big-O cùng class: chỉ tìm trong section của Sorting.
  const sortingSection = arrayBars?.closest('.visualizer-section') ?? document
  const complexityTitle = sortingSection.querySelector('.complexity-heading span')
  const complexityCards = sortingSection.querySelectorAll('.complexity-card strong')
  
  const learningDescription = $('learning-description')
  const learningPseudocode = $('learning-pseudocode')
  const learningAdvantages = $('learning-advantages')
  const learningDisadvantages = $('learning-disadvantages')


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
      pseudocode: bubbleSortPseudocode,
    },

    selection: {
      name: 'Selection Sort',
      generateSteps: generateSelectionSortSteps,
      description: 'Tìm phần tử nhỏ nhất trong đoạn chưa sắp xếp.',
      best: 'O(n²)',
      average: 'O(n²)',
      worst: 'O(n²)',
      space: 'O(1)',
      pseudocode: selectionSortPseudocode,
    },

    insertion: {
      name: 'Insertion Sort',
      generateSteps: generateInsertionSortSteps,
      description: 'Chèn từng phần tử vào vị trí phù hợp trong đoạn đã sắp xếp.',
      best: 'O(n)',
      average: 'O(n²)',
      worst: 'O(n²)',
      space: 'O(1)',
      pseudocode: insertionSortPseudocode,
    },
  }

  const syncToggle = createPlaybackToggle(runButton, pauseButton, stepButton)

  let numbers = []
  let selectedAlgorithm = 'bubble'

  const simulation = createSimulationController({
    getDelay: () => stepTools.getDelay(), // đọc tốc độ ở mỗi tick nên đổi tốc độ không cần tạo lại timer
    onChange: renderSimulation,
    scheduler: options.scheduler,
  })
  let seeking = false
  const cancelMotion = () => clearFrameMotion(sortingSection)
  const stepTools = createStepTools(stepToolsRoot, {
    pause() { cancelMotion(); simulation.pause() },
    seek(index) {
      cancelMotion()
      seeking = true
      try { simulation.seek(index) } finally { seeking = false }
    },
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
    for (const [bar, from] of [[left, shift], [right, -shift]]) {
      bar.animate([{ transform: `translateX(${from}px)` }, { transform: 'none' }], { duration: 240, easing: 'ease-out' })
    }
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
      if (!seeking && stepIndex === renderedStepIndex + 1) animateBars(step.swapped)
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

    const knowledge = document.getElementById(`${algorithm}-sort-custom-knowledge`).content.children
    const learningFields = [learningDescription, learningAdvantages, learningDisadvantages]
    learningFields.forEach((field, index) => { field.textContent = knowledge[index].textContent })
    renderPseudocode(learningPseudocode, config.pseudocode)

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
  pauseButton.addEventListener('click', () => { cancelMotion(); simulation.pause() })
  stepButton.addEventListener('click', simulation.next)
  previousButton.addEventListener('click', simulation.previous)
  resetButton.addEventListener('click', simulation.reset)

  startButton.addEventListener('click', createNewArray)
  arraySize.addEventListener('change', createNewArray)

  bindPauseOnViewChange(document, arrayBars, simulation, cancelMotion)

  selectAlgorithm(selectedAlgorithm)
}
