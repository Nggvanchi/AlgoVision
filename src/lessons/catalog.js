// R2 topic catalogue; referenceStep locates the reference image without forcing trace length.
const entries = [
  {
    "id": "array",
    "name": "Array (Legacy)",
    "subtitle": "Mảng cơ bản",
    "category": "structures",
    "route": "/structures/array",
    "referenceStep": 6,
    "pdfPages": [
      1,
      2
    ]
  },
  {
    "id": "static-array",
    "name": "Static Array",
    "subtitle": "Mảng tĩnh",
    "category": "structures",
    "route": "/structures/static-array",
    "referenceStep": 3,
    "pdfPages": [
      3,
      4
    ]
  },
  {
    "id": "dynamic-array",
    "name": "Dynamic Array",
    "subtitle": "Mảng động",
    "category": "structures",
    "route": "/structures/dynamic-array",
    "referenceStep": 3,
    "pdfPages": [
      5,
      6
    ]
  },
  {
    "id": "matrix",
    "name": "Matrix",
    "subtitle": "Ma trận",
    "category": "structures",
    "route": "/structures/matrix",
    "referenceStep": 4,
    "pdfPages": [
      7,
      8
    ]
  },
  {
    "id": "stack",
    "name": "Stack",
    "subtitle": "Ngăn xếp",
    "category": "structures",
    "route": "/structures/stack",
    "referenceStep": 3,
    "pdfPages": [
      9,
      10
    ]
  },
  {
    "id": "queue",
    "name": "Queue",
    "subtitle": "Hàng đợi",
    "category": "structures",
    "route": "/structures/queue",
    "referenceStep": 3,
    "pdfPages": [
      11,
      12
    ]
  },
  {
    "id": "linked-list",
    "name": "Linked List",
    "subtitle": "Danh sách liên kết",
    "category": "structures",
    "route": "/structures/linked-list",
    "referenceStep": 3,
    "pdfPages": [
      13,
      14
    ]
  },
  {
    "id": "bst",
    "name": "Binary Search Tree",
    "subtitle": "Cây tìm kiếm nhị phân",
    "category": "structures",
    "route": "/structures/bst",
    "referenceStep": 2,
    "pdfPages": [
      15,
      16
    ]
  },
  {
    "id": "hash-table",
    "name": "Hash Table",
    "subtitle": "Bảng băm",
    "category": "structures",
    "route": "/structures/hash-table",
    "referenceStep": 4,
    "pdfPages": [
      17,
      18
    ]
  },
  {
    "id": "graph",
    "name": "Graph",
    "subtitle": "Đồ thị",
    "category": "structures",
    "route": "/structures/graph",
    "referenceStep": 2,
    "pdfPages": [
      19,
      20
    ]
  },
  {
    "id": "bubble-sort",
    "name": "Bubble Sort",
    "subtitle": "Sắp xếp nổi bọt",
    "category": "algorithms",
    "route": "/algorithms/bubble-sort",
    "referenceStep": 2,
    "pdfPages": [
      21,
      22
    ]
  },
  {
    "id": "selection-sort",
    "name": "Selection Sort",
    "subtitle": "Sắp xếp chọn",
    "category": "algorithms",
    "route": "/algorithms/selection-sort",
    "referenceStep": 5,
    "pdfPages": [
      23,
      24
    ]
  },
  {
    "id": "insertion-sort",
    "name": "Insertion Sort",
    "subtitle": "Sắp xếp chèn",
    "category": "algorithms",
    "route": "/algorithms/insertion-sort",
    "referenceStep": 2,
    "pdfPages": [
      25,
      26
    ]
  },
  {
    "id": "linear-search",
    "name": "Linear Search",
    "subtitle": "Tìm kiếm tuyến tính",
    "category": "algorithms",
    "route": "/algorithms/linear-search",
    "referenceStep": 3,
    "pdfPages": [
      27,
      28
    ]
  },
  {
    "id": "binary-search",
    "name": "Binary Search",
    "subtitle": "Tìm kiếm nhị phân",
    "category": "algorithms",
    "route": "/algorithms/binary-search",
    "referenceStep": 1,
    "pdfPages": [
      29,
      30
    ]
  },
  {
    "id": "bfs",
    "name": "BFS",
    "subtitle": "Duyệt theo chiều rộng",
    "category": "algorithms",
    "route": "/structures/graph/bfs",
    "referenceStep": 6,
    "pdfPages": [
      31,
      32
    ]
  },
  {
    "id": "dfs",
    "name": "DFS",
    "subtitle": "Duyệt theo chiều sâu",
    "category": "algorithms",
    "route": "/structures/graph/dfs",
    "referenceStep": 10,
    "pdfPages": [
      33,
      34
    ]
  }
]

export const topics = Object.freeze(entries.map(entry => Object.freeze({ ...entry, pdfPages: Object.freeze(entry.pdfPages) })))
export const topicById = id => topics.find(topic => topic.id === id) ?? null
export const topicByRoute = route => topics.find(topic => topic.route === route) ?? null
