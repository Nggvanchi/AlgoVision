import { isBackdropClick, refreshFeedback, syncIndicator, watchIndicators } from './motion.js'

// Thư viện (R5b): ô tìm trong trang + chip phân loại + bộ đếm "Hiển thị N mục" + trạng thái rỗng. CHỈ ở hai trang có thanh tab
// (structures, algorithms); ở mọi nơi khác (Dashboard, Sắp xếp, Tìm kiếm, màn chi tiết) mọi thẻ được hiện lại đầy đủ, vì các thẻ
// này cũng nằm trong thư viện riêng của trang Sắp xếp và Tìm kiếm. Trạng thái chỉ trong bộ nhớ (quy tắc a: không lưu gì vào trình duyệt).
// Dữ liệu lọc là dữ liệu thật của thẻ: data-category trong template, tiêu đề và mô tả hiển thị; không có số liệu thêm.

const PANELS = { structures: '#structure-panel', algorithms: '#algorithm-panel' }

// Bỏ dấu tiếng Việt để "do thi" khớp "Đồ thị", "tim kiem" khớp "Tìm kiếm".
const normalize = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ')
const searchableText = new WeakMap()
function cardText(card) {
  if (!searchableText.has(card)) {
    const parts = card.querySelectorAll('h4, p, .structure-card-title, .structure-card-description')
    searchableText.set(card, normalize(Array.from(parts, part => part.textContent).join(' ')))
  }
  return searchableText.get(card)
}

export function initGlobalSearch(document, openTopic) {
  const dialog = document.querySelector('#global-search')
  if (!dialog) return

  const main = dialog.closest('main')
  const opener = document.querySelector('#global-search-open')
  const [input, status, results] = dialog.querySelectorAll('input, [role=status], #global-search-results')
  const focusOptions = { preventScroll: true }
  let catalog

  function open(trigger) {
    if (main.closest('[inert]') || document.querySelector('dialog[open]')) return

    catalog ??= Array.from(document.querySelectorAll(':is(#structure-panel, #algorithm-panel) [data-category]'), (card) => {
      const { dashboardOpen, structureTarget, algorithm, av2Sort, searchAlgorithm, av2Search } = card.dataset
      const topic = dashboardOpen ?? (structureTarget ? `structure:${structureTarget}` : (algorithm ?? av2Sort) ? `sorting:${algorithm ?? av2Sort}` : `searching:${searchAlgorithm ?? av2Search}`)
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'dashboard-chip'
      button.textContent = card.querySelector('h4, .structure-card-title').textContent.trim()
      button.onclick = () => {
        dialog.close()
        openTopic(topic)
        if (!main.hidden) main.focus(focusOptions)
      }
      return [cardText(card), button]
    })

    // Dialog native trả focus về phần tử đang giữ focus lúc gọi showModal().
    trigger?.focus(focusOptions)
    dialog.showModal()
    input.focus()
    return true
  }

  opener.onclick = () => open(opener)
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && !event.defaultPrevented
      && event.key.toLowerCase() === 'k' && !event.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable=false])')
      && open()) event.preventDefault()
  })
  dialog.onkeydown = (event) => {
    const { key, target } = event
    const first = results.firstElementChild
    if (key === 'Enter' && target === input && first && !event.isComposing) {
      event.preventDefault()
      first.click()
    }
    if (target === input || target.parentElement === results) {
      const next = key === 'ArrowDown' ? (target === input ? first : target.nextElementSibling)
        : key === 'ArrowUp' && target !== input && (target.previousElementSibling ?? input)
      if (next) {
        event.preventDefault()
        next.focus()
      }
    }
  }

  dialog.onclick = event => { if (isBackdropClick(event)) dialog.close() }
  dialog.querySelector('#global-search-close').onclick = () => dialog.close()
  input.oninput = () => {
    if (!dialog.open) return

    const query = normalize(input.value.trim())
    const matches = []
    for (const [text, button] of catalog) {
      if (query && text.includes(query)) matches.push(button)
    }
    results.replaceChildren(...matches)
    refreshFeedback(results)
    status.textContent = matches.length ? `${matches.length} kết quả` : query && 'Không tìm thấy kết quả'
  }
}

export function initLibraryFilter(document, { scheduler = {
  schedule: (callback, delay) => setTimeout(callback, delay),
  cancel: (id) => clearTimeout(id),
} } = {}) {
  const root = document.querySelector('.library-filters')
  const input = root.querySelector('.library-search-input')
  const count = root.querySelector('.library-count')
  const announcement = root.querySelector('.library-announcement')
  let pending = null
  function cancelAnnouncement() {
    if (pending !== null) scheduler.cancel(pending)
    pending = null
  }
  const empty = document.querySelector('.library-empty')
  const tabs = document.querySelector('.library-tabs')
  const chips = [...root.querySelectorAll('[data-tab]')]
  watchIndicators(chips, 'aria-pressed')
  const categories = { structures: 'all', algorithms: 'all' }
  let page = null

  function showAll() {
    cancelAnnouncement()
    document.querySelectorAll('[data-category]').forEach((card) => {
      card.hidden = false
    })
    document.querySelectorAll('.is-filtered-out').forEach((section) => section.classList.remove('is-filtered-out'))
    root.hidden = true
    if (announcement.textContent !== '') announcement.textContent = ''
    empty.hidden = true
  }

  function apply() {
    if (!(page in PANELS) || tabs.hidden) return showAll()

    const query = normalize(input.value.trim())
    const category = categories[page]
    const panel = document.querySelector(PANELS[page])
    let shown = 0

    panel.querySelectorAll('[data-category]').forEach((card) => {
      card.hidden = !((category === 'all' || card.dataset.category === category) && cardText(card).includes(query))
      shown += card.hidden ? 0 : 1
    })
    panel.querySelectorAll('section').forEach((section) => {
      section.classList.toggle('is-filtered-out', !section.querySelector('[data-category]:not([hidden])'))
    })

    root.hidden = false
    count.textContent = `Hiển thị ${shown} mục`
    cancelAnnouncement()
    const message = count.textContent
    pending = scheduler.schedule(() => {
      pending = null
      if (announcement.textContent !== message) announcement.textContent = message
    }, 275)
    empty.hidden = shown > 0
    for (const group of chips) {
      group.hidden = group.dataset.tab !== page
      for (const chip of group.querySelectorAll('[data-category-filter]')) {
        chip.setAttribute('aria-pressed', String(!group.hidden && chip.dataset.categoryFilter === category))
      }
      if (!group.hidden) syncIndicator(group, 'aria-pressed')
    }
    refreshFeedback(shown ? panel : empty)
  }

  input.addEventListener('input', apply)

  root.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-category-filter]')

    if (chip === null) return

    categories[page] = chip.dataset.categoryFilter
    apply()
  })

  empty.querySelector('button').addEventListener('click', () => {
    input.value = ''
    categories[page] = 'all'
    apply()
    input.focus()
  })

  document.addEventListener('algovision:viewchange', (event) => {
    cancelAnnouncement()
    page = event.detail.page
    apply()
  })
}
