// Layout thuần. Khi không có bố cục Studio, đỉnh đặt theo slot trên vòng tròn nên thêm/xóa đỉnh
// không làm đỉnh khác đổi chỗ. Slot k ở góc -90° + 45°·k quanh tâm (150, 150), bán kính quỹ đạo 115.
// Mọi đỉnh nằm trên một đường tròn nên dây cung giữa hai đỉnh không đi qua đỉnh thứ ba:
// gần nhất là cạnh slot k – k+2, cách đỉnh k+1 khoảng R(1 − cos 45°) ≈ 33,7px > bán kính đỉnh 18px.
// Cạnh được cắt lùi bán kính đỉnh ở hai đầu để không đè lên nhãn.
// Có hướng mà có cả u→v và v→u: mỗi chiều là một đường cong bậc hai, điểm điều khiển lệch 12px theo pháp tuyến
// (phía bên trái của chiều đi), nên hai chiều nằm hai phía; đường cong lệch tối đa 6px khỏi dây cung.
// Tọa độ làm tròn 1 chữ số bằng Number(x.toFixed(1)) để giống nhau trên mọi nền tảng.
export const GRAPH_LAYOUT = {
  size: 300,
  center: 150,
  orbitRadius: 115,
  vertexRadius: 18,
  curveOffset: 12,
  slotCount: 8,
}

// Sân khấu Studio: các slot ổn định, theo bố cục tự do của mẫu R4.
const studioSlots = [[47, 61], [147, 39], [85, 164], [187, 115], [52, 253], [176, 243], [266, 182], [257, 46]]

const round = (value) => Number(value.toFixed(1))

function slotPosition(slot, studio) {
  if (!Number.isInteger(slot) || slot < 0 || slot >= GRAPH_LAYOUT.slotCount) {
    throw new RangeError(`Slot ${slot} nằm ngoài ${GRAPH_LAYOUT.slotCount} vị trí của layout.`)
  }

  if (studio) {
    const [x, y] = studioSlots[slot]
    return { x, y }
  }

  const angle = (-90 + (360 / GRAPH_LAYOUT.slotCount) * slot) * (Math.PI / 180)
  return {
    x: round(GRAPH_LAYOUT.center + GRAPH_LAYOUT.orbitRadius * Math.cos(angle)),
    y: round(GRAPH_LAYOUT.center + GRAPH_LAYOUT.orbitRadius * Math.sin(angle)),
  }
}

// Điểm cách `from` một đoạn `length` theo hướng tới `toward`.
function pointToward(from, toward, length, square) {
  const dx = toward.x - from.x
  const dy = toward.y - from.y
  const norm = (square ? Math.max(Math.abs(dx), Math.abs(dy)) : Math.hypot(dx, dy)) || 1
  return { x: round(from.x + (dx / norm) * length), y: round(from.y + (dy / norm) * length) }
}

function curveControl(start, end) {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const norm = Math.hypot(dx, dy) || 1
  return {
    x: round((start.x + end.x) / 2 + (dy / norm) * GRAPH_LAYOUT.curveOffset),
    y: round((start.y + end.y) / 2 - (dx / norm) * GRAPH_LAYOUT.curveOffset),
  }
}

// Bẻ nhẹ cạnh thẳng nếu dây cung đụng đỉnh khác. Đỉnh và topology không đổi.
function avoidVertex(start, end, positions) {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const length = Math.hypot(dx, dy)
  for (const point of Object.values(positions)) {
    if (point === start || point === end) continue
    const x = point.x - start.x
    const y = point.y - start.y
    const t = (x * dx + y * dy) / length ** 2
    const offset = (x * dy - y * dx) / length
    if (t <= 0 || t >= 1 || Math.abs(offset) >= 26) continue
    const bend = offset > 0 ? -60 : 60
    return {
      x: round((start.x + end.x) / 2 + (dy / length) * bend),
      y: round((start.y + end.y) / 2 - (dx / length) * bend),
    }
  }
  return null
}

function layoutEdge(graph, positions, from, to, square) {
  const start = positions[from]
  const end = positions[to]
  const curved = graph.directed && graph.adjacency[to].includes(from)
  const control = curved
    ? curveControl(start, end)
    : square ? avoidVertex(start, end, positions) : null
  const radius = GRAPH_LAYOUT.vertexRadius

  return {
    from,
    to,
    arrow: graph.directed,
    control,
    start: pointToward(start, control ?? end, radius, square),
    end: pointToward(end, control ?? start, radius, square),
  }
}

// Danh sách cạnh cần vẽ: có hướng mỗi cung một cạnh; vô hướng mỗi cặp một cạnh, from là đỉnh slot nhỏ hơn.
function edgePairs(graph) {
  return Object.values(graph.vertices)
    .sort((first, second) => first.slot - second.slot)
    .flatMap((vertex) => graph.adjacency[vertex.id]
      .filter((to) => graph.directed || graph.vertices[to].slot > vertex.slot)
      .map((to) => [vertex.id, to]))
}

export function layoutGraph(graph, moved) {
  const studio = moved !== undefined
  const positions = Object.fromEntries(
    Object.values(graph.vertices).map((vertex) => [vertex.id, moved?.get(vertex.id) ?? slotPosition(vertex.slot, studio)]),
  )

  return {
    width: GRAPH_LAYOUT.size,
    height: GRAPH_LAYOUT.size,
    vertexRadius: GRAPH_LAYOUT.vertexRadius,
    vertices: positions,
    edges: edgePairs(graph).map(([from, to]) => layoutEdge(graph, positions, from, to, studio)),
  }
}
