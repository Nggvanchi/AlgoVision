import test from 'node:test'
import assert from 'node:assert/strict'
import { withFullApp } from './helpers/app-dom.js'
import { VISUALIZER_MODULES } from './helpers/visualizer-modules.js'
import { Window } from 'happy-dom'
import { readFile } from 'node:fs/promises'
import { initNavigation } from '../src/navigation.js'
import { initSorting } from '../src/sorting.js'
import { initSearching } from '../src/searching.js'
import { createFakeScheduler } from './helpers/fake-scheduler.js'
import { BASE_DELAY } from '../src/step-tools.js'

// Controller seek jump.
{
  // Điều kiện đã ghi trong docs/architecture.md: nhảy NHIỀU bước thật bằng thanh trượt (0 -> cuối -> giữa -> 0) phải cho DOM
  // giống hệt cách đi từng bước bằng Bước tiếp theo/Bước trước, ở cả 5 module có controller.

  const MAX_STEPS = 400

  for (const module of VISUALIZER_MODULES) {
    test(`${module.name}: kéo thanh trượt nhảy 0 -> cuối -> giữa -> 0 cho DOM giống hệt đi từng bước`, async () => {
      await withFullApp(({ document, window }) => {
        module.start(document)

        const section = document.querySelector(module.section)
        const slider = section.querySelector('[data-step-slider]')
        const nextButton = document.querySelector(module.next)
        const previousButton = document.querySelector(module.previous)
        const fire = (type) => slider.dispatchEvent(new window.Event(type, { bubbles: true }))

        // Đường đi từng bước: forward[k] = DOM sau k lần Bước tiếp theo.
        const forward = []
        while (!nextButton.disabled && forward.length < MAX_STEPS) {
          nextButton.click()
          forward.push(section.innerHTML)
        }

        assert.ok(forward.length >= 3, `cần ít nhất 3 bước, có ${forward.length}`)

        const last = forward.length
        const middle = Math.floor(last / 2)

        while (!previousButton.disabled) previousButton.click()
        const backAtZero = section.innerHTML

        // Đang đứng ở bước 0 (đã lùi hết). Nhảy bằng thanh trượt giống người dùng: nhiều sự kiện input rồi một change khi thả.
        const jump = (index) => {
          const from = Number(slider.value)

          for (let step = 1; step <= 5; step++) {
            slider.value = String(Math.round(from + ((index - from) * step) / 5))
            fire('input')
          }

          slider.value = String(index)
          fire('input')
          fire('change')
        }

        jump(last)
        assert.ok(section.innerHTML === forward[last - 1], `${module.name}: nhảy thẳng tới bước cuối khác đi từng bước`)

        jump(middle)
        assert.ok(section.innerHTML === forward[middle - 1], `${module.name}: nhảy về bước ${middle} khác đi từng bước`)

        jump(0)
        assert.ok(section.innerHTML === backAtZero, `${module.name}: nhảy về bước 0 khác đi từng bước rồi lùi`)

        jump(last)
        assert.ok(section.innerHTML === forward[last - 1], `${module.name}: nhảy lại tới bước cuối khác đi từng bước`)
      })
    })

    test(`${module.name}: kéo thanh trượt (chỉ input) không đổi vùng aria-live; thả (change) đổi đúng một lần`, async () => {
      await withFullApp(({ document, window }) => {
        module.start(document)

        const section = document.querySelector(module.section)
        const slider = section.querySelector('[data-step-slider]')
        const nextButton = document.querySelector(module.next)
        const fire = (type) => slider.dispatchEvent(new window.Event(type, { bubbles: true }))
        const liveTexts = () => [...section.querySelectorAll('[aria-live]')].map((element) => element.textContent)

        while (!nextButton.disabled) nextButton.click()

        document.querySelector(module.previous).click()
        const before = liveTexts()

        assert.ok(before.length > 0, 'màn hình phải có vùng aria-live (không thì test này vô nghĩa)')
        const last = Number(slider.max)

        // Theo dõi mọi lần gán chữ vào vùng live (textContent) bằng cách đếm thay đổi qua MutationObserver.
        let changes = 0
        const observer = new window.MutationObserver((records) => {
          changes += records.length
        })

        for (const element of section.querySelectorAll('[aria-live]')) {
          observer.observe(element, { childList: true, characterData: true, subtree: true })
        }

        for (let value = 0; value <= last; value++) {
          slider.value = String(value)
          fire('input')
        }

        assert.deepEqual(liveTexts(), before, 'vùng aria-live giữ nguyên khi chỉ kéo')
        assert.equal(changes, 0, 'không có thay đổi nào vào vùng aria-live khi chỉ kéo')

        slider.value = '0'
        fire('input')
        fire('change')

        assert.notDeepEqual(liveTexts(), before, 'thả thanh trượt cập nhật thông báo')
        observer.disconnect()
      })
    })
  }
}

// Controller seek render purity.
{
  // seek(index) (và thanh trượt bước của R6) chỉ an toàn nếu mỗi bộ vẽ là hàm thuần của ảnh chụp bước:
  // vào cùng một bước theo đường tiến (Bước tiếp theo) hay đường lùi (Bước trước) phải cho DOM giống hệt.
  // Nếu một bộ vẽ giữ trạng thái từ các bước đã đi qua thì hai đường sẽ khác nhau và test này đỏ.

  const MAX_STEPS = 400

  for (const module of VISUALIZER_MODULES) {
    test(`${module.name}: vào bước k theo đường tiến và đường lùi cho DOM giống hệt`, async () => {
      await withFullApp(({ document }) => {
        module.start(document)

        const section = document.querySelector(module.section)
        const nextButton = document.querySelector(module.next)
        const previousButton = document.querySelector(module.previous)

        // forward[k] = DOM sau k lần bấm Bước tiếp theo (k >= 1).
        const forward = []

        while (!nextButton.disabled && forward.length < MAX_STEPS) {
          nextButton.click()
          forward.push(section.innerHTML)
        }

        assert.ok(forward.length >= 4, `cần ít nhất 4 bước để kiểm đường lùi, có ${forward.length}`)
        assert.ok(forward.length < MAX_STEPS, 'vòng bước tiến phải kết thúc')

        // Lùi từ bước cuối về bước 1; chỉ so các bước giữa (1..N-2): bước cuối chỉ tới được bằng đường tiến.
        const lastK = forward.length
        let compared = 0

        for (let k = lastK - 1; k >= 1; k--) {
          assert.ok(!previousButton.disabled, `Bước trước phải bật khi đang ở bước ${k + 1}`)
          previousButton.click()

          assert.ok(
            section.innerHTML === forward[k - 1],
            `${module.name}: DOM ở bước ${k} khác nhau giữa đường tiến và đường lùi`,
          )
          compared++
        }

        assert.equal(compared, lastK - 1)
      })
    })
  }
}

// Simulation visibility.
{
  const template = await readFile(
    new URL('../public/templates/app.html', import.meta.url),
    'utf8',
  )

  // Từ R6a mọi visualizer dùng chung một mức 1× (BASE_DELAY), không còn 600 ms riêng của Tìm kiếm.
  const SORT_DELAY = BASE_DELAY
  const SEARCH_DELAY = BASE_DELAY

  async function withApp(run) {
    const window = new Window()
    const { document } = window
    const scheduler = createFakeScheduler()

    document.body.innerHTML = template

    const previousDocument = globalThis.document
    const previousWindow = globalThis.window

    globalThis.document = document
    globalThis.window = window

    try {
      initNavigation(document)
      initSorting({ scheduler })
      initSearching({ scheduler, initialNumbers: [10, 20, 30, 40, 50, 60, 70, 80, 90] })

      await run({ document, scheduler })
    } finally {
      document.querySelector('#reset-sort')?.click()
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
    }
  }

  function openPage(document, page) {
    document.querySelector(`.nav-item[data-page="${page}"]`).click()
  }

  function startSorting(document, scheduler) {
    openPage(document, 'sorting')
    document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
    document.querySelector('#run-sort').click()
    scheduler.advance(SORT_DELAY)
  }

  function startSearching(document, scheduler) {
    openPage(document, 'searching')
    document.querySelector('[data-search-algorithm="linear"]').click()

    const target = document.querySelector('#search-target')
    target.value = '90'
    target.dispatchEvent(new document.defaultView.Event('change', { bubbles: true }))

    document.querySelector('#search-run').click()
    scheduler.advance(SEARCH_DELAY)
  }

  test('Sorting tạm dừng (không reset) khi bấm quay lại danh sách thuật toán', async () => {
    await withApp(({ document, scheduler }) => {
      startSorting(document, scheduler)

      const stepCount = document.querySelector('#step-count')
      const stepBefore = stepCount.textContent

      document.querySelector('[data-back-to-sorting-algorithms]').click()

      assert.equal(scheduler.pendingCount, 0)
      assert.equal(document.querySelector('#run-sort').textContent, 'Tiếp tục')

      scheduler.advance(SORT_DELAY * 5)
      assert.equal(stepCount.textContent, stepBefore)
      assert.equal(stepBefore.startsWith('2 / '), true)
    })
  })

  test('Sorting tạm dừng khi chuyển sang trang khác', async () => {
    await withApp(({ document, scheduler }) => {
      startSorting(document, scheduler)

      openPage(document, 'dashboard')

      assert.equal(scheduler.pendingCount, 0)
      assert.equal(document.querySelector('#run-sort').textContent, 'Tiếp tục')
    })
  })

  test('Searching tạm dừng (không reset) khi bấm quay lại danh sách thuật toán', async () => {
    await withApp(({ document, scheduler }) => {
      startSearching(document, scheduler)

      const comparisons = document.querySelector('#search-comparisons')
      assert.equal(comparisons.textContent, '1')

      document.querySelector('[data-back-to-search-algorithms]').click()

      assert.equal(scheduler.pendingCount, 0)
      assert.equal(document.querySelector('#search-run').textContent, 'Tiếp tục')

      scheduler.advance(SEARCH_DELAY * 5)
      assert.equal(comparisons.textContent, '1')
    })
  })

  test('Searching tạm dừng khi chuyển sang trang khác', async () => {
    await withApp(({ document, scheduler }) => {
      startSearching(document, scheduler)

      openPage(document, 'structures')

      assert.equal(scheduler.pendingCount, 0)
      assert.equal(document.querySelector('#search-run').textContent, 'Tiếp tục')
    })
  })

  test('mô phỏng đang hiển thị không bị tạm dừng khi có sự kiện đổi màn hình', async () => {
    await withApp(({ document, scheduler }) => {
      startSorting(document, scheduler)

      document.dispatchEvent(
        new document.defaultView.CustomEvent('algovision:viewchange'),
      )

      assert.equal(scheduler.pendingCount, 1)
      assert.equal(document.querySelector('#pause-sort').disabled, false)
    })
  })

  test('navigation phát sự kiện algovision:viewchange khi đổi màn hình', async () => {
    await withApp(({ document }) => {
      const pages = []

      document.addEventListener('algovision:viewchange', (event) => {
        pages.push(event.detail?.page)
      })

      openPage(document, 'sorting')
      document.querySelector('.algorithm-card[data-algorithm="bubble"]').click()
      document.querySelector('[data-back-to-sorting-algorithms]').click()
      openPage(document, 'dashboard')

      assert.deepEqual(pages, ['sorting', 'sorting', 'sorting', 'dashboard'])
    })
  })
}
