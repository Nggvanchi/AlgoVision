import './style.css'
import './lessons/styles.css'
import './home.css'
import { connectR2Shell } from './lessons/shell.js'
import { bootApp } from './bootstrap.js'
import { initNavigation } from './navigation.js'
import { initSidebar } from './sidebar.js'
import { initLibraryFilter } from './library-filter.js'
import { initLearningPanels } from './learning-panel.js'
import { initTheme } from './theme.js'
import { initVisualizers } from './visualizer-registry.js'

function startApp() {
  initTheme(document)
  initLearningPanels(document)
  const startRoutes = initNavigation(document)
  initSidebar(document)
  initLibraryFilter(document)
  initVisualizers(document)
  connectR2Shell(document, { deferMount: true })
  startRoutes()
}

await bootApp(document.querySelector('#app'), { start: startApp })
