import './style.css'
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
  initNavigation(document)
  initSidebar(document)
  initLibraryFilter(document)
  initVisualizers(document)
}

await bootApp(document.querySelector('#app'), { start: startApp })
