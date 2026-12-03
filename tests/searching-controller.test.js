import test from 'node:test'
import assert from 'node:assert/strict'
import { Window } from 'happy-dom'
import { readFile } from 'node:fs/promises'
import { createFakeScheduler } from './helpers/fake-scheduler.js'
import { BASE_DELAY } from '../src/step-tools.js'

const templatePath = new URL(
  '../public/templates/app.html',
  import.meta.url,
)

const template = await readFile(templatePath, 'utf8')

for (const algorithm of ['linear', 'binary']) {
  test(`R7c ${algorithm}: autoplay im lặng, thao tác và kết quả có live, reset hủy timer`, async () => {
    const scheduler = createFakeScheduler()
    const app = await setupSearching({ scheduler, initialNumbers: [10, 20, 30, 40] })
    try {
      const { document, window } = app
      const $ = (id) => document.querySelector(id)
      $('#search-algorithm').value = algorithm
      $('#search-algorithm').dispatchEvent(new window.Event('change'))
      $('#search-target').value = '40'
      $('#search-target').focus()
      $('#search-run').click()
      assert.equal($('#search-message').getAttribute('aria-live'), 'off', 'autoplay không phát live')
      scheduler.advance(BASE_DELAY)
      assert.equal($('#search-message').getAttribute('aria-live'), 'off', 'tick vẫn im lặng')
      assert.ok(!$('#search-range-message').hasAttribute('aria-live'), 'phạm vi không là kênh live thứ hai')
      $('#search-pause').click()
      $('#search-next').click()
      assert.equal($('#search-message').getAttribute('aria-live'), 'polite', 'Next phát phản hồi')
      const slider = $('#search-step-slider')
      slider.value = slider.max
      slider.dispatchEvent(new window.Event('change'))
      assert.match($('#search-message').textContent, /40/, 'seek cuối có kết quả')
      $('#search-reset').click()
      assert.match($('#search-message').textContent, /Nhập giá trị/, 'reset bỏ kết quả cũ')
      for (const target of ['40', '99']) {
        $('#search-target').value = target
        $('#search-target').dispatchEvent(new window.Event('input'))
        $('#search-run').click()
        scheduler.advance(BASE_DELAY * 30)
        assert.equal($('#search-message').getAttribute('aria-live'), 'polite', 'hoàn tất được đọc')
        assert.match($('#search-message').textContent, target === '99' ? /[Kk]hông tìm thấy/ : /40/)
      }
      $('#search-run').click()
      $('#search-section').hidden = true
      document.dispatchEvent(new window.CustomEvent('algovision:viewchange'))
      const before = $('#search-message').textContent
      scheduler.advance(BASE_DELAY * 30)
      assert.equal($('#search-message').textContent, before, 'rời module không phát muộn')
      assert.equal(scheduler.pendingCount, 0)
      assert.ok(document.activeElement === $('#search-target'), 'giữ focus input')
    } finally { app.cleanup() }
  })
}

async function setupSearching(options = {}) {
  const window = new Window()
  const { document } = window

  document.body.innerHTML = template

  const previousDocument = globalThis.document
  const previousWindow = globalThis.window

  globalThis.document = document
  globalThis.window = window

  try {
    const { initSearching } = await import('../src/searching.js')

    initSearching(options)

    return {
      window,
      document,
      cleanup() {
        // Dừng timer còn sống (nếu có) để test lỗi không làm treo tiến trình.
        document.querySelector('#search-pause')?.click()
        window.happyDOM.close()

        if (previousDocument === undefined) {
          delete globalThis.document
        } else {
          globalThis.document = previousDocument
        }

        if (previousWindow === undefined) {
          delete globalThis.window
        } else {
          globalThis.window = previousWindow
        }
      },
    }
  } catch (error) {
    window.happyDOM.close()
    globalThis.document = previousDocument
    globalThis.window = previousWindow
    throw error
  }
}

test('R7c: seek cùng chỉ số đang autoplay dừng timer, giữ bước và focus', async () => {
  const scheduler = createFakeScheduler()
  const app = await setupSearching({ scheduler, initialNumbers: [10, 20, 30, 40] })
  try {
    const { document, window } = app
    const $ = (selector) => document.querySelector(selector)
    $('#search-target').value = '99'
    $('#search-run').click()
    scheduler.advance(BASE_DELAY)
    const slider = $('#search-step-slider')
    slider.focus()
    const before = { index: slider.value, message: $('#search-message').textContent, array: $('#search-array').innerHTML }
    slider.dispatchEvent(new window.Event('change'))
    assert.equal(scheduler.pendingCount, 0, 'seek cùng chỉ số cũng phải hủy autoplay')
    assert.equal($('#search-message').getAttribute('aria-live'), 'polite')
    assert.equal($('#search-run').textContent.trim(), 'Tiếp tục')
    assert.equal(slider.value, before.index)
    assert.equal($('#search-array').innerHTML, before.array)
    assert.equal($('#search-message').textContent, before.message, 'ghi nhận DOM: seek cùng bước không tạo câu mới')
    scheduler.advance(BASE_DELAY * 20)
    assert.equal($('#search-message').textContent, before.message, 'không có tick đến muộn')
    assert.ok(document.activeElement === slider, 'seek giữ focus thanh trượt')
  } finally { app.cleanup() }
})

for (const algorithm of ['linear', 'binary']) {
  for (const target of ['40', '99']) {
    test(`R7c ${algorithm}/${target}: completion bật polite trước khi ghi kết quả`, async () => {
      const scheduler = createFakeScheduler()
      const app = await setupSearching({ scheduler, initialNumbers: [10, 20, 30, 40] })
      const { document, window } = app
      const message = document.querySelector('#search-message')
      const observer = new window.MutationObserver(() => {})
      try {
        const select = document.querySelector('#search-algorithm')
        select.value = algorithm
        select.dispatchEvent(new window.Event('change'))
        document.querySelector('#search-target').value = target
        document.querySelector('#search-run').click()
        assert.equal(message.getAttribute('aria-live'), 'off')
        // Chạy tới ngay trước bước cuối để chỉ quan sát lần chuyển sang completed.
        const last = Number(document.querySelector('#search-step-slider').max)
        scheduler.advance(BASE_DELAY * (last - 1))
        observer.observe(message, { attributes: true, attributeOldValue: true, attributeFilter: ['aria-live'], childList: true })
        scheduler.advance(BASE_DELAY)
        const records = observer.takeRecords()
        const liveIndex = records.findIndex((record) => record.type === 'attributes' && record.oldValue === 'off')
        const textIndex = records.findIndex((record) => record.type === 'childList' && record.addedNodes.length > 0)
        assert.ok(liveIndex >= 0 && textIndex > liveIndex, 'DOM bật polite trước khi thay câu kết quả')
        assert.equal(message.getAttribute('aria-live'), 'polite')
        assert.match(message.textContent, target === '99' ? /Không tìm thấy 99/ : /Đã tìm thấy 40/)
        assert.equal(scheduler.pendingCount, 0, 'completion không để timer sống')
        assert.ok(!document.querySelector('#search-range-message').hasAttribute('aria-live'))
      } finally { observer.disconnect(); app.cleanup() }
    })
  }
}

test('khởi tạo Searching với 12 phần tử', async () => {
  const app = await setupSearching()

  try {
    const { document } = app
    const cells = document.querySelectorAll('#search-array .search-cell')

    assert.equal(cells.length, 12)
    assert.equal(document.querySelector('#search-comparisons').textContent, '0')
    assert.equal(document.querySelector('#search-next').disabled, false)
    assert.equal(document.querySelector('#search-run').disabled, false)
  } finally {
    app.cleanup()
  }
})

test('Linear Search tìm thấy phần tử ở đầu mảng', async () => {
  const app = await setupSearching()

  try {
    const { document, window } = app

    const algorithm = document.querySelector('#search-algorithm')
    algorithm.value = 'linear'
    algorithm.dispatchEvent(new window.Event('change'))

    const firstCell = document.querySelector('#search-array .search-cell')
    const target = firstCell.textContent

    const targetInput = document.querySelector('#search-target')
    targetInput.value = target
    targetInput.dispatchEvent(new window.Event('change'))

    document.querySelector('#search-next').click()

    assert.equal(document.querySelector('#search-comparisons').textContent, '1')
    assert.equal(document.querySelector('#search-result').textContent, 'Tìm thấy tại vị trí 1.')

    const foundCell = document.querySelector('#search-array .search-cell.is-found')

    assert.ok(foundCell)
    assert.equal(foundCell.textContent, target)
  } finally {
    app.cleanup()
  }
})

test('Đặt lại đưa trạng thái tìm kiếm về ban đầu', async () => {
  const app = await setupSearching()

  try {
    const { document, window } = app

    const firstCell = document.querySelector('#search-array .search-cell')
    const targetInput = document.querySelector('#search-target')

    targetInput.value = firstCell.textContent
    targetInput.dispatchEvent(new window.Event('change'))

    document.querySelector('#search-next').click()

    assert.equal(document.querySelector('#search-comparisons').textContent, '1')

    document.querySelector('#search-reset').click()

    assert.equal(document.querySelector('#search-comparisons').textContent, '0')
    assert.equal(document.querySelector('#search-result').textContent, 'Chưa có kết quả.')
    assert.equal(document.querySelector('#search-next').disabled, false)
  } finally {
    app.cleanup()
  }
})

test('Binary Search tìm thấy phần tử ở giữa mảng đã sắp xếp', async () => {
  const app = await setupSearching()

  try {
    const { document, window } = app

    const algorithm = document.querySelector('#search-algorithm')
    algorithm.value = 'binary'
    algorithm.dispatchEvent(new window.Event('change'))

    const cells = document.querySelectorAll('#search-array .search-cell')
    const middleIndex = Math.floor((cells.length - 1) / 2)
    const target = cells[middleIndex].textContent

    const targetInput = document.querySelector('#search-target')
    targetInput.value = target
    targetInput.dispatchEvent(new window.Event('change'))

    document.querySelector('#search-next').click()

    assert.equal(document.querySelector('#search-comparisons').textContent, '1')
    assert.equal(
    document.querySelector('#search-result').textContent,
    `Tìm thấy tại vị trí ${middleIndex + 1}.`,)

    const foundCell = document.querySelector('#search-array .search-cell.is-found')

    assert.ok(foundCell)
    assert.equal(foundCell.textContent, target)
  } finally {
    app.cleanup()
  }
})

test('Tạo mảng mới vẫn giữ 12 phần tử và đặt lại bộ đếm', async () => {
  const app = await setupSearching()

  try {
    const { document } = app

    const firstCell = document.querySelector('#search-array .search-cell')
    const targetInput = document.querySelector('#search-target')

    targetInput.value = firstCell.textContent
    targetInput.dispatchEvent(new app.window.Event('change'))
    document.querySelector('#search-next').click()

    document.querySelector('#search-new-array').click()

    assert.equal(
      document.querySelectorAll('#search-array .search-cell').length,
      12,
    )
    assert.equal(document.querySelector('#search-comparisons').textContent, '0')
    assert.equal(document.querySelector('#search-result').textContent, 'Chưa có kết quả.')
  } finally {
    app.cleanup()
  }
})

test('Linear Search không tìm thấy mục tiêu', async () => {
  const { window, document, cleanup } = await setupSearching()

  try {
    const searchAlgorithm = document.querySelector('#search-algorithm')
    const searchTarget = document.querySelector('#search-target')
    const searchNextButton = document.querySelector('#search-next')
    const searchArray = document.querySelector('#search-array')

    searchAlgorithm.value = 'linear'
    searchAlgorithm.dispatchEvent(new window.Event('change', { bubbles: true }))

    const numbers = [...searchArray.querySelectorAll('.search-cell')]
      .map((cell) => Number(cell.textContent))

    const target = Math.max(...numbers) + 1

    searchTarget.value = String(target)
    searchTarget.dispatchEvent(new window.Event('change', { bubbles: true }))

    for (let i = 0; i < numbers.length; i += 1) {
      searchNextButton.click()
    }

    // Sau lần so sánh cuối: đã đủ n phép so sánh nhưng chưa kết luận (bước riêng của dòng 2).
    assert.equal(
      document.querySelector('#search-comparisons').textContent,
      String(numbers.length),
    )
    assert.equal(document.querySelector('#search-result').textContent, 'Chưa có kết quả.')
    assert.equal(searchNextButton.disabled, false)

    // Bước kết luận "không tìm thấy" (dòng 4) không tăng số phép so sánh.
    searchNextButton.click()

    assert.equal(
      document.querySelector('#search-comparisons').textContent,
      String(numbers.length),
    )

    assert.match(
      document.querySelector('#search-result').textContent,
      /không tìm thấy/i,
    )

    const foundCell = document.querySelector('#search-array .search-cell.is-found')
    assert.ok(foundCell === null, 'Linear Search không tìm thấy mục tiêu thì không ô nào được đánh dấu is-found')
  } finally {
    cleanup()
  }
})

test('Binary Search không tìm thấy mục tiêu', async () => {
  const { window, document, cleanup } = await setupSearching()

  try {
    const searchAlgorithm = document.querySelector('#search-algorithm')
    const searchTarget = document.querySelector('#search-target')
    const searchNextButton = document.querySelector('#search-next')
    const searchArray = document.querySelector('#search-array')

    searchAlgorithm.value = 'binary'
    searchAlgorithm.dispatchEvent(new window.Event('change', { bubbles: true }))

    const numbers = [...searchArray.querySelectorAll('.search-cell')]
      .map((cell) => Number(cell.textContent))

    const target = Math.max(...numbers) + 1

    searchTarget.value = String(target)
    searchTarget.dispatchEvent(new window.Event('change', { bubbles: true }))

    for (let i = 0; i < numbers.length; i += 1) {
      searchNextButton.click()
    }

    assert.match(
      document.querySelector('#search-result').textContent,
      /không tìm thấy/i,
    )

    const foundCell = document.querySelector('#search-array .search-cell.is-found')
    assert.ok(foundCell === null, 'Binary Search không tìm thấy mục tiêu thì không ô nào được đánh dấu is-found')

    assert.equal(
      document.querySelector('#search-next').disabled,
      true,
    )
  } finally {
    cleanup()
  }
})

test('Linear Search trả về vị trí xuất hiện đầu tiên khi có phần tử trùng lặp', async () => {
  const numbers = [20, 30, 20, 40, 20, 50]
  const { window, document, cleanup } = await setupSearching({
    initialNumbers: numbers,
  })

  try {
    const searchAlgorithm = document.querySelector('#search-algorithm')
    const searchTarget = document.querySelector('#search-target')
    const searchNextButton = document.querySelector('#search-next')

    searchAlgorithm.value = 'linear'
    searchAlgorithm.dispatchEvent(new window.Event('change', { bubbles: true }))

    searchTarget.value = '20'
    searchTarget.dispatchEvent(new window.Event('change', { bubbles: true }))

    searchNextButton.click()

    assert.equal(
      document.querySelector('#search-result').textContent,
      'Tìm thấy tại vị trí 1.',
    )

    assert.equal(
      document.querySelector('#search-comparisons').textContent,
      '1',
    )

    const foundCell = document.querySelector(
      '#search-array .search-cell.is-found',
    )

    assert.ok(foundCell)
    assert.equal(foundCell.textContent, '20')
  } finally {
    cleanup()
  }
})

test('Binary Search tìm thấy mục tiêu khi có phần tử trùng lặp', async () => {
  const numbers = [20, 30, 20, 40, 20, 50]
  const { window, document, cleanup } = await setupSearching({
    initialNumbers: numbers,
  })

  try {
    const searchAlgorithm = document.querySelector('#search-algorithm')
    const searchTarget = document.querySelector('#search-target')
    const searchNextButton = document.querySelector('#search-next')

    searchAlgorithm.value = 'binary'
    searchAlgorithm.dispatchEvent(new window.Event('change', { bubbles: true }))

    searchTarget.value = '20'
    searchTarget.dispatchEvent(new window.Event('change', { bubbles: true }))

    for (let i = 0; i < numbers.length; i += 1) {
      if (document.querySelector('#search-next').disabled) {
        break
      }

      searchNextButton.click()
    }

    const sortedNumbers = [...numbers].sort((a, b) => a - b)
    const foundIndex = sortedNumbers.indexOf(20)

    assert.match(
      document.querySelector('#search-result').textContent,
      /Tìm thấy tại vị trí \d+\./,
    )

    assert.ok(
      Number(document.querySelector('#search-comparisons').textContent) > 0,
    )

    const foundCell = document.querySelector(
      '#search-array .search-cell.is-found',
    )

    assert.ok(foundCell)
    assert.equal(foundCell.textContent, '20')
  } finally {
    cleanup()
  }
})

test('Searching không chạy bước tiếp theo khi ô mục tiêu để trống', async () => {
  const { window, document, cleanup } = await setupSearching()

  try {
    const searchTarget = document.querySelector('#search-target')
    const searchNextButton = document.querySelector('#search-next')
    const searchMessage = document.querySelector('#search-message')
    const searchComparisons = document.querySelector('#search-comparisons')
    const searchResult = document.querySelector('#search-result')

    searchTarget.value = ''
    searchTarget.dispatchEvent(
      new window.Event('change', { bubbles: true }),
    )

    searchNextButton.click()

    assert.equal(
      searchMessage.textContent,
      'Vui lòng nhập một giá trị số hợp lệ.',
    )

    assert.equal(searchComparisons.textContent, '0')
    assert.equal(searchResult.textContent, 'Chưa có kết quả.')
    assert.equal(searchNextButton.disabled, false)

    const foundCell = document.querySelector('#search-array .search-cell.is-found')
    assert.ok(foundCell === null, 'Ô mục tiêu để trống thì Next không chạy và không ô nào được đánh dấu is-found')
  } finally {
    cleanup()
  }
})

test('Searching không chạy tự động khi ô mục tiêu để trống', async () => {
  const { window, document, cleanup } = await setupSearching()

  try {
    const searchTarget = document.querySelector('#search-target')
    const searchRunButton = document.querySelector('#search-run')
    const searchMessage = document.querySelector('#search-message')
    const searchComparisons = document.querySelector('#search-comparisons')

    searchTarget.value = ''
    searchTarget.dispatchEvent(
      new window.Event('change', { bubbles: true }),
    )

    searchRunButton.click()

    assert.equal(
      searchMessage.textContent,
      'Vui lòng nhập một giá trị số hợp lệ trước khi tìm kiếm.',
    )

    assert.equal(searchComparisons.textContent, '0')
    assert.equal(searchRunButton.disabled, false)
    assert.equal(document.querySelector('#search-pause').disabled, true)
  } finally {
    cleanup()
  }
})

test('Linear Search tìm thấy mục tiêu trong mảng một phần tử', async () => {
  const { window, document, cleanup } = await setupSearching({
    initialNumbers: [42],
  })

  try {
    const searchAlgorithm = document.querySelector('#search-algorithm')
    const searchTarget = document.querySelector('#search-target')

    searchAlgorithm.value = 'linear'
    searchAlgorithm.dispatchEvent(new window.Event('change', { bubbles: true }))

    searchTarget.value = '42'
    searchTarget.dispatchEvent(new window.Event('change', { bubbles: true }))

    document.querySelector('#search-next').click()

    assert.equal(document.querySelectorAll('#search-array .search-cell').length, 1)
    assert.equal(document.querySelector('#search-comparisons').textContent, '1')
    assert.equal(document.querySelector('#search-result').textContent, 'Tìm thấy tại vị trí 1.')
    assert.equal(document.querySelector('#search-array .search-cell.is-found').textContent, '42')
    assert.equal(document.querySelector('#search-next').disabled, true)
  } finally {
    cleanup()
  }
})

test('Linear Search không tìm thấy mục tiêu trong mảng một phần tử', async () => {
  const { window, document, cleanup } = await setupSearching({
    initialNumbers: [42],
  })

  try {
    const searchAlgorithm = document.querySelector('#search-algorithm')
    const searchTarget = document.querySelector('#search-target')

    searchAlgorithm.value = 'linear'
    searchAlgorithm.dispatchEvent(new window.Event('change', { bubbles: true }))

    searchTarget.value = '99'
    searchTarget.dispatchEvent(new window.Event('change', { bubbles: true }))

    document.querySelector('#search-next').click()

    // Sau lần so sánh duy nhất (dòng 2): chưa kết luận.
    assert.equal(document.querySelector('#search-comparisons').textContent, '1')
    assert.equal(document.querySelector('#search-result').textContent, 'Chưa có kết quả.')
    assert.equal(document.querySelector('#search-next').disabled, false)

    // Bước kết luận "không tìm thấy" không tăng số phép so sánh.
    document.querySelector('#search-next').click()

    assert.equal(document.querySelector('#search-comparisons').textContent, '1')
    assert.equal(document.querySelector('#search-result').textContent, 'Không tìm thấy giá trị.')
    const foundCell = document.querySelector('#search-array .search-cell.is-found')
    assert.ok(foundCell === null, 'Linear Search không tìm thấy thì không ô nào được đánh dấu is-found')
    assert.equal(document.querySelector('#search-next').disabled, true)
  } finally {
    cleanup()
  }
})

test('Binary Search tìm thấy mục tiêu trong mảng một phần tử', async () => {
  const { window, document, cleanup } = await setupSearching({
    initialNumbers: [42],
  })

  try {
    const searchAlgorithm = document.querySelector('#search-algorithm')
    const searchTarget = document.querySelector('#search-target')

    searchAlgorithm.value = 'binary'
    searchAlgorithm.dispatchEvent(new window.Event('change', { bubbles: true }))

    searchTarget.value = '42'
    searchTarget.dispatchEvent(new window.Event('change', { bubbles: true }))

    document.querySelector('#search-next').click()

    assert.equal(document.querySelectorAll('#search-array .search-cell').length, 1)
    assert.equal(document.querySelector('#search-comparisons').textContent, '1')
    assert.equal(document.querySelector('#search-result').textContent, 'Tìm thấy tại vị trí 1.')
    assert.equal(document.querySelector('#search-array .search-cell.is-found').textContent, '42')
    assert.equal(document.querySelector('#search-next').disabled, true)
  } finally {
    cleanup()
  }
})

test('Binary Search không tìm thấy mục tiêu trong mảng một phần tử', async () => {
  const { window, document, cleanup } = await setupSearching({
    initialNumbers: [42],
  })

  try {
    const searchAlgorithm = document.querySelector('#search-algorithm')
    const searchTarget = document.querySelector('#search-target')

    searchAlgorithm.value = 'binary'
    searchAlgorithm.dispatchEvent(new window.Event('change', { bubbles: true }))

    searchTarget.value = '99'
    searchTarget.dispatchEvent(new window.Event('change', { bubbles: true }))

    document.querySelector('#search-next').click()

    // Sau lần so sánh duy nhất (dòng 7: left = mid + 1): chưa kết luận.
    assert.equal(document.querySelector('#search-comparisons').textContent, '1')
    assert.equal(document.querySelector('#search-result').textContent, 'Chưa có kết quả.')
    assert.equal(document.querySelector('#search-next').disabled, false)

    // Bước kết luận "không tìm thấy" không tăng số phép so sánh.
    document.querySelector('#search-next').click()

    assert.equal(document.querySelector('#search-comparisons').textContent, '1')
    assert.equal(document.querySelector('#search-result').textContent, 'Không tìm thấy giá trị.')
    const foundCell = document.querySelector('#search-array .search-cell.is-found')
    assert.ok(foundCell === null, 'Binary Search không tìm thấy thì không ô nào được đánh dấu is-found')
    assert.equal(document.querySelector('#search-next').disabled, true)
  } finally {
    cleanup()
  }
})

test('chuyển sang Binary Search sẽ sắp xếp lại mảng và reset trạng thái', async () => {
  const { window, document, cleanup } = await setupSearching({
    initialNumbers: [40, 10, 30, 20],
  })

  try {
    const algorithmSelect = document.querySelector('#search-algorithm')
    const targetInput = document.querySelector('#search-target')
    const nextButton = document.querySelector('#search-next')
    const comparisons = document.querySelector('#search-comparisons')
    const result = document.querySelector('#search-result')

    const getNumbers = () =>
      [...document.querySelectorAll('#search-array .search-cell')]
        .map((cell) => Number(cell.textContent))

    assert.deepEqual(getNumbers(), [40, 10, 30, 20])

    targetInput.value = '40'
    targetInput.dispatchEvent(
      new window.Event('change', { bubbles: true }),
    )

    nextButton.click()

    assert.equal(comparisons.textContent, '1')
    assert.equal(result.textContent, 'Tìm thấy tại vị trí 1.')

    algorithmSelect.value = 'binary'
    algorithmSelect.dispatchEvent(
      new window.Event('change', { bubbles: true }),
    )

    assert.deepEqual(getNumbers(), [10, 20, 30, 40])
    assert.equal(comparisons.textContent, '0')
    assert.equal(result.textContent, 'Chưa có kết quả.')
    assert.equal(nextButton.disabled, false)
  } finally {
    cleanup()
  }
})

test('Searching bắt đầu chạy và tạm dừng đúng trạng thái nút', async () => {
  const { document, cleanup } = await setupSearching({
    initialNumbers: [10, 20, 30, 40],
  })

  try {
    const targetInput = document.querySelector('#search-target')
    const runButton = document.querySelector('#search-run')
    const pauseButton = document.querySelector('#search-pause')
    const nextButton = document.querySelector('#search-next')
    const comparisons = document.querySelector('#search-comparisons')

    targetInput.value = '40'
    targetInput.dispatchEvent(
      new document.defaultView.Event('change', {
        bubbles: true,
      }),
    )

    runButton.click()

    assert.equal(runButton.disabled, true)
    assert.equal(nextButton.disabled, true)
    assert.equal(pauseButton.disabled, false)

    pauseButton.click()

    assert.equal(runButton.disabled, false)
    assert.equal(nextButton.disabled, false)
    assert.equal(pauseButton.disabled, true)
    assert.equal(comparisons.textContent, '0')
  } finally {
    cleanup()
  }
})

test('Searching có thể tiếp tục chạy sau khi tạm dừng', async () => {
  const { document, cleanup } = await setupSearching({
    initialNumbers: [10, 20, 30, 40],
  })

  try {
    const targetInput = document.querySelector('#search-target')
    const runButton = document.querySelector('#search-run')
    const pauseButton = document.querySelector('#search-pause')
    const nextButton = document.querySelector('#search-next')

    targetInput.value = '40'
    targetInput.dispatchEvent(
      new document.defaultView.Event('change', {
        bubbles: true,
      }),
    )

    runButton.click()
    pauseButton.click()

    assert.equal(pauseButton.disabled, true)
    assert.equal(runButton.disabled, false)

    runButton.click()

    assert.equal(runButton.disabled, true)
    assert.equal(nextButton.disabled, true)
    assert.equal(pauseButton.disabled, false)

    pauseButton.click()

    assert.equal(pauseButton.disabled, true)
    assert.equal(runButton.disabled, false)
  } finally {
    cleanup()
  }
})


test('Reset giữ nguyên mảng và xóa trạng thái tìm kiếm', async () => {
  const { document, cleanup } = await setupSearching({
    initialNumbers: [10, 20, 30, 40],
  })

  try {
    const targetInput = document.querySelector('#search-target')
    const resetButton = document.querySelector('#search-reset')
    const nextButton = document.querySelector('#search-next')
    const comparisons = document.querySelector('#search-comparisons')
    const result = document.querySelector('#search-result')

    const getNumbers = () =>
      [...document.querySelectorAll('#search-array .search-cell')]
        .map((cell) => Number(cell.textContent))

    targetInput.value = '10'
    targetInput.dispatchEvent(
      new document.defaultView.Event('change', { bubbles: true }),
    )

    nextButton.click()

    assert.equal(comparisons.textContent, '1')
    assert.equal(result.textContent, 'Tìm thấy tại vị trí 1.')

    resetButton.click()

    assert.deepEqual(getNumbers(), [10, 20, 30, 40])
    assert.equal(comparisons.textContent, '0')
    assert.equal(result.textContent, 'Chưa có kết quả.')
    assert.equal(nextButton.disabled, false)
    const foundCell = document.querySelector('#search-array .is-found')
    assert.ok(foundCell === null, 'Reset xóa đánh dấu is-found khỏi ô đã tìm thấy trước đó')
  } finally {
    cleanup()
  }
})

test('Tạo mảng mới đặt lại bộ đếm và kết quả tìm kiếm', async () => {
  const { document, cleanup } = await setupSearching()

  try {
    const targetInput = document.querySelector('#search-target')
    const newArrayButton = document.querySelector('#search-new-array')
    const nextButton = document.querySelector('#search-next')
    const comparisons = document.querySelector('#search-comparisons')
    const result = document.querySelector('#search-result')

    const firstCell = document.querySelector('#search-array .search-cell')

    targetInput.value = firstCell.textContent
    targetInput.dispatchEvent(
      new document.defaultView.Event('change', { bubbles: true }),
    )

    nextButton.click()

    assert.equal(comparisons.textContent, '1')
    assert.equal(result.textContent, 'Tìm thấy tại vị trí 1.')

    newArrayButton.click()

    assert.equal(
      document.querySelectorAll('#search-array .search-cell').length,
      12,
    )
    assert.equal(comparisons.textContent, '0')
    assert.equal(result.textContent, 'Chưa có kết quả.')
    assert.equal(nextButton.disabled, false)
    const foundCell = document.querySelector('#search-array .is-found')
    assert.ok(foundCell === null, 'Tạo mảng mới thì mảng mới không có ô nào được đánh dấu is-found')
  } finally {
    cleanup()
  }
})

test('Searching đổi tốc độ bằng nhóm radio: 2× làm tick nhanh gấp đôi mức 1×', async () => {
  const scheduler = createFakeScheduler()
  const { document, cleanup } = await setupSearching({ initialNumbers: [10, 20, 30, 40], scheduler })

  try {
    const group = document.querySelector('#search-section [role="radiogroup"]')

    assert.equal(group.getAttribute('aria-label'), 'Tốc độ')

    document.querySelector('#search-target').value = '40'
    group.querySelector('input[value="2"]').checked = true
    document.querySelector('#search-run').click()

    assert.deepEqual(scheduler.scheduledDelays, [BASE_DELAY / 2])
  } finally {
    cleanup()
  }
})

test('Searching vẫn chạy và giữ trạng thái nút khi thay đổi tốc độ trong lúc chạy', async () => {
  const { document, cleanup } = await setupSearching({
    initialNumbers: [10, 20, 30, 40],
  })

  try {
    const targetInput = document.querySelector('#search-target')
    const fastest = document.querySelector('#search-section input[name="search-speed"][value="4"]')
    const runButton = document.querySelector('#search-run')
    const pauseButton = document.querySelector('#search-pause')
    const nextButton = document.querySelector('#search-next')

    targetInput.value = '40'
    targetInput.dispatchEvent(
      new document.defaultView.Event('change', { bubbles: true }),
    )

    runButton.click()

    assert.equal(runButton.disabled, true)
    assert.equal(pauseButton.disabled, false)

    fastest.checked = true
    fastest.dispatchEvent(new document.defaultView.Event('change', { bubbles: true }))

    assert.equal(runButton.disabled, true)
    assert.equal(nextButton.disabled, true)
    assert.equal(pauseButton.disabled, false)

    pauseButton.click()

    assert.equal(runButton.disabled, false)
    assert.equal(nextButton.disabled, false)
    assert.equal(pauseButton.disabled, true)
  } finally {
    cleanup()
  }
})

test('Searching không thực hiện bước tiếp theo khi mục tiêu không phải số', async () => {
  const { document, cleanup } = await setupSearching({
    initialNumbers: [10, 20, 30, 40],
  })

  try {
    const targetInput = document.querySelector('#search-target')
    const nextButton = document.querySelector('#search-next')
    const comparisons = document.querySelector('#search-comparisons')
    const message = document.querySelector('#search-message')

    targetInput.value = 'abc'
    targetInput.dispatchEvent(
      new document.defaultView.Event('change', { bubbles: true }),
    )

    nextButton.click()

    assert.equal(comparisons.textContent, '0')
    assert.equal(
      message.textContent,
      'Vui lòng nhập một giá trị số hợp lệ.',
    )
    assert.equal(nextButton.disabled, false)
  } finally {
    cleanup()
  }
})

test('Searching không chạy tự động khi mục tiêu là Infinity', async () => {
  const { document, cleanup } = await setupSearching({
    initialNumbers: [10, 20, 30, 40],
  })

  try {
    const targetInput = document.querySelector('#search-target')
    const runButton = document.querySelector('#search-run')
    const pauseButton = document.querySelector('#search-pause')
    const comparisons = document.querySelector('#search-comparisons')
    const message = document.querySelector('#search-message')

    targetInput.value = 'Infinity'
    targetInput.dispatchEvent(
      new document.defaultView.Event('change', { bubbles: true }),
    )

    runButton.click()

    assert.equal(comparisons.textContent, '0')
    assert.equal(
      message.textContent,
      'Vui lòng nhập một giá trị số hợp lệ trước khi tìm kiếm.',
    )
    assert.equal(runButton.disabled, false)
    assert.equal(pauseButton.disabled, true)
  } finally {
    cleanup()
  }
})

function selectSearchAlgorithm(document, algorithm) {
  const select = document.querySelector('#search-algorithm')

  select.value = algorithm
  select.dispatchEvent(
    new document.defaultView.Event('change', { bubbles: true }),
  )
}

function getSelectedSearchCards(document) {
  return [
    ...document.querySelectorAll('[data-search-algorithm].selected'),
  ].map((card) => card.dataset.searchAlgorithm)
}

test('tiêu đề và Big-O của Searching khớp với thuật toán trong dropdown', async () => {
  const { document, cleanup } = await setupSearching()

  try {
    const title = document.querySelector('#search-title')
    const complexity = document.querySelector('#search-complexity')

    selectSearchAlgorithm(document, 'binary')

    assert.equal(title?.textContent, 'Binary Search')
    assert.equal(complexity?.textContent, 'O(log n)')

    selectSearchAlgorithm(document, 'linear')

    assert.equal(title?.textContent, 'Linear Search')
    assert.equal(complexity?.textContent, 'O(n)')
  } finally {
    cleanup()
  }
})

test('đổi dropdown đồng bộ thẻ thuật toán tìm kiếm được chọn', async () => {
  const { document, cleanup } = await setupSearching()

  try {
    assert.deepEqual(getSelectedSearchCards(document), ['linear'])

    selectSearchAlgorithm(document, 'binary')
    assert.deepEqual(getSelectedSearchCards(document), ['binary'])

    selectSearchAlgorithm(document, 'linear')
    assert.deepEqual(getSelectedSearchCards(document), ['linear'])
  } finally {
    cleanup()
  }
})

function setSearchTarget(document, value, eventType = 'change') {
  const input = document.querySelector('#search-target')

  input.value = value
  input.dispatchEvent(
    new document.defaultView.Event(eventType, { bubbles: true }),
  )
}

function clickNextUntilDisabled(document, maxClicks = 50) {
  const nextButton = document.querySelector('#search-next')

  for (let i = 0; i < maxClicks && !nextButton.disabled; i++) {
    nextButton.click()
  }
}

const SORTED_NUMBERS = [10, 20, 30, 40, 50, 60, 70, 80, 90]

for (const algorithm of ['binary', 'linear']) {
  test(`${algorithm}: mục tiêu được chốt khi sinh bước, đổi giá trị ô nhập không kèm sự kiện không ảnh hưởng`, async () => {
    const { document, cleanup } = await setupSearching({
      initialNumbers: SORTED_NUMBERS,
    })

    try {
      selectSearchAlgorithm(document, algorithm)
      setSearchTarget(document, '80')

      document.querySelector('#search-next').click()

      // Giá trị đổi mà không có sự kiện nào (vd: script/autofill).
      document.querySelector('#search-target').value = '20'
      clickNextUntilDisabled(document)

      const expectedComparisons = algorithm === 'binary' ? '3' : '8'

      assert.equal(
        document.querySelector('#search-message').textContent,
        'Đã tìm thấy 80 tại vị trí 8.',
      )
      assert.equal(
        document.querySelector('#search-result').textContent,
        'Tìm thấy tại vị trí 8.',
      )
      assert.equal(
        document.querySelector('#search-comparisons').textContent,
        expectedComparisons,
      )
    } finally {
      cleanup()
    }
  })

  test(`${algorithm}: gõ mục tiêu mới khi đang tạm dừng đưa mô phỏng về ban đầu`, async () => {
    const { document, cleanup } = await setupSearching({
      initialNumbers: SORTED_NUMBERS,
    })

    try {
      selectSearchAlgorithm(document, algorithm)
      setSearchTarget(document, '80')

      document.querySelector('#search-next').click()
      assert.equal(document.querySelector('#search-comparisons').textContent, '1')
      assert.equal(document.querySelector('#search-previous').disabled, false)

      // Chỉ phát input (người dùng đang gõ, chưa rời ô nhập).
      setSearchTarget(document, '20', 'input')

      assert.equal(document.querySelector('#search-comparisons').textContent, '0')
      assert.equal(document.querySelector('#search-result').textContent, 'Chưa có kết quả.')
      assert.equal(
        document.querySelector('#search-message').textContent,
        'Nhập giá trị cần tìm, sau đó bắt đầu mô phỏng.',
      )
      assert.equal(document.querySelector('#search-previous').disabled, true)
      assert.equal(document.querySelector('#search-next').disabled, false)
      assert.equal(document.querySelector('#search-run').textContent.trim(), 'Chạy tìm kiếm')
    } finally {
      cleanup()
    }
  })

  test(`${algorithm}: gõ mục tiêu mới khi đang chạy dừng timer và về ban đầu`, async () => {
    const scheduler = createFakeScheduler()
    const { document, cleanup } = await setupSearching({
      initialNumbers: SORTED_NUMBERS,
      scheduler,
    })

    try {
      selectSearchAlgorithm(document, algorithm)
      setSearchTarget(document, '80')

      document.querySelector('#search-run').click()
      scheduler.advance(BASE_DELAY)
      assert.equal(document.querySelector('#search-comparisons').textContent, '1')

      setSearchTarget(document, '20', 'input')

      assert.equal(scheduler.pendingCount, 0)
      assert.equal(document.querySelector('#search-comparisons').textContent, '0')
      assert.equal(document.querySelector('#search-pause').disabled, true)
      assert.equal(document.querySelector('#search-run').textContent.trim(), 'Chạy tìm kiếm')
    } finally {
      cleanup()
    }
  })

  test(`${algorithm}: sau khi gõ mục tiêu mới, bộ đếm chỉ tính cho mục tiêu mới`, async () => {
    const { document, cleanup } = await setupSearching({
      initialNumbers: SORTED_NUMBERS,
    })

    try {
      selectSearchAlgorithm(document, algorithm)
      setSearchTarget(document, '80')

      document.querySelector('#search-next').click()
      setSearchTarget(document, '20', 'input')
      clickNextUntilDisabled(document)

      assert.equal(
        document.querySelector('#search-message').textContent,
        'Đã tìm thấy 20 tại vị trí 2.',
      )
      assert.equal(document.querySelector('#search-comparisons').textContent, '2')
    } finally {
      cleanup()
    }
  })
}

test('đổi tốc độ liên tục không làm mô phỏng Searching đứng yên', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] })

  const { document, cleanup } = await setupSearching({
    initialNumbers: SORTED_NUMBERS,
  })

  try {
    const normal = document.querySelector('#search-section input[name="search-speed"][value="1"]')

    normal.checked = true
    setSearchTarget(document, '90')
    document.querySelector('#search-run').click()

    // 16 sự kiện change, mỗi sự kiện cách nhau 130ms (ước của 650ms nên tick khớp mốc): tổng 2080ms, ba tick (650, 1300, 1950).
    for (let i = 0; i < 16; i++) {
      t.mock.timers.tick(130)
      normal.dispatchEvent(
        new document.defaultView.Event('change', { bubbles: true }),
      )
    }

    assert.equal(
      document.querySelector('#search-comparisons').textContent,
      '3',
    )
  } finally {
    cleanup()
  }
})

test('Searching có nút Bước trước quay lại bước đã xem', async () => {
  const { document, cleanup } = await setupSearching({
    initialNumbers: SORTED_NUMBERS,
  })

  try {
    const previousButton = document.querySelector('#search-previous')
    const comparisons = document.querySelector('#search-comparisons')

    assert.ok(previousButton, 'thiếu nút #search-previous')
    assert.equal(previousButton.disabled, true)

    selectSearchAlgorithm(document, 'linear')
    setSearchTarget(document, '40')

    document.querySelector('#search-next').click()
    document.querySelector('#search-next').click()
    assert.equal(comparisons.textContent, '2')
    assert.equal(previousButton.disabled, false)

    previousButton.click()
    assert.equal(comparisons.textContent, '1')

    previousButton.click()
    assert.equal(comparisons.textContent, '0')
    assert.equal(previousButton.disabled, true)
  } finally {
    cleanup()
  }
})

test('Bước trước từ kết quả cuối mở lại nút Bước tiếp theo', async () => {
  const { document, cleanup } = await setupSearching({
    initialNumbers: SORTED_NUMBERS,
  })

  try {
    selectSearchAlgorithm(document, 'linear')
    setSearchTarget(document, '10')

    document.querySelector('#search-next').click()
    assert.equal(document.querySelector('#search-next').disabled, true)

    document.querySelector('#search-previous').click()

    assert.equal(document.querySelector('#search-next').disabled, false)
    assert.equal(document.querySelector('#search-result').textContent, 'Chưa có kết quả.')
  } finally {
    cleanup()
  }
})

test('Searching chạy hết thì nút Run thành Chạy lại và chạy lại từ đầu', async () => {
  const scheduler = createFakeScheduler()
  const { document, cleanup } = await setupSearching({
    initialNumbers: SORTED_NUMBERS,
    scheduler,
  })

  try {
    const runButton = document.querySelector('#search-run')
    const comparisons = document.querySelector('#search-comparisons')

    selectSearchAlgorithm(document, 'linear')
    setSearchTarget(document, '30')

    runButton.click()
    scheduler.advance(BASE_DELAY * 3)

    assert.equal(comparisons.textContent, '3')
    assert.equal(runButton.textContent.trim(), 'Chạy lại')
    assert.equal(runButton.disabled, false)
    assert.equal(scheduler.pendingCount, 0)

    runButton.click()
    assert.equal(comparisons.textContent, '0')

    scheduler.advance(BASE_DELAY)
    assert.equal(comparisons.textContent, '1')
  } finally {
    cleanup()
  }
})

// --- Learning Panel của Searching ---

function getSearchComplexity(document) {
  return ['best', 'average', 'worst', 'space'].map(
    (name) => document.querySelector(`#search-complexity-${name}`).textContent,
  )
}

function getSearchPseudocodeLines(document) {
  return [...document.querySelectorAll('#search-learning-pseudocode .pseudocode-line')].map(
    (line) => line.textContent,
  )
}

const expectedLinearLearning = {
  description: "Duyệt mảng số hữu hạn từ trái sang phải, so sánh bằng === với giá trị cần tìm đã chốt. Kết quả là chỉ số xuất hiện đầu tiên (từ 0), hoặc -1 nếu không thấy. UI hiển thị vị trí từ 1.",
  advantages: "Không cần mảng đã sắp xếp. Với n phần tử, khớp tại chỉ số k cần C=k+1 phép so sánh. Khi n≥1, tốt nhất Θ(1). Lõi dùng O(1) bộ nhớ phụ.",
  disadvantages: "Xấu nhất cần n phép so sánh, Θ(n) khi n≥1. Tìm thành công với n≥1 giá trị phân biệt, chọn đều giá trị cần tìm: E[C]=(n+1)/2, trung bình Θ(n). Dữ liệu cố định của S bước tốn O(S) đơn vị nhớ, không tính chuỗi thông báo, DOM và bản sao mảng ở UI."
}

const expectedBinaryLearning = {
  "description": "Mảng số hữu hạn đã sắp xếp không giảm; giá trị cần tìm được chốt. Khớp còn lại nằm trong [left, right]. Xét mid rồi thu hẹp biên; left > right là không thấy. Trả chỉ số từ 0 hoặc -1; UI đếm từ 1.",
  "advantages": "Với n≥1, tối đa ⌊log₂ n⌋ + 1 lần xét mid; tốt nhất Θ(1), xấu nhất Θ(log n). Lõi dùng O(1) bộ nhớ phụ.",
  "disadvantages": "Trùng có thể trả bất kỳ vị trí khớp. Tìm thành công với n≥1 giá trị phân biệt, chọn đều giá trị cần tìm: trung bình Θ(log n). Metadata cố định của S bước tốn O(S); không tính thông báo, DOM, copy/sort ở UI."
}

function getSearchLearning(document) {
  return Object.fromEntries(['description', 'advantages', 'disadvantages'].map(
    (name) => [name, document.querySelector(`#search-learning-${name}`).textContent],
  ))
}

test('Learning Panel Searching hiển thị lý thuyết và Big-O của Linear Search', async () => {
  const { linearSearchPseudocode } = await import('../src/algorithms/linearSearch.js')
  const { window, document, cleanup } = await setupSearching()

  try {
    selectSearchAlgorithm(document, 'linear')

    assert.equal(document.querySelector('#search-complexity-title').textContent, 'LINEAR SEARCH')
    assert.deepEqual(getSearchComplexity(document), ['O(1)', 'O(n)', 'O(n)', 'O(1)'])
    assert.deepEqual([...document.querySelectorAll('#search-complexity-panel .complexity-card p')].map((el) => el.textContent), ["Phần tử được xét đầu tiên chính là giá trị cần tìm.","Tìm thành công với n≥1 giá trị phân biệt; chọn đều giá trị cần tìm.","Cận chi phí lõi lớn nhất; không phải mọi lần không tìm thấy đều đạt cận này.","Chỉ tính lõi; không gồm copy/sort, trace và DOM."], 'AC2: card Searching phải nêu mô hình average và cận worst')
    assert.deepEqual(getSearchPseudocodeLines(document), linearSearchPseudocode)
    assert.match(document.querySelector('#search-learning-description').textContent, /xuất hiện đầu tiên/)
    assert.match(document.querySelector('#search-learning-advantages').textContent, /không cần mảng đã sắp xếp/i)
    assert.notEqual(document.querySelector('#search-learning-disadvantages').textContent, '')
    const learning = getSearchLearning(document)
    assert.match(learning.disadvantages, /chọn đều giá trị cần tìm/, 'Average cần giả định chọn đều giá trị cần tìm')
    assert.match(learning.disadvantages, /Dữ liệu cố định của S bước tốn O\(S\) đơn vị nhớ/, 'Trace cần O(S) theo mô hình dữ liệu bước cố định')
    assert.deepEqual(learning, expectedLinearLearning, 'Linear phải hiển thị đúng ba chuỗi đã duyệt')

  } finally {
    cleanup()
  }
})

test('Learning Panel Searching hiển thị lý thuyết và Big-O của Binary Search', async () => {
  const { binarySearchPseudocode } = await import('../src/algorithms/binarySearch.js')
  const { window, document, cleanup } = await setupSearching()

  try {
    selectSearchAlgorithm(document, 'binary')

    assert.equal(document.querySelector('#search-complexity-title').textContent, 'BINARY SEARCH')
    assert.deepEqual(getSearchComplexity(document), ['O(1)', 'O(log n)', 'O(log n)', 'O(1)'])
    assert.deepEqual([...document.querySelectorAll('#search-complexity-panel .complexity-card p')].map((el) => el.textContent), ["Phần tử được xét đầu tiên chính là giá trị cần tìm.","Tìm thành công với n≥1 giá trị phân biệt; chọn đều giá trị cần tìm.","Cận chi phí lõi lớn nhất; không phải mọi lần không tìm thấy đều đạt cận này.","Chỉ tính lõi; không gồm copy/sort, trace và DOM."], 'AC2: card Searching phải nêu mô hình average và cận worst')
    assert.deepEqual(getSearchPseudocodeLines(document), binarySearchPseudocode)
    assert.match(document.querySelector('#search-learning-description').textContent, /đã sắp xếp/)
    // Có phần tử trùng thì Binary Search có thể trả về bất kỳ vị trí khớp nào.
    assert.match(document.querySelector('#search-learning-disadvantages').textContent, /bất kỳ vị trí/)
    assert.match(document.querySelector('#search-learning-advantages').textContent, /⌊log₂ n⌋ \+ 1/)
    const learning = getSearchLearning(document)
    assert.match(learning.disadvantages, /chọn đều giá trị cần tìm/, 'Average Binary cần giả định chọn đều giá trị cần tìm')
    assert.match(learning.disadvantages, /Metadata cố định của S bước tốn O\(S\)/, 'Trace Binary cần metadata O(S)')
    assert.deepEqual(learning, expectedBinaryLearning, 'Binary phải hiển thị đúng ba chuỗi đã duyệt')
  } finally {
    cleanup()
  }
})

test('đổi lại Linear Search thì Learning Panel quay về nội dung Linear', async () => {
  const { linearSearchPseudocode } = await import('../src/algorithms/linearSearch.js')
  const { binarySearchPseudocode } = await import('../src/algorithms/binarySearch.js')
  const { window, document, cleanup } = await setupSearching()

  try {
    selectSearchAlgorithm(document, 'binary')
    const binaryLearning = getSearchLearning(document)
    assert.deepEqual(binaryLearning, expectedBinaryLearning, 'Binary ban đầu phải đúng ba chuỗi đã duyệt')
    const binaryCards = getSearchComplexity(document)
    const binaryLines = getSearchPseudocodeLines(document)
    selectSearchAlgorithm(document, 'linear')

    assert.equal(document.querySelector('#search-complexity-title').textContent, 'LINEAR SEARCH')
    assert.equal(getSearchPseudocodeLines(document).length, 4)
    assert.deepEqual(getSearchLearning(document), expectedLinearLearning, 'Linear không giữ nội dung Binary')
    assert.deepEqual(getSearchComplexity(document), ['O(1)', 'O(n)', 'O(n)', 'O(1)'])
    assert.deepEqual(getSearchPseudocodeLines(document), linearSearchPseudocode)

    selectSearchAlgorithm(document, 'binary')
    assert.equal(document.querySelector('#search-complexity-title').textContent, 'BINARY SEARCH')
    assert.deepEqual(getSearchLearning(document), binaryLearning, 'Binary không bị rò nội dung Linear')
    assert.deepEqual(getSearchComplexity(document), binaryCards)
    assert.deepEqual(getSearchPseudocodeLines(document), binaryLines)
    assert.deepEqual(getSearchPseudocodeLines(document), binarySearchPseudocode)
  } finally {
    cleanup()
  }
})

// --- Searching: tô mã giả và hiển thị mục tiêu / giá trị đang xét từ dữ liệu bước ---

function getSearchActiveLines(document) {
  return [...document.querySelectorAll('#search-learning-pseudocode .pseudocode-line.is-active')].map(
    (line) => ({ line: Number(line.dataset.line), ariaCurrent: line.getAttribute('aria-current') }),
  )
}

function getSearchStepInfo(document) {
  return {
    target: document.querySelector('#search-target-value').textContent,
    current: document.querySelector('#search-current-value').textContent,
  }
}

function lockTarget(document, value) {
  const input = document.querySelector('#search-target')

  input.value = value
  input.dispatchEvent(new document.defaultView.Event('change', { bubbles: true }))
}

const nineNumbers = [10, 20, 30, 40, 50, 60, 70, 80, 90]

test('Linear Search tô dòng mã giả và hiển thị giá trị đang xét theo từng bước', async () => {
  const { document, cleanup } = await setupSearching({ initialNumbers: nineNumbers })

  try {
    selectSearchAlgorithm(document, 'linear')
    lockTarget(document, '95')

    const next = document.querySelector('#search-next')

    assert.deepEqual(getSearchActiveLines(document), [])
    assert.deepEqual(getSearchStepInfo(document), { target: '—', current: '—' })

    next.click()
    assert.deepEqual(getSearchActiveLines(document), [{ line: 2, ariaCurrent: 'step' }])
    assert.deepEqual(getSearchStepInfo(document), { target: '95', current: '10 (vị trí 1)' })

    for (let i = 1; i < nineNumbers.length; i++) next.click()
    assert.deepEqual(getSearchActiveLines(document), [{ line: 2, ariaCurrent: 'step' }])
    assert.deepEqual(getSearchStepInfo(document), { target: '95', current: '90 (vị trí 9)' })

    next.click()
    assert.deepEqual(getSearchActiveLines(document), [{ line: 4, ariaCurrent: 'step' }])
    assert.deepEqual(getSearchStepInfo(document), { target: '95', current: '—' })

    document.querySelector('#search-previous').click()
    assert.deepEqual(getSearchActiveLines(document), [{ line: 2, ariaCurrent: 'step' }])
  } finally {
    cleanup()
  }
})

test('Binary Search [42] tìm 99 tô dòng 7 rồi dòng 10', async () => {
  const { document, cleanup } = await setupSearching({ initialNumbers: [42] })

  try {
    selectSearchAlgorithm(document, 'binary')
    lockTarget(document, '99')

    const next = document.querySelector('#search-next')

    next.click()
    assert.deepEqual(getSearchActiveLines(document), [{ line: 7, ariaCurrent: 'step' }])
    assert.deepEqual(getSearchStepInfo(document), { target: '99', current: '42 (vị trí 1)' })

    next.click()
    assert.deepEqual(getSearchActiveLines(document), [{ line: 10, ariaCurrent: 'step' }])
  } finally {
    cleanup()
  }
})

test('gõ mục tiêu mới hoặc Đặt lại thì bỏ tô mã giả và xóa mục tiêu đã chốt', async () => {
  const { document, cleanup } = await setupSearching({ initialNumbers: nineNumbers })

  try {
    selectSearchAlgorithm(document, 'linear')
    lockTarget(document, '30')
    document.querySelector('#search-next').click()
    assert.equal(getSearchActiveLines(document).length, 1)

    const input = document.querySelector('#search-target')
    input.value = '3'
    input.dispatchEvent(new document.defaultView.Event('input', { bubbles: true }))

    assert.deepEqual(getSearchActiveLines(document), [])
    assert.deepEqual(getSearchStepInfo(document), { target: '—', current: '—' })

    lockTarget(document, '30')
    document.querySelector('#search-next').click()
    document.querySelector('#search-reset').click()

    assert.deepEqual(getSearchActiveLines(document), [])
    assert.deepEqual(getSearchStepInfo(document), { target: '—', current: '—' })
  } finally {
    cleanup()
  }
})

test('Searching chạy tự động thì dòng được tô đi theo từng tick', async () => {
  const scheduler = createFakeScheduler()
  const { document, cleanup } = await setupSearching({ initialNumbers: nineNumbers, scheduler })

  try {
    selectSearchAlgorithm(document, 'binary')
    lockTarget(document, '20')
    document.querySelector('#search-run').click()

    const speed = BASE_DELAY

    scheduler.advance(speed)
    assert.deepEqual(getSearchActiveLines(document), [{ line: 9, ariaCurrent: 'step' }])

    scheduler.advance(speed)
    assert.deepEqual(getSearchActiveLines(document), [{ line: 5, ariaCurrent: 'step' }])
    assert.deepEqual(getSearchStepInfo(document), { target: '20', current: '20 (vị trí 2)' })
  } finally {
    cleanup()
  }
})

// Chú giải màu của Tìm kiếm phải theo thuật toán đang chọn: Linear dùng is-checked (không bao giờ is-eliminated),
// Binary dùng is-eliminated (không bao giờ is-checked). Các mục bị ẩn bằng thuộc tính hidden.
const LEGEND_LINEAR = ['Đang kiểm tra (viền dày, ▶)', 'Đã kiểm tra (viền nét đứt)', 'Tìm thấy (khung kép, ✓)']
const LEGEND_BINARY = ['Đang kiểm tra (viền dày, ▶)', 'Đã loại bỏ (nét đứt, mờ)', 'Tìm thấy (khung kép, ✓)']

const visibleLegend = (document) => [...document.querySelectorAll('#search-legend [data-algorithms]')]
  .filter((item) => !item.hidden)
  .map((item) => item.textContent.replace(/\s+/g, ' ').trim())

function chooseAlgorithm(app, algorithm) {
  const select = app.document.querySelector('#search-algorithm')
  select.value = algorithm
  select.dispatchEvent(new app.window.Event('change'))
}

test('chú giải Tìm kiếm: Linear hiện 3 mục (không có "Đã loại bỏ"), Binary hiện 3 mục (không có "Đã kiểm tra")', async () => {
  const app = await setupSearching()

  try {
    assert.deepEqual(visibleLegend(app.document), LEGEND_LINEAR, 'mặc định là Linear Search')
    chooseAlgorithm(app, 'binary')
    assert.deepEqual(visibleLegend(app.document), LEGEND_BINARY)
    chooseAlgorithm(app, 'linear')
    assert.deepEqual(visibleLegend(app.document), LEGEND_LINEAR)
  } finally {
    app.cleanup()
  }
})

test('chú giải Tìm kiếm không rò trạng thái khi chuyển qua lại Linear và Binary nhiều lần (kể cả giữa lúc đang chạy)', async () => {
  const app = await setupSearching()

  try {
    const { document, window } = app
    const expected = { linear: LEGEND_LINEAR, binary: LEGEND_BINARY }
    const sequence = ['binary', 'linear', 'linear', 'binary', 'binary', 'linear', 'binary', 'linear']

    for (const [index, algorithm] of sequence.entries()) {
      chooseAlgorithm(app, algorithm)
      assert.deepEqual(visibleLegend(document), expected[algorithm], `lần chuyển ${index + 1} sang ${algorithm}`)

      if (index % 2 === 0) {
        const targetInput = document.querySelector('#search-target')
        targetInput.value = document.querySelector('#search-array .search-cell').textContent
        targetInput.dispatchEvent(new window.Event('change'))
        document.querySelector('#search-next').click()
        assert.deepEqual(visibleLegend(document), expected[algorithm], `sau khi chạy một bước (${algorithm})`)
      }
    }
  } finally {
    app.cleanup()
  }
})

test('chú giải Tìm kiếm khớp đúng các trạng thái ô mà từng thuật toán thực sự dùng (đối chiếu từ lần chạy thật)', async () => {
  const stateOf = { 'Đang kiểm tra': 'is-current', 'Đã kiểm tra': 'is-checked', 'Đã loại bỏ': 'is-eliminated', 'Tìm thấy': 'is-found' }

  for (const algorithm of ['linear', 'binary']) {
    const app = await setupSearching()

    try {
      const { document, window } = app
      chooseAlgorithm(app, algorithm)
      const values = [...document.querySelectorAll('#search-array .search-cell')].map((cell) => cell.textContent)
      const used = new Set()

      for (const target of [values[0], values[values.length - 1], values[Math.floor(values.length / 2)], '5']) {
        const targetInput = document.querySelector('#search-target')
        targetInput.value = target
        targetInput.dispatchEvent(new window.Event('change'))
        document.querySelector('#search-reset').click()

        for (let step = 0; step < 30; step++) {
          document.querySelector('#search-next').click()
          for (const cell of document.querySelectorAll('#search-array .search-cell')) {
            for (const name of cell.classList) if (name.startsWith('is-')) used.add(name)
          }
        }
      }

      // Nhãn có phần ký hiệu trong ngoặc ('Đang kiểm tra (viền dày, ▶)'): so khớp theo tên trạng thái ở trước dấu ngoặc.
      const legendStates = visibleLegend(document).map((label) => stateOf[label.split(' (')[0]])
      assert.deepEqual([...used].sort(), [...legendStates].sort(), `${algorithm}: trạng thái ô đã dùng so với chú giải đang hiện`)
    } finally {
      app.cleanup()
    }
  }
})

// --- Ký hiệu ngoài màu trong ô Tìm kiếm (R4): ▶ ở ô đang kiểm tra, ✓ ở ô tìm thấy ---
const SEARCH_MARKER_OF = { 'is-current': '▶', 'is-found': '✓' }

function searchCellMarkers(document) {
  return [...document.querySelectorAll('#search-array .search-cell')].map((cell, index) => ({
    index,
    state: ['is-current', 'is-found', 'is-checked', 'is-eliminated'].find((name) => cell.classList.contains(name)) ?? 'plain',
    // Glyph nằm ở data-marker (CSS vẽ bằng ::before): textContent của marker rỗng và textContent của ô vẫn là giá trị.
    value: cell.textContent,
    markers: [...cell.querySelectorAll('.search-cell-marker')].map((marker) => ({
      text: marker.dataset.marker,
      ariaHidden: marker.getAttribute('aria-hidden'),
      ownText: marker.textContent,
    })),
  }))
}

test('Tìm kiếm: ở mọi bước, ▶ chỉ nằm ở ô đang kiểm tra và ✓ chỉ ở ô tìm thấy (Linear và Binary, nhiều mục tiêu)', async () => {
  for (const algorithm of ['linear', 'binary']) {
    const app = await setupSearching()

    try {
      const { document } = app

      chooseAlgorithm(app, algorithm)

      const values = [...document.querySelectorAll('#search-array .search-cell')].map((cell) => cell.textContent)

      for (const target of [values[0], values[values.length - 1], values[Math.floor(values.length / 2)], '5']) {
        setSearchTarget(app.document, target)
        document.querySelector('#search-reset').click()

        for (let step = 0; step < 30; step++) {
          document.querySelector('#search-next').click()

          for (const cell of searchCellMarkers(document)) {
            const want = SEARCH_MARKER_OF[cell.state]

            assert.equal(cell.value, values[cell.index], `${algorithm}: giá trị ô ${cell.index + 1} không dính ký hiệu`)

            assert.deepEqual(
              cell.markers,
              want === undefined ? [] : [{ text: want, ariaHidden: 'true', ownText: '' }],
              `${algorithm}, mục tiêu ${target}, bước ${step + 1}, ô ${cell.index + 1} (${cell.state})`,
            )
          }
        }
      }
    } finally {
      app.cleanup()
    }
  }
})

test('Linear Search: marker chuyển từ ▶ sang ✓ ở bước tìm thấy, không còn ▶ cũ', async () => {
  const app = await setupSearching()

  try {
    const { document } = app
    const values = [...document.querySelectorAll('#search-array .search-cell')].map((cell) => cell.textContent)
    // Giá trị xuất hiện lần đầu ở vị trí >= 1 để có ít nhất một bước đang kiểm tra trước bước tìm thấy.
    const foundAt = values.findIndex((value, index) => index >= 1 && values.indexOf(value) === index)

    setSearchTarget(app.document, values[foundAt])

    const markerList = () => searchCellMarkers(document)
      .filter((cell) => cell.markers.length > 0)
      .map((cell) => ({ index: cell.index, text: cell.markers[0].text }))

    // Dò tay: bước k (k <= foundAt) con trỏ ▶ ở ô k; bước foundAt + 1 là bước tìm thấy, ✓ ở ô foundAt.
    for (let step = 1; step <= foundAt; step++) {
      document.querySelector('#search-next').click()
      assert.deepEqual(markerList(), [{ index: step, text: '▶' }], `bước ${step}`)
    }

    document.querySelector('#search-next').click()
    assert.deepEqual(markerList(), [{ index: foundAt, text: '✓' }], 'bước tìm thấy: chỉ còn ✓, không còn ▶')
  } finally {
    app.cleanup()
  }
})

test('Tìm kiếm không thấy mục tiêu: bước cuối không còn marker nào (Linear và Binary)', async () => {
  for (const algorithm of ['linear', 'binary']) {
    const app = await setupSearching()

    try {
      const { document } = app

      chooseAlgorithm(app, algorithm)
      setSearchTarget(app.document, '5')

      for (let step = 0; step < 30; step++) {
        document.querySelector('#search-next').click()
      }

      assert.equal(document.querySelector('#search-result').textContent, 'Không tìm thấy giá trị.')
      assert.deepEqual(
        searchCellMarkers(document).filter((cell) => cell.markers.length > 0),
        [],
        `${algorithm}: không còn marker sau khi kết luận không tìm thấy`,
      )
    } finally {
      app.cleanup()
    }
  }
})

const EXPECTED_COMPARE_NOTE = "Chỉ đếm số lần xét phần tử; không tính thời gian, copy hay sắp xếp. Linear dùng mảng hiện tại; Binary dùng bản đã sắp xếp. Khi đang chọn Binary, mảng hiện tại cũng đã được sắp xếp."

test('AC2 Compare: chín oracle literal, reopen và không đổi dữ liệu', async () => {
  const cases = [
    { input: [3, 1, 2], target: 3, algorithm: 'linear', current: [3, 1, 2], sorted: [1, 2, 3],
      counts: ['1', '2'], positions: ['Vị trí 1 trong mảng gốc', 'Vị trí 3 trong mảng đã sắp xếp'],
      conclusion: 'Linear Search sử dụng ít phép so sánh hơn trong lần thử này.' },
    { input: [3, 1, 2], target: 2, algorithm: 'linear', current: [3, 1, 2], sorted: [1, 2, 3],
      counts: ['3', '1'], positions: ['Vị trí 3 trong mảng gốc', 'Vị trí 2 trong mảng đã sắp xếp'],
      conclusion: 'Binary Search sử dụng ít phép so sánh hơn trong lần thử này.' },
    { input: [5, 2, 2, 1], target: 2, algorithm: 'linear', current: [5, 2, 2, 1], sorted: [1, 2, 2, 5],
      counts: ['2', '1'], positions: ['Vị trí 2 trong mảng gốc', 'Vị trí 2 trong mảng đã sắp xếp'],
      conclusion: 'Binary Search sử dụng ít phép so sánh hơn trong lần thử này.' },
    { input: [2, 5, 2, 2, 1], target: 2, algorithm: 'linear', current: [2, 5, 2, 2, 1], sorted: [1, 2, 2, 2, 5],
      counts: ['1', '1'], positions: ['Vị trí 1 trong mảng gốc', 'Vị trí 3 trong mảng đã sắp xếp'],
      conclusion: 'Hai thuật toán sử dụng số phép so sánh bằng nhau trong lần thử này.' },
    { input: [3, 1, 2], target: 9, algorithm: 'linear', current: [3, 1, 2], sorted: [1, 2, 3],
      counts: ['3', '2'], positions: ['Không tìm thấy', 'Không tìm thấy'],
      conclusion: 'Cả hai thuật toán đều không tìm thấy giá trị cần tìm.' },
    { input: [], target: 7, algorithm: 'linear', current: [], sorted: [],
      counts: ['0', '0'], positions: ['Không tìm thấy', 'Không tìm thấy'],
      conclusion: 'Cả hai thuật toán đều không tìm thấy giá trị cần tìm.' },
    { input: [7], target: 7, algorithm: 'linear', current: [7], sorted: [7],
      counts: ['1', '1'], positions: ['Vị trí 1 trong mảng gốc', 'Vị trí 1 trong mảng đã sắp xếp'],
      conclusion: 'Hai thuật toán sử dụng số phép so sánh bằng nhau trong lần thử này.' },
    { input: [7], target: 9, algorithm: 'linear', current: [7], sorted: [7],
      counts: ['1', '1'], positions: ['Không tìm thấy', 'Không tìm thấy'],
      conclusion: 'Cả hai thuật toán đều không tìm thấy giá trị cần tìm.' },
    { input: [3, 1, 2], target: 3, algorithm: 'binary', current: [1, 2, 3], sorted: [1, 2, 3],
      counts: ['3', '2'], positions: ['Vị trí 3 trong mảng gốc', 'Vị trí 3 trong mảng đã sắp xếp'],
      conclusion: 'Binary Search sử dụng ít phép so sánh hơn trong lần thử này.' },
  ]
  for (const fixture of cases) {
    const original = [...fixture.input]
    const app = await setupSearching({ initialNumbers: fixture.input })
    try {
      const { document, window } = app
      const algorithm = document.querySelector('#search-algorithm')
      algorithm.value = fixture.algorithm
      algorithm.dispatchEvent(new window.Event('change', { bubbles: true }))
      const target = document.querySelector('#search-target')
      target.value = String(fixture.target)
      target.dispatchEvent(new window.Event('change', { bubbles: true }))
      const panel = document.querySelector('#search-comparison')
      const button = document.querySelector('#search-compare')
      const readNumbers = () => [...document.querySelectorAll('#search-array .search-cell')].map((el) => Number(el.textContent))
      const readResult = () => ({
        counts: ['#linear-comparisons', '#binary-comparisons'].map((id) => document.querySelector(id).textContent),
        positions: ['#linear-position', '#binary-position'].map((id) => document.querySelector(id).textContent),
        conclusion: document.querySelector('#comparison-conclusion').textContent,
        sorted: [...document.querySelectorAll('#comparison-array .search-cell')].map((el) => Number(el.textContent)),
      })
      assert.equal(document.querySelector('[data-compare-cost-note]')?.textContent ?? '', EXPECTED_COMPARE_NOTE,
        'AC2: ghi chú Compare phải loại chi phí sort')
      assert.deepEqual(readNumbers(), fixture.current, 'AC2: mảng hiện tại đúng chế độ')
      assert.equal(panel.hidden, true)
      assert.equal(button.getAttribute('aria-expanded'), 'false')
      button.click()
      assert.equal(panel.hidden, false)
      assert.equal(button.getAttribute('aria-expanded'), 'true')
      assert.deepEqual(readResult().counts, fixture.counts, 'AC2: Compare counts khớp oracle literal')
      assert.deepEqual(readResult().positions, fixture.positions, 'AC2: Compare positions khớp oracle literal')
      assert.equal(readResult().conclusion, fixture.conclusion, 'AC2: Compare kết luận đúng lần thử')
      assert.deepEqual(readResult().sorted, fixture.sorted, 'AC2: mảng Compare đã sắp xếp')
      const firstResult = readResult()
      assert.deepEqual(readNumbers(), fixture.current, 'AC2: Compare không đổi mảng hiện tại')
      button.click()
      assert.equal(panel.hidden, true)
      assert.equal(button.getAttribute('aria-expanded'), 'false')
      button.click()
      assert.equal(panel.hidden, false)
      assert.equal(button.getAttribute('aria-expanded'), 'true')
      assert.deepEqual(readResult(), firstResult, 'AC2: reopen giữ đúng kết quả')
      assert.deepEqual(readNumbers(), fixture.current, 'AC2: reopen không đổi dữ liệu')
      assert.deepEqual(fixture.input, original, 'AC2: không sửa input caller')
    } finally { app.cleanup() }
  }
})

function assertComparisonExpanded(document, expanded, context) {
  const panel = document.querySelector('#search-comparison')
  const button = document.querySelector('#search-compare')
  assert.equal(panel.hidden, !expanded, `C-01: ${context} (hidden)`)
  assert.equal(button.getAttribute('aria-expanded'), String(expanded), `C-01: ${context} (aria-expanded)`)
}

function readComparisonCounts(document) {
  return ['#linear-comparisons', '#binary-comparisons'].map((id) => document.querySelector(id).textContent)
}

function readSearchNumbers(document) {
  return [...document.querySelectorAll('#search-array .search-cell')].map((cell) => Number(cell.textContent))
}

test('C-01: đổi mục tiêu hợp lệ đóng bảng và tính lại khi mở', async () => {
  const scheduler = createFakeScheduler()
  const { document, cleanup } = await setupSearching({ initialNumbers: [3, 1, 2], scheduler })
  try {
    const button = document.querySelector('#search-compare')
    const target = document.querySelector('#search-target')
    const run = document.querySelector('#search-run')
    const slider = document.querySelector('#search-step-slider')
    for (const eventType of ['input', 'change']) {
      setSearchTarget(document, '3')
      target.focus()
      button.click()
      assertComparisonExpanded(document, true, 'mở bảng cho mục tiêu 3')
      assert.deepEqual(readComparisonCounts(document), ['1', '2'])
      run.click()
      assert.equal(scheduler.pendingCount, 1, 'đã lên lịch mô phỏng')

      setSearchTarget(document, '2', eventType)
      assert.equal(scheduler.pendingCount, 0, 'đổi mục tiêu hủy timer')
      assert.equal(slider.disabled, true, 'đổi mục tiêu bỏ các bước cũ')
      assert.ok(document.activeElement === target, 'giữ focus tại ô mục tiêu')
      assertComparisonExpanded(document, false, `đổi mục tiêu qua ${eventType} phải đóng bảng`)

      button.click()
      assertComparisonExpanded(document, true, 'mở lại bảng cho mục tiêu 2')
      assert.deepEqual(readComparisonCounts(document), ['3', '1'])
      assert.equal(document.querySelector('#linear-position').textContent, 'Vị trí 3 trong mảng gốc')
      assert.equal(document.querySelector('#binary-position').textContent, 'Vị trí 2 trong mảng đã sắp xếp')
      assert.equal(document.querySelector('#comparison-conclusion').textContent,
        'Binary Search sử dụng ít phép so sánh hơn trong lần thử này.')
      button.click()
    }
  } finally {
    cleanup()
  }
})

test('C-01: mục tiêu rỗng hoặc không hữu hạn đóng bảng và chặn mở lại', async () => {
  const { document, cleanup } = await setupSearching({ initialNumbers: [3, 1, 2] })
  try {
    const button = document.querySelector('#search-compare')
    for (const [value, eventType] of [['', 'input'], ['1e309', 'change']]) {
      setSearchTarget(document, '3')
      button.click()
      assertComparisonExpanded(document, true, 'bảng ban đầu đang mở')
      assert.deepEqual(readComparisonCounts(document), ['1', '2'])

      setSearchTarget(document, value, eventType)
      const scenario = value === '' ? 'mục tiêu rỗng' : 'mục tiêu không hữu hạn'
      assertComparisonExpanded(document, false, `${scenario} phải đóng bảng`)
      button.click()
      assertComparisonExpanded(document, false, `${scenario} phải chặn mở lại`)
      assert.equal(document.querySelector('#search-message').textContent,
        'Vui lòng nhập một giá trị số hợp lệ trước khi so sánh.')
    }
  } finally {
    cleanup()
  }
})

test('C-01: tạo mảng khác đóng bảng và lần mở lại dùng mảng mới', async (t) => {
  const { document, cleanup } = await setupSearching()
  try {
    const button = document.querySelector('#search-compare')
    const newArray = document.querySelector('#search-new-array')
    function createArray(randomValue) {
      const random = t.mock.method(Math, 'random', () => randomValue)
      try {
        newArray.click()
      } finally {
        random.mock.restore()
      }
    }

    createArray(0)
    assert.deepEqual(readSearchNumbers(document), Array(12).fill(10))
    setSearchTarget(document, '10')
    button.click()
    assertComparisonExpanded(document, true, 'mở bảng cho mảng đầu')
    assert.deepEqual(readComparisonCounts(document), ['1', '1'])

    createArray(0.999)
    assert.deepEqual(readSearchNumbers(document), Array(12).fill(100))
    assertComparisonExpanded(document, false, 'mảng mới phải đóng bảng')
    button.click()
    assertComparisonExpanded(document, true, 'mở lại bảng cho mảng mới')
    assert.deepEqual(readComparisonCounts(document), ['12', '3'])
    assert.deepEqual(
      [...document.querySelectorAll('#comparison-array .search-cell')].map((cell) => Number(cell.textContent)),
      Array(12).fill(100),
    )
  } finally {
    cleanup()
  }
})

test('C-01: chuyển Linear sang Binary đóng bảng và giữ focus tại dropdown', async () => {
  const scheduler = createFakeScheduler()
  const { document, cleanup } = await setupSearching({ initialNumbers: [3, 1, 2], scheduler })
  try {
    const button = document.querySelector('#search-compare')
    const select = document.querySelector('#search-algorithm')
    const slider = document.querySelector('#search-step-slider')
    setSearchTarget(document, '3')
    button.click()
    assertComparisonExpanded(document, true, 'mở bảng khi đang chọn Linear')
    assert.deepEqual(readComparisonCounts(document), ['1', '2'])
    document.querySelector('#search-run').click()
    assert.equal(scheduler.pendingCount, 1, 'đã lên lịch mô phỏng Linear')
    select.focus()

    selectSearchAlgorithm(document, 'binary')
    assert.deepEqual(readSearchNumbers(document), [1, 2, 3])
    assert.equal(scheduler.pendingCount, 0, 'đổi thuật toán hủy timer cũ')
    assert.equal(slider.disabled, true, 'đổi thuật toán bỏ các bước cũ')
    assert.ok(document.activeElement === select, 'giữ focus tại dropdown')
    assertComparisonExpanded(document, false, 'đổi thuật toán phải đóng bảng')
    button.click()
    assertComparisonExpanded(document, true, 'mở lại bảng khi đang chọn Binary')
    assert.deepEqual(readComparisonCounts(document), ['3', '2'])
  } finally {
    cleanup()
  }
})

test('C-01 control: mở và đóng bảng thủ công giữ bước, timer và focus', async () => {
  const scheduler = createFakeScheduler()
  const { document, cleanup } = await setupSearching({ initialNumbers: [3, 1, 2], scheduler })
  try {
    const button = document.querySelector('#search-compare')
    const slider = document.querySelector('#search-step-slider')
    const comparisons = document.querySelector('#search-comparisons')
    setSearchTarget(document, '2')
    document.querySelector('#search-run').click()
    scheduler.advance(BASE_DELAY)
    assert.equal(slider.value, '1', 'mô phỏng đã tới bước 1')
    assert.equal(comparisons.textContent, '1')
    assert.equal(scheduler.pendingCount, 1)
    assertComparisonExpanded(document, false, 'bảng ban đầu đóng')
    button.focus()

    for (const expanded of [true, false, true]) {
      button.click()
      assertComparisonExpanded(document, expanded, 'toggle thủ công')
      assert.equal(slider.value, '1', 'toggle giữ bước hiện tại')
      assert.equal(comparisons.textContent, '1', 'toggle giữ bộ đếm mô phỏng')
      assert.equal(scheduler.pendingCount, 1, 'toggle giữ timer đang hoạt động')
      assert.ok(document.activeElement === button, 'toggle giữ focus tại nút So sánh')
    }
    assert.deepEqual(readComparisonCounts(document), ['3', '1'])
    scheduler.advance(BASE_DELAY)
    assert.equal(slider.value, '2', 'timer vẫn tiến thêm một bước')
  } finally {
    cleanup()
  }
})
