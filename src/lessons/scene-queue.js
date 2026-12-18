import { queueBackIndex } from '../algorithms/queueOperations.js'
import { cell, text } from './scene-linear.js'

export function queueScene(step) {
  const { queue, working, indices, reads, writes, comparisons, swaps } = step
  const priority = queue.kind === 'priority-queue'
  const size = priority ? working.length : queue.size
  const front = size ? queue.front : null
  const rear = priority ? null : queueBackIndex(queue)
  const pitch = priority ? 82 : 68
  const width = Math.max(480, 32 + pitch * queue.capacity)
  const marks = [
    text(16, 30, priority
      ? `Gốc = ${size ? 0 : '∅'} · Size = ${size} · Capacity = ${queue.capacity}`
      : `Front = ${front ?? '∅'} · Rear = ${rear ?? '∅'} · Size = ${size} · Capacity = ${queue.capacity}`, 14, undefined, 'start'),
  ]
  for (let i = 0; i < queue.capacity; i++) {
    const x = 16 + i * pitch, entry = working[i]
    const display = entry?.value ?? entry
    const description = entry == null ? 'trống' : priority ? `${entry.value}, ưu tiên ${entry.priority}, lượt ${entry.order + 1}` : String(entry)
    const state = indices.includes(i) ? 'active' : entry == null ? 'empty' : i === front ? 'found' : 'default'
    marks.push(text(x + 28, 67, i))
    marks.push(...cell(x, 78, pitch - 10, 48, display, state, {
      'data-index': i, 'data-queue-value': description, 'data-state': state,
      ...(priority && entry && { 'data-entry-id': entry.order }),
    }))
    if (priority && entry) marks.push(text(x + 33, 151, `p=${entry.priority} #${entry.order + 1}`, 12))
    if (!priority && (i === front || i === rear)) {
      marks.push(text(x + 29, 151, i === front && i === rear ? 'F/R' : i === front ? 'F' : 'R', 12))
    }
  }
  marks.push(text(16, 181, priority ? 'p: ưu tiên · #: thứ tự vào' : 'F: Front · R: Rear · sau ô cuối quay về ô 0', 13, undefined, 'start'))
  marks.push(text(16, 209, `Đọc ô ${reads} · Ghi ô ${writes}${priority ? ` · So sánh ${comparisons} · Đổi chỗ ${swaps}` : ''}`, 14, undefined, 'start'))
  return { width, height: 232, marks }
}
