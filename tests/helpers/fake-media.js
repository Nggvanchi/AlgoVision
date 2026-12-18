// Happy DOM does not apply viewport or input capabilities to matchMedia.
export const NARROW_WIDTH = 600
export const DESKTOP_WIDTH = 1280

export function evaluateQuery(query, width) {
  const conditions = [...query.matchAll(/\((min|max)-width:\s*(\d+)px\)/g)]

  if (conditions.length === 0) throw new Error(`Query không hiểu được: ${query}`)

  return conditions.every(([, kind, value]) => (kind === 'min' ? width >= Number(value) : width <= Number(value)))
}

export function createFakeMatchMedia(initial = false) {
  let width = typeof initial === 'number' ? initial : initial ? NARROW_WIDTH : DESKTOP_WIDTH
  let fine = true
  const matches = query => query === '(hover: hover) and (pointer: fine)' ? fine
    : query === '(hover: none) and (pointer: coarse)' ? !fine : evaluateQuery(query, width)
  const listeners = new Map()
  const queries = []

  const listenersOf = (query) => {
    if (!listeners.has(query)) listeners.set(query, new Set())
    return listeners.get(query)
  }

  function change(update) {
    const before = new Map([...listeners.keys()].map(query => [query, matches(query)]))
    update()
    for (const [query, set] of listeners) {
      const next = matches(query)
      if (next !== before.get(query)) set.forEach(listener => listener({ matches: next, media: query }))
    }
  }

  return {
    queries,
    listenerCount: () => [...listeners.values()].reduce((total, set) => total + set.size, 0),
    currentWidth: () => width,
    matchMedia(query) {
      queries.push(query)

      return {
        media: query,
        get matches() {
          return matches(query)
        },
        addEventListener(type, listener) {
          if (type === 'change') listenersOf(query).add(listener)
        },
        removeEventListener(type, listener) {
          if (type === 'change') listenersOf(query).delete(listener)
        },
      }
    },
    setWidth(next) { change(() => { width = next }) },
    setFinePointer(next) { change(() => { fine = next }) },
    setMatches(value) {
      this.setWidth(value ? NARROW_WIDTH : DESKTOP_WIDTH)
    },
  }
}
