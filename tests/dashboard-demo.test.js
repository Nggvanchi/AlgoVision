import test from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'
import { readFile } from 'node:fs/promises'
import { generateBubbleSortSteps } from '../src/algorithms/bubbleSort.js'
import { readStyle, parseStylesheet } from './helpers/css-tokens.js'

// R4: bảng minh họa Bubble Sort ở hero Dashboard là SVG tĩnh trong template. Mọi số trên đó phải KHỚP generateBubbleSortSteps
// (quy tắc sản phẩm: không số giả) và bảng phải gắn nhãn "Minh họa".

const template = await readFile(new URL('../public/templates/app.html', import.meta.url), 'utf8')
const INPUT = [5, 3, 8, 1, 6, 2]
const STEP_NUMBER = 3 // bước hiển thị (đếm từ 1) = chỉ số 2: bước đổi chỗ đầu tiên
const UNIT = 19 // Chiều cao mặt trước giữ tỉ lệ với mỗi giá trị.
const BASELINE = 228

const steps = generateBubbleSortSteps(INPUT)
const step = steps[STEP_NUMBER - 1]

function withDemo(run) {
  const window = new Window()
  const { document } = window

  try {
    document.body.innerHTML = template
    run(document.querySelector('.dashboard-demo'))
  } finally {
    window.happyDOM.close()
  }
}

test('generator cho bước 3 của [5,3,8,1,6,2] là lần đổi chỗ đầu tiên (nền của số liệu trong bảng minh họa)', () => {
  assert.deepEqual(step.array, [3, 5, 8, 1, 6, 2])
  assert.deepEqual(step.swapped, [0, 1])
})

test('bảng minh họa có trong Dashboard, nằm trong hero', () => {
  withDemo((demo) => {
    assert.ok(demo, 'thiếu figure.dashboard-demo')
    assert.ok(demo.closest('.dashboard-hero') !== null, 'bảng minh họa phải nằm trong .dashboard-hero')
  })
})

test('chú thích bảng ghi "Bubble Sort · Bước 3/<tổng số bước của generator>" và nhãn "Minh họa"', () => {
  withDemo((demo) => {
    assert.match(demo.querySelector('figcaption span').textContent, new RegExp(`^Bubble Sort · Bước ${STEP_NUMBER}/${steps.length}$`))
    assert.equal(demo.querySelector('.dashboard-demo-badge')?.textContent.trim(), 'Minh họa')
  })
})

test('cột: đúng số cột, chiều cao tỷ lệ giá trị, đáy chung và giá trị khớp step.array', () => {
  withDemo((demo) => {
    const bars = [...demo.querySelectorAll('rect.demo-bar')]

    assert.equal(bars.length, step.array.length)

    bars.forEach((bar, index) => {
      const height = Number(bar.getAttribute('height'))

      assert.equal(height, step.array[index] * UNIT, `cột ${index} phải cao ${step.array[index] * UNIT}`)
      assert.equal(Number(bar.getAttribute('y')) + height, BASELINE, `cột ${index} phải có đáy ở y=${BASELINE}`)
    })
  })
})

test('cột đổi chỗ (is-swapped) đúng bằng step.swapped, và có ký hiệu ▣ dưới đúng các cột đó', () => {
  withDemo((demo) => {
    const bars = [...demo.querySelectorAll('rect.demo-bar')]
    const swapped = bars.flatMap((bar, index) => (bar.classList.contains('is-swapped') ? [index] : []))

    assert.deepEqual(swapped, step.swapped)

    const glyphX = [...demo.querySelectorAll('text')].filter((text) => text.textContent === '▣').map((text) => Number(text.getAttribute('x')))
    const swappedCenters = swapped.map((index) => Number(bars[index].getAttribute('x')) + Number(bars[index].getAttribute('width')) / 2)

    assert.deepEqual(glyphX, swappedCenters)
  })
})

test('số ghi trên đầu cột khớp step.array, theo thứ tự', () => {
  withDemo((demo) => {
    const values = [...demo.querySelectorAll('text')].map((text) => text.textContent).filter((text) => /^\d+$/.test(text)).map(Number)

    assert.deepEqual(values, step.array)
  })
})

test('SVG có role="img" và aria-label nêu đúng bước, mảng và các cột vừa đổi chỗ', () => {
  withDemo((demo) => {
    const svg = demo.querySelector('svg')
    const label = svg.getAttribute('aria-label')

    assert.equal(svg.getAttribute('role'), 'img')
    assert.equal(svg.getAttribute('viewBox'), '0 0 450 300')
    assert.equal(label, `Minh họa Bubble Sort, bước ${STEP_NUMBER} trên ${steps.length}: mảng ${step.array.join(', ')}; hai cột đầu vừa đổi chỗ.`)
    assert.ok(label.includes(`bước ${STEP_NUMBER} trên ${steps.length}`), label)
    assert.ok(label.includes(step.array.join(', ')), label)
    assert.ok(label.startsWith('Minh họa'), label)
  })
})

test('chú giải có đủ ba ký hiệu ■ Đang so sánh, ▣ Đã đổi chỗ, ◆ Đã sắp xếp', () => {
  withDemo((demo) => {
    const legend = demo.querySelector('.dashboard-demo-legend').textContent.replace(/\s+/g, ' ')

    for (const item of ['■ Đang so sánh', '▣ Đã đổi chỗ', '◆ Đã sắp xếp']) assert.ok(legend.includes(item), item)
  })
})

// CSS của hero (happy-dom không tính CSS nên đọc thẳng src/style.css).
const sheet = parseStylesheet(readStyle())

function lastValue(selector, property, media = null) {
  const values = sheet.rules.filter((rule) => rule.media === media && rule.selectors.includes(selector))
    .flatMap((rule) => rule.declarations.filter((declaration) => declaration.property === property).map((declaration) => declaration.value))

  return values.at(-1)
}

test('nút viền "Mở Bubble Sort": nền trong suốt và vùng chạm tối thiểu 44px', () => {
  assert.equal(lastValue('.dashboard-outline-button', 'border-color'), 'var(--border-control)')
  assert.equal(lastValue('.dashboard-actions .dashboard-outline-button', 'border-color'), 'var(--av-primary-line)')
  assert.equal(lastValue('.dashboard-outline-button', 'background'), 'transparent')
  assert.equal(lastValue('.dashboard-outline-button', 'min-height'), '44px')
})

test('Hero hai cột trên desktop và rail, một cột trên mobile với minh họa còn hiện', () => {
  const rail = '@media (min-width: 768px) and (max-width: 1120px)'
  const mobile = '@media (max-width: 767px)'
  const narrow = '@media (max-width: 440px)'
  assert.equal(lastValue('.dashboard-hero', 'grid-template-columns'), 'minmax(0, 1.1fr) minmax(0, .9fr)')
  assert.equal(lastValue('.dashboard-hero', 'min-height'), '345px')
  assert.equal(lastValue('.dashboard-hero', 'min-height', rail), '300px')
  assert.equal(lastValue('.dashboard-hero', 'padding'), 'clamp(24px, 4vw, 45px)')
  assert.equal(lastValue('.dashboard-hero', 'gap'), '22px')
  assert.equal(lastValue('.dashboard-hero', 'border-radius'), '28px')
  assert.equal(lastValue('.dashboard-hero', 'grid-template-columns', mobile), 'minmax(0, 1fr)')
  assert.equal(lastValue('.dashboard-hero', 'border-radius', mobile), '21px')
  assert.equal(lastValue('.dashboard-demo-chart', 'max-width'), '450px')
  assert.equal(lastValue('.dashboard-demo-chart', 'max-height', mobile), '220px')
  assert.ok(!sheet.rules.some(({ selectors, declarations }) =>
    selectors.some((selector) => selector === '.dashboard-demo' || selector === '.dashboard-demo-chart') &&
    declarations.some(({ property, value }) => property === 'display' && value === 'none')))
  assert.equal(lastValue('.dashboard-actions', 'grid-template-columns', narrow), 'minmax(0, 1fr)')
  for (const selector of ['.dashboard-primary-button', '.dashboard-outline-button']) {
    assert.equal(lastValue(selector, 'flex'), '1 1 180px')
    assert.equal(lastValue(selector, 'min-height', '@media (max-width: 700px)'), '48px')
  }
})

test('Hero giữ CTA native theo thứ tự, đích cũ và bỏ hẳn mũi tên ở CTA chính', () => {
  withDemo((demo) => {
    const hero = demo.closest('.dashboard-hero')
    assert.equal(hero.querySelector('h2 span').textContent, 'chuyển động.')
    assert.equal(hero.querySelector('.eyebrow').textContent, 'Phòng thí nghiệm thuật toán · DSA')
    const buttons = [...hero.querySelectorAll('.dashboard-actions > button')]
    assert.deepEqual(buttons.map((button) => [
      button.type, button.textContent.trim(), button.dataset.dashboardTarget, button.dataset.dashboardOpen,
    ]), [
      ['button', 'Khám phá thư viện', 'algorithms', undefined],
      ['button', 'Mở Bubble Sort', undefined, 'sorting:bubble'],
    ])
    assert.equal(buttons[0].children.length, 0, 'CTA chính chỉ chứa nội dung chữ')
    assert.equal(lastValue('.dashboard-actions .dashboard-primary-button', 'gap'), '0')
    assert.ok(!sheet.rules.some(({ selectors }) =>
      selectors.some((selector) => /dashboard-primary-button.*::(?:before|after)/.test(selector))))
    assert.ok(buttons.every((button) => !button.disabled && button.tabIndex === 0))
  })
})

test('minh họa 3D giữ ba mặt, màu đổi chỗ và khoảng trống trên nhãn số 8', () => {
  withDemo((demo) => {
    const columns = [...demo.querySelectorAll('.dashboard-demo-column')]
    assert.equal(columns.length, step.array.length)
    columns.forEach((column, index) => {
      const front = column.querySelector('rect.demo-bar')
      assert.ok(column.querySelector('.demo-bar-side'))
      assert.ok(column.querySelector('.demo-bar-top'))
      const paint = step.swapped.includes(index) ? 'gold' : 'violet'
      assert.equal(front.getAttribute('fill'), `url(#dashboard-bar-${paint})`)
    })
    for (const [id, stops] of [['violet', ['#b6a2ff', '#5a4cd4']], ['gold', ['#ffe6aa', '#d49a30']]]) {
      assert.deepEqual([...demo.querySelectorAll(`#dashboard-bar-${id} stop`)]
        .map((node) => node.getAttribute('stop-color')), stops)
    }
    const label = [...demo.querySelectorAll('.dashboard-demo-text text')].find((node) => node.textContent === '8')
    assert.ok(label, 'SVG có nhãn 8')
    const y = Number(label.getAttribute('y'))
    assert.ok(y >= 18 && y < BASELINE - 8 * UNIT - 10, 'Nhãn 8 có khoảng trống so với viewBox và mặt trên')
  })
})
