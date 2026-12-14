import { hashIndex } from '../structures/hashTable.js'
import { colors, rect, text, arrow, chip, cell } from './scene-linear.js'

export function hashScene(step) {
  const marks = []
  if (step.table.strategy === 'probing') {
    for (const [index, slot] of step.table.cells.entries()) {
      const x = 24 + index * 77
      const state = step.currentBucket === index ? 'active' : step.probedBuckets.includes(index) ? 'read' : 'default'
      marks.push(text(x + 34, 49, index), ...cell(x, 61, 68, 48, slot.key ?? (slot.kind === 'tombstone' ? '×' : '∅'), state))
    }
    marks.push(...chip(`Linear Probing · ${step.probedBuckets.join(' → ') || '∅'}`, 138))
    return { width: 646, height: 206, marks }
  }
  const draw = (x,y,width,value,state,attrs) => {
    const [fill,stroke,fg]=colors[state]
    marks.push(rect(x,y,width,32,fill,stroke,7,{...attrs,'stroke-width':state==='active'||state==='found'?2:1}),text(x+width/2,y+23,value,23,fg,'middle',700))
  }
  for (const [index, bucket] of step.table.buckets.entries()) {
    const y=37+index*40
    draw(62,y,54,index,index===step.currentBucket?'active':'default',{'data-bucket':index})
    if (!bucket.length) marks.push(text(143,y+23,'∅',17,'#59647B','start'))
    for (const [j, entry] of bucket.entries()) {
      const x=158+j*99
      marks.push(...arrow(x-35,y+16,x-4,y+16))
      draw(x,y,62,entry.key,entry.id===step.insertedEntryId?'found':entry.id===step.currentEntryId?'active':'default',{'data-entry-id':entry.id})
    }
  }
  marks.push(...chip(`Separate chaining   ·   m = ${step.table.capacity}`,251))
  return {width:646,height:313,marks}
}

export function probeScene(step) {
  const { expansion, previousTable, sourceIndex, active, key, sequence, phase } = step
  const { strategy, capacity, size, tombstones, slots } = expansion
  const width = 680, columns = 8, marks = []
  const summary = `Ô: ${capacity} · Khóa: ${size} · Tombstone: ${tombstones} · Tải: ${size}/${capacity}`
  const quadratic = strategy === 'quadratic'
  marks.push(text(16, 22, quadratic ? 'Quadratic Probing' : strategy === 'rehashing' ? 'Double Hashing · Rehashing' : 'Double Hashing',
    16, undefined, 'start', 700))
  marks.push(text(16, 47, quadratic ? 'h₁(k) = k mod m; pᵢ = (h₁ + i²) mod m'
    : 'h₁(k) = k mod m; h₂(k) = 1 + (k mod (m−1)); pᵢ = (h₁ + i·h₂) mod m', 13, undefined, 'start'))
  marks.push(text(16, 70, summary, 13, undefined, 'start'))
  let y = 90
  if (key !== null) {
    const heading = `Khóa ${key} · h₁=${hashIndex(key, capacity)}${quadratic ? '' : ` · h₂=${1 + hashIndex(key, capacity - 1)}`}`
    marks.push(text(16, y, heading, 13, undefined, 'start'))
    y += 22
  }
  for (let offset = 0; offset < sequence.length; offset += 16) {
    marks.push(text(16, y, `${offset === 0 ? 'Chuỗi: ' : '       '}${sequence.slice(offset, offset + 16).join(' → ')}`,
      13, undefined, 'start'))
    y += 21
  }

  const drawSlots = (cells, start, highlighted, prefix, name) => {
    for (const [index, slot] of cells.entries()) {
      const x = 16 + index % columns * 81
      const row = start + Math.floor(index / columns) * 67
      const state = highlighted === index ? 'active' : slot.kind === 'occupied' ? 'default'
        : slot.kind === 'tombstone' ? 'swap' : 'empty'
      const label = slot.kind === 'occupied' ? `khóa ${slot.key}` : slot.kind === 'tombstone' ? 'tombstone' : 'rỗng'
      const display = slot.kind === 'occupied' ? slot.key : slot.kind === 'tombstone' ? '×' : '∅'
      marks.push(text(x + 33, row + 12, `${highlighted === index ? '▶' : ''}${index}`, 12))
      marks.push(...cell(x, row + 17, 66, 44, display, state, {
        'data-ordered-key': `${prefix}-${index}`,
        'data-ordered-label': `${name}, ô ${index}: ${label}`,
        'data-slot-kind': slot.kind,
      }))
    }
    return start + Math.ceil(cells.length / columns) * 67
  }
  if (previousTable) {
    marks.push(text(16, y, `Bảng cũ: ${previousTable.capacity} ô → Bảng mới: ${capacity} ô${phase === 'rehash' ? ' (đang chèn lại)' : ' (đã chuyển)'}`,
      14, undefined, 'start'))
    y = drawSlots(previousTable.slots, y + 9, sourceIndex, 'old', 'Bảng cũ') + 15
    marks.push(text(16, y, 'Bảng mới', 14, undefined, 'start'))
    y += 9
  }
  y = drawSlots(slots, y, active, 'slot', previousTable ? 'Bảng mới' : 'Bảng') + 19
  marks.push(text(16, y, `Dò ${step.probes} · So sánh khóa ${step.comparisons} · Ghi ${step.writes} · Quét bảng cũ ${step.scans}`, 13, undefined, 'start'))
  marks.push(text(16, y + 23, '∅: ô chưa dùng · ×: tombstone · ▶: ô đang xét', 13, undefined, 'start'))
  return { width, height: y + 39, marks }
}
