import { clearFrameMotion } from './motion.js'

export function initTheme(document) {
  const root = document.documentElement
  const theme = document.getElementById('theme-toggle')
  const motion = document.getElementById('motion-toggle')
  const systemMotion = document.defaultView.matchMedia('(prefers-reduced-motion: reduce)')
  const modes = ['system', 'light', 'dark']
  const labels = ['Hệ thống', 'Sáng', 'Tối']
  let mode = Math.max(0, modes.indexOf(root.getAttribute('data-theme')))
  function syncTheme() {
    theme.setAttribute('aria-label', `Giao diện: ${labels[mode]}. Chuyển sang ${labels[(mode + 1) % 3]}`)
  }

  function syncMotion() {
    const system = systemMotion.matches
    motion.setAttribute('aria-pressed', String(system || root.hasAttribute('data-motion')))
    motion.setAttribute('aria-disabled', String(system))
    motion.setAttribute('aria-label', `Giảm chuyển động${system ? ' theo hệ thống' : ''}`)
  }

  theme.onclick = () => {
    clearFrameMotion(document)
    mode = (mode + 1) % 3
    if (mode) root.setAttribute('data-theme', modes[mode])
    else root.removeAttribute('data-theme')
    syncTheme()
  }
  motion.onclick = () => {
    if (systemMotion.matches) return
    clearFrameMotion(document)
    root.toggleAttribute('data-motion')
    syncMotion()
  }
  systemMotion.addEventListener('change', () => { clearFrameMotion(document); syncMotion() })
  syncTheme()
  syncMotion()
}
