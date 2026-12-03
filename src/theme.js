export function initTheme(document) {
  const select = document.querySelector('#theme-select')
  const root = document.documentElement

  select.value = root.getAttribute('data-theme') ?? 'system'
  select.addEventListener('change', () => {
    if (select.value === 'system') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', select.value)
  })
}
