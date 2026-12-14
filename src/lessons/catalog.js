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

// Extension topics have their own routes and no PDF or reference-step metadata.
export const extensionTopics = Object.freeze([
  ['circular-queue', 'Circular Queue', 'Hàng đợi vòng', 'structures'],
  ['deque', 'Deque', 'Hàng đợi hai đầu', 'structures'],
  ['priority-queue', 'Priority Queue', 'Hàng đợi ưu tiên', 'structures'],
  ['doubly-linked-list', 'Doubly Linked List', 'Danh sách liên kết đôi', 'structures'],
  ['circular-linked-list', 'Circular Singly Linked List', 'Danh sách liên kết đơn vòng', 'structures'],
  ['merge-sort', 'Merge Sort', 'Sắp xếp trộn'],
  ['quick-sort', 'Quick Sort', 'Sắp xếp nhanh'],
  ['jump-search', 'Jump Search', 'Nhảy theo khối rồi quét tuyến tính trong khối ứng viên'],
  ['interpolation-search', 'Interpolation Search', 'Ước lượng chỉ số dựa trên giá trị hai biên của vùng tìm kiếm'],
  ['exponential-search', 'Exponential Search', 'Nhân đôi biên tìm kiếm rồi áp dụng tìm nhị phân trong vùng đã chặn'],
  ['binary-heap', 'Binary Heap', 'Cây nhị phân đầy đủ', 'structures'],
  ['heap-sort', 'Heap Sort', 'Sắp xếp bằng đống'],
  ['counting-sort', 'Counting Sort', 'Đếm tần suất và dùng tổng tích lũy để đặt phần tử ổn định'],
  ['radix-sort', 'Radix Sort', 'Phân phối và thu xô FIFO theo từng chữ số, từ hàng đơn vị'],
  ['shell-sort', 'Shell Sort', 'Chèn theo các nhóm cách nhau một khoảng, giảm khoảng đến 1'],
  ['avl-tree', 'AVL Tree', 'Cây tìm kiếm nhị phân tự cân bằng', 'structures'],
  ['trie', 'Trie', 'Cây tiền tố để lưu từ và gợi ý khi nhập', 'structures'],
  ['red-black-tree', 'Red-Black Tree', 'Cây tìm kiếm nhị phân cân bằng bằng màu và phép xoay', 'structures'],
  ['dijkstra', 'Dijkstra', 'Đường đi ngắn nhất có trọng số'],
  ['prim', 'Prim', 'Cây khung nhỏ nhất bằng hàng đợi ưu tiên'],
  ['kruskal', 'Kruskal', 'Cây khung nhỏ nhất bằng tập hợp rời nhau'],
  ['topological-sort', 'Topological Sort', 'Xếp thứ tự đỉnh theo quan hệ phụ thuộc'],
  ['bellman-ford', 'Bellman-Ford', 'Tìm đường đi từ một nguồn và phát hiện chu trình âm có thể tới'],
  ['floyd-warshall', 'Floyd-Warshall', 'Tính khoảng cách và truy vết đường đi cho mọi cặp đỉnh'],
  ['hash-table-expansion', 'Hash Table mở rộng', 'Quadratic Probing, Double Hashing và Rehashing', 'structures'],
].map(([id, name, subtitle, category = 'algorithms']) => Object.freeze({ id, name, subtitle, category, route: `/${category}/${id}` })))
