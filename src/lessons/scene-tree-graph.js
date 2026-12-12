import { colors, text, line, chip } from './scene-linear.js'

function node(x, y, id, label, state, radius) {
  const [fill, stroke, fg] = colors[state]
  return [{ tag: 'circle', attrs: { cx: x, cy: y, r: radius, fill, stroke, 'stroke-width': radius === 22 ? 2 : 3, 'data-node-id': id, 'data-state': state } }, text(x, y + (radius === 22 ? 6 : 7), label, radius === 22 ? 19 : 22, fg, 'middle', 700)]
}
export function treeGraphScene(step) {
  const marks = []
  if (step.tree) {
    const positions = [[319,39],[194,114],[447,114],[108,197],[247,197],[392,197],[518,197]]
    const nodes = step.tree.nodes, locations = new Map()
    function place(id, slot) {
      if (id == null) return
      const n = nodes[id]; locations.set(id, positions[slot]); place(n.left, slot * 2 + 1); place(n.right, slot * 2 + 2)
    }
    place(step.tree.rootId, 0)
    for (const [id, [x,y]] of locations) for (const child of [nodes[id].left,nodes[id].right]) {
      if (child == null) continue
      const [cx,cy] = locations.get(child)
      marks.push(line(x,y,cx,cy,step.pathIds.includes(id)&&step.pathIds.includes(child)?'#2C5FA1':'#D6D8E5',3))
    }
    for (const [id,[x,y]] of locations) marks.push(...node(x,y,id,nodes[id].value,id===step.foundId?'found':id===step.currentId?'active':step.pathIds.includes(id)?'read':'default',22))
    marks.push(...chip(`Khóa cần tìm   ${step.value}`,243))
  } else {
    const positions = [[149,128],[326,51],[326,196],[497,51],[497,196]], graph=step.graph
    const coords=id=>positions[graph.vertices[id].slot]
    for (const [id, neighbors] of Object.entries(graph.adjacency)) for (const other of neighbors) {
      if (!graph.directed && graph.vertices[id].slot>=graph.vertices[other].slot) continue
      const [x,y]=coords(id),[cx,cy]=coords(other)
      const active=step.currentEdge && ((step.currentEdge.from===id&&step.currentEdge.to===other)||(!graph.directed&&step.currentEdge.from===other&&step.currentEdge.to===id))
      const parentEdge = step.parentIds?.[other] === id || (!graph.directed && step.parentIds?.[id] === other)
      marks.push(line(x,y,cx,cy,active?'#895006':parentEdge?'#2C5FA1':'#C1BBCF',active?5:3))
    }
    for (const [id,v] of Object.entries(graph.vertices)) {
      const [x,y]=coords(id)
      const state=step.finishedIds?.includes(id)?'found':step.currentVertexId===id?'active':step.visitedIds?.includes(id)||step.outputIds.includes(id)?'read':'default'
      marks.push(...node(x,y,id,v.label,state,23))
      if (step.distance?.[id]!=null) marks.push(text(x+29,y-12,`d=${step.distance[id]}`,13,'#2C5FA1','start'))
    }
    const ids=step.frontierIds??step.callStackIds??step.outputIds
    marks.push(...chip(`${step.kind==='bfs'?'Hàng đợi':step.kind==='dfs'?'Ngăn xếp':'Đỉnh kề'}    ${ids.map(id=>graph.vertices[id].label).join(' · ')||'∅'}`,239))
  }
  return {width:646,height:313,marks}
}
