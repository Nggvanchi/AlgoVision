// Generic binary min-heap mechanics over a caller-owned working array.
// A comparator orders entries. Optional observers expose actual operations.
export function siftUp(items, index, compare, onCompare, onSwap) {
  while (index > 0) {
    const parent = Math.floor((index - 1) / 2)
    const order = compare(items[index], items[parent])
    onCompare?.(index, parent)
    if (order >= 0) return
    ;[items[index], items[parent]] = [items[parent], items[index]]
    onSwap?.(index, parent)
    index = parent
  }
}

export function siftDown(items, index, compare, onCompare, onSwap, end = items.length) {
  const before = (left, right) => {
    const order = compare(items[left], items[right])
    onCompare?.(left, right)
    return order < 0
  }
  while (2 * index + 1 < end) {
    const left = 2 * index + 1
    const right = left + 1
    const child = right < end && before(right, left) ? right : left
    if (!before(child, index)) return
    ;[items[index], items[child]] = [items[child], items[index]]
    onSwap?.(index, child)
    index = child
  }
}
