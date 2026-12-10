// Giữ các pane trong DOM để controller luôn có thể cập nhật đúng nội dung.
const labels = {
  pseudocode: 'Mã giả',
  complexity: 'Trạng thái',
  knowledge: 'Kiến thức',
}

export function initLearningPanels(root) {
  for (const [index, panel] of [...root.querySelectorAll('.visualizer-panel')].entries()) {
    const select = panel.querySelector('[data-learning-select]')
    const panes = [...panel.querySelectorAll('[data-learning-pane]')]
    const document = panel.ownerDocument
    const tablist = document.createElement('div')
    tablist.className = 'lab-tabs'
    tablist.setAttribute('role', 'tablist')
    tablist.setAttribute('aria-label', 'Nội dung học tập')

    const tabs = panes.map((pane) => {
      const name = pane.dataset.learningPane
      const button = document.createElement('button')
      pane.id ||= `learning-${index}-${name}`
      button.type = 'button'
      button.className = 'control-button'
      button.setAttribute('role', 'tab')
      button.setAttribute('aria-controls', pane.id)
      button.textContent = labels[name]
      pane.setAttribute('role', 'tabpanel')
      pane.setAttribute('aria-label', labels[name])
      button.onclick = () => {
        select.value = name
        sync()
      }
      return button
    })
    function sync() {
      panes.forEach((pane, i) => {
        const selected = pane.dataset.learningPane === select.value
        pane.hidden = !selected
        tabs[i].setAttribute('aria-selected', String(selected))
        tabs[i].tabIndex = selected ? 0 : -1
      })
    }
    tablist.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const index = tabs.indexOf(event.target)
      if (index === -1) return
      const keys = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 }
      if (!Object.hasOwn(keys, event.key)) return
      event.preventDefault()
      const tab = tabs[keys[event.key]]
      tab.click()
      tab.focus()
    })
    tablist.append(...tabs)
    panel.prepend(tablist)
    select.addEventListener('change', sync)
    sync()
  }
}
