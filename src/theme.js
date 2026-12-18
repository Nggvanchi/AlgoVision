import { clearFrameMotion } from './motion.js'

export function initTheme(document) {
  const root = document.documentElement
  const browser = document.defaultView
  const { history, location } = browser
  const theme = document.querySelectorAll('[data-theme-choice]')
  const motion = document.getElementById('motion-toggle')
  const systemMotion = browser.matchMedia('(prefers-reduced-motion: reduce)')
  function saveTheme() {
    if (!/^https?:$/.test(location.protocol)) return
    const url = new URL(location.href)
    if (root.dataset.theme) url.searchParams.set('theme', root.dataset.theme)
    else url.searchParams.delete('theme')
    if (url.href !== location.href) history.replaceState(history.state, '', url)
  }

  function syncTheme() {
    const selected = root.dataset.theme ?? 'system'
    for (const button of theme) button.setAttribute('aria-pressed', String(button.dataset.themeChoice === selected))
  }

  function syncMotion() {
    const system = systemMotion.matches
    motion.setAttribute('aria-pressed', String(system || root.hasAttribute('data-motion')))
    motion.setAttribute('aria-disabled', String(system))
    motion.setAttribute('aria-label', `Giảm chuyển động${system ? ' theo hệ thống' : ''}`)
  }

  for (const button of theme) {
    button.onclick = () => {
      const mode = button.dataset.themeChoice
      if (button.getAttribute('aria-pressed') === 'true') return
      clearFrameMotion(document)
      if (mode === 'system') root.removeAttribute('data-theme')
      else root.dataset.theme = mode
      saveTheme()
      syncTheme()
    }
  }
  motion.onclick = () => {
    if (systemMotion.matches) return
    clearFrameMotion(document)
    root.toggleAttribute('data-motion')
    syncMotion()
  }
  systemMotion.addEventListener('change', () => { clearFrameMotion(document); syncMotion() })
  browser.addEventListener('popstate', saveTheme)
  syncTheme()
  syncMotion()
}
