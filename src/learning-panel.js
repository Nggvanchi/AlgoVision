// Giữ các pane trong DOM để controller luôn có thể cập nhật đúng nội dung.
export function initLearningPanels(root) {
  for (const panel of root.querySelectorAll('.visualizer-panel')) {
    const select = panel.querySelector('[data-learning-select]')
    const panes = panel.querySelectorAll('[data-learning-pane]')

    function sync() {
      for (const pane of panes) {
        pane.hidden = pane.dataset.learningPane !== select.value
      }
    }

    select.addEventListener('change', sync)
    sync()
  }
}
