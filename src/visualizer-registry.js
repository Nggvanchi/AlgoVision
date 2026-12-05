import { initSearching } from './searching.js'
import { initSorting } from './sorting.js'
import { initArray } from './array.js'
import { initStack } from './stack.js'
import { initQueue } from './queue.js'
import { initLinkedList } from './linked-list.js'
import { initBst } from './bst.js'
import { initHashTable } from './hash-table.js'
import { initGraph } from './graph.js'

// Giữ thứ tự khởi tạo hiện hành. Sorting và Searching tự mở mô phỏng khi người dùng chọn.
export function initVisualizers(document, options) {
  initSorting(options)
  initSearching(options)
  initArray()
  initStack(document)
  initQueue(document)
  initLinkedList(document)
  initBst(document, options)
  initHashTable(document, options)
  initGraph(document, options)
}
