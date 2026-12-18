import { clearFrameMotion } from './motion.js'

export function initTheme(document) {
  const root = document.documentElement
  const browser = document.defaultView
  const { history, location } = browser
  const theme = document.getElementById('theme-toggle')
  const themeStatus = document.getElementById('theme-status')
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
    const mode = root.dataset.theme
    theme.title = themeStatus.textContent = 'Giao diện ' + (mode === 'light' ? 'sáng' : mode === 'dark' ? 'tối' : 'theo hệ thống')
  }

  function syncMotion() {
    const system = systemMotion.matches
    motion.setAttribute('aria-pressed', String(system || root.hasAttribute('data-motion')))
    motion.setAttribute('aria-disabled', String(system))
    motion.setAttribute('aria-label', `Giảm chuyển động${system ? ' theo hệ thống' : ''}`)
  }

  theme.onclick = () => {
    const mode = root.dataset.theme
    clearFrameMotion(document)
    if (mode === 'dark') delete root.dataset.theme
    else root.dataset.theme = mode === 'light' ? 'dark' : 'light'
    saveTheme()
    syncTheme()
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
