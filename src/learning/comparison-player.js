import { createSimulationController } from '../simulation-controller.js'

// The shared timeline advances the same ordinal step on both traces.
// A shorter trace holds its last frame instead of cycling or inventing events.
export function createComparisonPlayer({ onChange = () => {}, scheduler, getDelay }) {
  let traces = [], mode = 'shared', updating = false
  const notify = () => { if (!updating) onChange() }
  const build = () => createSimulationController({ onChange: notify, scheduler, getDelay })
  const shared = build(), panels = [build(), build()]
  const position = simulation => simulation.getSnapshot().stepIndex
  const positions = () => traces.map((trace, i) =>
    Math.min(trace.length - 1, position(mode === 'shared' ? shared : panels[i])))
  function batch(update) {
    updating = true
    try { update() } finally { updating = false }
    notify()
  }
  function pause() { for (const controller of [shared, ...panels]) controller.pause() }
  function load(next) {
    batch(() => {
      traces = next
      panels.forEach((panel, i) => panel.load(next[i] ?? []))
      shared.load(Array.from({ length: Math.max(0, ...next.map(trace => trace.length)) }, (_, index) => index))
    })
  }
  function setMode(next) {
    if (next === mode || !['shared', 'independent'].includes(next)) return
    const indices = positions()
    batch(() => {
      pause()
      mode = next
      if (mode === 'shared') shared.seek(Math.max(...indices))
      else panels.forEach((panel, i) => panel.seek(indices[i]))
    })
  }
  return { shared, panels, load, pause, setMode, positions, getMode: () => mode }
}
