// Catalogue order is the design contract: two PDF pages per topic.
// Keep route and page derivation centralized rather than repeating them in every row.
const entries = [
  ["array", "Array (Legacy)", "Mảng cơ bản", 6],
  ["static-array", "Static Array", "Mảng tĩnh", 3],
  ["dynamic-array", "Dynamic Array", "Mảng động", 3],
  ["matrix", "Matrix", "Ma trận", 4],
  ["stack", "Stack", "Ngăn xếp", 3],
  ["queue", "Queue", "Hàng đợi", 3],
  ["linked-list", "Linked List", "Danh sách liên kết", 3],
  ["bst", "Binary Search Tree", "Cây tìm kiếm nhị phân", 2],
  ["hash-table", "Hash Table", "Bảng băm", 4],
  ["graph", "Graph", "Đồ thị", 2],
  ["bubble-sort", "Bubble Sort", "Sắp xếp nổi bọt", 2],
  ["selection-sort", "Selection Sort", "Sắp xếp chọn", 5],
  ["insertion-sort", "Insertion Sort", "Sắp xếp chèn", 2],
  ["linear-search", "Linear Search", "Tìm kiếm tuyến tính", 3],
  ["binary-search", "Binary Search", "Tìm kiếm nhị phân", 1],
  ["bfs", "BFS", "Duyệt theo chiều rộng", 6],
  ["dfs", "DFS", "Duyệt theo chiều sâu", 10],
]

export const topics = Object.freeze(entries.map(([id, name, subtitle, referenceStep], index) => {
  const category = index < 10 ? 'structures' : 'algorithms'
  const route = id === 'bfs' || id === 'dfs' ? `/structures/graph/${id}` : `/${category}/${id}`
  return Object.freeze({ id, name, subtitle, category, route, referenceStep, pdfPages: Object.freeze([2 * index + 1, 2 * index + 2]) })
}))
export const topicById = id => topics.find(topic => topic.id === id) ?? null
export const topicByRoute = route => topics.find(topic => topic.route === route) ?? null
