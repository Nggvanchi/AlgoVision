import { colors, rect, text, arrow, chip } from './scene-linear.js'

export function hashScene(step) {
  const marks = []
  const draw = (x,y,width,value,state,attrs) => {
    const [fill,stroke,fg]=colors[state]
    marks.push(rect(x,y,width,32,fill,stroke,6,{...attrs,'stroke-width':state==='active'||state==='found'?2:1}),text(x+width/2,y+23,value,23,fg,'middle',700))
  }
  for (const [index, bucket] of step.table.buckets.entries()) {
    const y=37+index*40
    draw(62,y,54,index,index===step.currentBucket?'active':'default',{'data-bucket':index})
    if (!bucket.length) marks.push(text(143,y+23,'∅',17,'#59647B','start'))
    for (const [j, entry] of bucket.entries()) {
      const x=158+j*99
      marks.push(...arrow(x-37,y+16,x-6,y+16))
      draw(x,y,62,entry.key,entry.id===step.insertedEntryId?'found':entry.id===step.currentEntryId?'active':'default',{'data-entry-id':entry.id})
    }
  }
  marks.push(...chip(`Separate chaining   ·   m = ${step.table.capacity}`,251))
  return {width:646,height:313,marks}
}
