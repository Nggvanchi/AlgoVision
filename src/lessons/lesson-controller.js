// Lesson orchestration using the existing simulation scheduler.
import { createSimulationController } from '../simulation-controller.js'
import { createR2Lesson } from './lesson-traces.js'

export function createR2LessonController({ onChange = () => {}, loadLesson = createR2Lesson, getDelay = () => 650, scheduler } = {}) {
  let lesson = null, tab = 'run', disposed = false, switching = false
  const positions = new Map()
  const getSnapshot = () => ({ lesson, tab, ...simulation.getSnapshot() })
  const notify = () => { if (!switching && !disposed && lesson) onChange(getSnapshot()) }
  const simulation = createSimulationController({ getDelay, scheduler, onChange: notify })
  function open(id, { reference = true, input } = {}) {
    if (disposed) return
    if (lesson?.topic.id === id && input === undefined) return
    // Validate before changing the active lesson.
    const saved = input === undefined ? positions.get(id) : null
    const next = saved?.lesson ?? loadLesson(id, input)
    if (!next?.steps?.length || next.topic.id !== id) throw new TypeError('Bài học R2 không hợp lệ.')
    switching = true
    try {
      simulation.pause()
      if (lesson) positions.set(lesson.topic.id, { lesson, index: simulation.getSnapshot().stepIndex, tab })
      lesson = next
      tab = saved?.tab ?? 'run'
      simulation.load(next.steps)
      // Use the reference position only when the actual trace contains it.
      const target = saved?.index ?? (reference && next.topic.referenceStep < next.steps.length ? next.topic.referenceStep : 0)
      simulation.seek(target)
    } finally { switching = false }
    notify()
  }
  function selectTab(next) {
    if (disposed || !lesson || next === tab || !['run', 'know'].includes(next)) return
    switching = true
    try { simulation.pause(); tab = next } finally { switching = false }
    notify()
  }
  function command(name, value) {
    if (disposed || !lesson || tab !== 'run') return
    if (name === 'toggle') { if (simulation.getSnapshot().state === 'running') simulation.pause(); else simulation.run(); return }
    if (['reset', 'previous', 'next', 'pause'].includes(name)) simulation[name]()
    else if (name === 'seek') simulation.seek(value)
  }
  function pause() { if (!disposed) simulation.pause() }
  function dispose() { if (!disposed) { disposed = true; simulation.pause(); positions.clear(); lesson = null } }
  return Object.freeze({ open, selectTab, command, pause, dispose, getSnapshot })
}
