import test from 'node:test'
import assert from 'node:assert/strict'
import { LinkedList } from '../src/structures/linkedList.js'
import { enqueueQueue, dequeueQueue, frontQueue, isQueueEmpty } from '../src/structures/queue.js'
import { pushStackElement, popStackElement, peekStackElement, isStackEmpty } from '../src/structures/stack.js'
import { createList, generateListSteps, listStepLimit } from '../src/algorithms/linkedListOperations.js'
import { createQueue, generateQueueSteps, queueBackIndex, queuePseudocode, queueStepLimit } from '../src/algorithms/queueOperations.js'
import { siftDown, siftUp } from '../src/structures/binaryHeap.js'

// Linked list.
{
  test('khởi tạo danh sách liên kết', () => {
    const list = new LinkedList([10, 20, 30])

    assert.deepEqual(list.toArray(), [10, 20, 30])
    assert.equal(list.getSize(), 3)
    assert.equal(list.isEmpty(), false)
  })

  test('khởi tạo danh sách rỗng', () => {
    const list = new LinkedList()

    assert.deepEqual(list.toArray(), [])
    assert.equal(list.getSize(), 0)
    assert.equal(list.isEmpty(), true)
  })

  test('thêm phần tử vào cuối danh sách', () => {
    const list = new LinkedList([10, 20])

    list.append(30)

    assert.deepEqual(list.toArray(), [10, 20, 30])
  })

  test('thêm phần tử vào đầu danh sách', () => {
    const list = new LinkedList([20, 30])

    list.prepend(10)

    assert.deepEqual(list.toArray(), [10, 20, 30])
  })

  test('chèn phần tử vào giữa danh sách', () => {
    const list = new LinkedList([10, 30])

    list.insertAt(1, 20)

    assert.deepEqual(list.toArray(), [10, 20, 30])
  })

  test('chèn phần tử vào vị trí đầu và cuối', () => {
    const list = new LinkedList([20])

    list.insertAt(0, 10)
    list.insertAt(2, 30)

    assert.deepEqual(list.toArray(), [10, 20, 30])
  })

  test('xóa phần tử ở đầu danh sách', () => {
    const list = new LinkedList([10, 20, 30])

    assert.deepEqual(list.removeAt(0), {
      removedValue: 10,
      values: [20, 30],
    })
  })

  test('xóa phần tử ở giữa danh sách', () => {
    const list = new LinkedList([10, 20, 30])

    assert.deepEqual(list.removeAt(1), {
      removedValue: 20,
      values: [10, 30],
    })
  })

  test('xóa phần tử cuối cùng', () => {
    const list = new LinkedList([10])

    assert.deepEqual(list.removeAt(0), {
      removedValue: 10,
      values: [],
    })
    assert.equal(list.isEmpty(), true)
  })

  test('tìm vị trí xuất hiện đầu tiên của giá trị', () => {
    const list = new LinkedList([10, 20, 10, 30])

    assert.equal(list.find(10), 0)
    assert.equal(list.find(30), 3)
    assert.equal(list.find(99), -1)
  })

  test('lấy giá trị theo vị trí', () => {
    const list = new LinkedList([10, 20, 30])

    assert.equal(list.getAt(1), 20)
  })

  test('xóa toàn bộ danh sách', () => {
    const list = new LinkedList([10, 20, 30])

    assert.deepEqual(list.clear(), [])
    assert.equal(list.getSize(), 0)
    assert.equal(list.isEmpty(), true)
  })

  test('từ chối giá trị không phải số hữu hạn', () => {
    const list = new LinkedList()

    assert.throws(() => list.append('abc'), TypeError)
    assert.throws(() => list.append(Number.NaN), TypeError)
    assert.throws(() => list.append(Infinity), TypeError)
  })

  test('từ chối vị trí không hợp lệ khi chèn', () => {
    const list = new LinkedList([10, 20])

    assert.throws(() => list.insertAt(-1, 15), RangeError)
    assert.throws(() => list.insertAt(3, 15), RangeError)
    assert.throws(() => list.insertAt(1.5, 15), RangeError)
  })

  test('từ chối vị trí không hợp lệ khi xóa hoặc lấy giá trị', () => {
    const list = new LinkedList([10, 20])

    assert.throws(() => list.removeAt(-1), RangeError)
    assert.throws(() => list.removeAt(2), RangeError)
    assert.throws(() => list.getAt(2), RangeError)
  })

  test('không cho phép khởi tạo bằng dữ liệu không phải mảng', () => {
    assert.throws(() => new LinkedList('10,20'), TypeError)
  })
  // Xóa khi danh sách rỗng nói rõ "đang rỗng" (như Stack/Queue); vị trí sai trên danh sách không rỗng giữ thông báo cũ.
  test('xóa khi danh sách rỗng ném RangeError ghi rõ danh sách đang rỗng', () => {
    assert.throws(() => new LinkedList().removeAt(0), (error) => error instanceof RangeError && /đang rỗng/.test(error.message))
  })

  test('xóa vị trí sai trên danh sách không rỗng giữ thông báo "không hợp lệ", không nhắc rỗng', () => {
    const list = new LinkedList([10, 20])

    for (const index of [-1, 2, 5]) {
      assert.throws(
        () => list.removeAt(index),
        (error) => error instanceof RangeError && /Vị trí không hợp lệ/.test(error.message) && !/rỗng/.test(error.message),
        `vị trí ${index}`,
      )
    }
  })

  test('chèn vị trí > 0 và lấy giá trị trên danh sách rỗng vẫn ghi "Vị trí không hợp lệ" (không đổi ngoài ca xóa)', () => {
    assert.throws(() => new LinkedList().insertAt(1, 10), (error) => error instanceof RangeError && /Vị trí không hợp lệ/.test(error.message))
    assert.throws(() => new LinkedList().getAt(0), (error) => error instanceof RangeError && /Vị trí không hợp lệ/.test(error.message))
  })

  test('EDU3A2 Linked List: chuỗi mutation, HEAD/NULL và Find bất biến', () => {
    const list = new LinkedList()
    list.append(3)
    list.prepend(2)
    list.insertAt(1, 5)
    assert.deepEqual(list.toArray(), [2, 5, 3])
    assert.equal(list.getSize(), 3)
    assert.equal(list.head.value, 2)
    assert.equal(list.head.next.value, 5)
    assert.equal(list.head.next.next.value, 3)
    assert.equal(list.head.next.next.next, null)
    const copy = list.toArray()
    copy[0] = 99
    assert.deepEqual(list.toArray(), [2, 5, 3])
    assert.deepEqual(list.removeAt(1), { removedValue: 5, values: [2, 3] })
    assert.deepEqual(list.removeAt(0), { removedValue: 2, values: [3] })
    assert.deepEqual(list.removeAt(0), { removedValue: 3, values: [] })
    assert.equal(list.head, null)
    assert.equal(list.getSize(), 0)
    const duplicates = new LinkedList([5, 2, 2, 1])
    const head = duplicates.head
    const second = head.next
    assert.equal(duplicates.find(2), 1)
    assert.equal(duplicates.find(9), -1)
    assert.ok(duplicates.head === head && head.next === second)
    assert.deepEqual(duplicates.toArray(), [5, 2, 2, 1])
    assert.equal(duplicates.getSize(), 4)
    assert.throws(() => duplicates.insertAt(5, 9), RangeError)
    assert.deepEqual(duplicates.toArray(), [5, 2, 2, 1])
  })
}

// Queue.
{
  test('Enqueue thêm phần tử vào cuối Queue', () => {
    assert.deepEqual(
      enqueueQueue([10, 20], 30),
      [10, 20, 30],
    )
  })

  test('Enqueue không thay đổi Queue ban đầu', () => {
    const queue = [10, 20]

    enqueueQueue(queue, 30)

    assert.deepEqual(queue, [10, 20])
  })

  test('Dequeue lấy phần tử đầu tiên và trả về Queue mới', () => {
    const result = dequeueQueue([10, 20, 30])

    assert.deepEqual(result.queue, [20, 30])
    assert.equal(result.dequeuedValue, 10)
  })

  test('Dequeue không thay đổi Queue ban đầu', () => {
    const queue = [10, 20, 30]

    dequeueQueue(queue)

    assert.deepEqual(queue, [10, 20, 30])
  })

  test('Dequeue báo lỗi khi Queue rỗng', () => {
    assert.throws(
      () => dequeueQueue([]),
      RangeError,
    )
  })

  test('Front trả về phần tử đầu tiên mà không xóa', () => {
    const queue = [10, 20, 30]

    assert.equal(frontQueue(queue), 10)
    assert.deepEqual(queue, [10, 20, 30])
  })

  test('Front báo lỗi khi Queue rỗng', () => {
    assert.throws(
      () => frontQueue([]),
      RangeError,
    )
  })

  test('Nhận biết Queue rỗng', () => {
    assert.equal(isQueueEmpty([]), true)
    assert.equal(isQueueEmpty([10]), false)
  })

  test('Từ chối dữ liệu Queue không phải mảng', () => {
    assert.throws(
      () => enqueueQueue('10,20', 30),
      TypeError,
    )
  })

  test('Từ chối phần tử không phải số hữu hạn', () => {
    assert.throws(
      () => enqueueQueue([10], Infinity),
      TypeError,
    )
  })

  test('Từ chối Queue có phần tử không hợp lệ', () => {
    assert.throws(
      () => dequeueQueue([10, Infinity]),
      TypeError,
    )
  })

  test('Enqueue hoạt động với Queue rỗng', () => {
    assert.deepEqual(enqueueQueue([], 10), [10])
  })

  test('Dequeue phần tử cuối cùng tạo Queue rỗng', () => {
    const result = dequeueQueue([10])

    assert.deepEqual(result.queue, [])
    assert.equal(result.dequeuedValue, 10)
  })

  test('EDU3A2 Queue: FIFO, bản sao và validation khi Front', () => {
    const original = Object.freeze([3, 1, 2])
    const result = dequeueQueue(original)
    assert.equal(result.dequeuedValue, 3)
    assert.deepEqual(result.queue, [1, 2])
    assert.equal(dequeueQueue(result.queue).dequeuedValue, 1)
    result.queue[0] = 99
    const enqueued = enqueueQueue(original, 4)
    assert.deepEqual(enqueued, [3, 1, 2, 4])
    enqueued[0] = 99
    assert.deepEqual(original, [3, 1, 2])
    assert.equal(frontQueue(original), 3)
    assert.throws(() => frontQueue(Object.freeze([3, Infinity])), TypeError)
  })
}

// Stack.
{
  test('Push thêm phần tử lên đỉnh Stack', () => {
    assert.deepEqual(
      pushStackElement([10, 20], 30),
      [10, 20, 30],
    )
  })

  test('Push không thay đổi Stack ban đầu', () => {
    const stack = [10, 20]

    pushStackElement(stack, 30)

    assert.deepEqual(stack, [10, 20])
  })

  test('Pop lấy phần tử trên đỉnh và trả về Stack mới', () => {
    const result = popStackElement([10, 20, 30])

    assert.deepEqual(result.stack, [10, 20])
    assert.equal(result.poppedValue, 30)
  })

  test('Pop không hoạt động khi Stack rỗng', () => {
    assert.throws(
      () => popStackElement([]),
      RangeError,
    )
  })

  test('Peek đọc phần tử trên đỉnh mà không xóa', () => {
    const stack = [10, 20, 30]

    assert.equal(peekStackElement(stack), 30)
    assert.deepEqual(stack, [10, 20, 30])
  })

  test('Peek báo lỗi khi Stack rỗng', () => {
    assert.throws(
      () => peekStackElement([]),
      RangeError,
    )
  })

  test('Nhận biết Stack rỗng', () => {
    assert.equal(isStackEmpty([]), true)
    assert.equal(isStackEmpty([10]), false)
  })

  test('Từ chối dữ liệu Stack không phải mảng', () => {
    assert.throws(
      () => pushStackElement('10,20', 30),
      TypeError,
    )
  })

  test('Từ chối giá trị không hữu hạn', () => {
    assert.throws(
      () => pushStackElement([10], Infinity),
      TypeError,
    )
  })

  test('EDU3A2 Stack: LIFO, bản sao và validation khi Peek', () => {
    const original = Object.freeze([3, 1, 2])
    const result = popStackElement(original)
    assert.deepEqual(result.stack, [3, 1])
    assert.equal(result.poppedValue, 2)
    assert.equal(popStackElement(result.stack).poppedValue, 1)
    result.stack[0] = 99
    assert.deepEqual(original, [3, 1, 2])
    assert.deepEqual(popStackElement([7]), { stack: [], poppedValue: 7 })
    assert.equal(peekStackElement(original), 2)
    const invalid = Object.freeze([3, Infinity])
    assert.throws(() => peekStackElement(invalid), TypeError)
    assert.deepEqual(invalid, [3, Infinity])
  })
}

// Linear structures.
{
  // linked-list
  function checkList(list) {
    const { nodes, head, tail, doubly } = list
    assert(Object.isFrozen(list))
    assert(Object.isFrozen(nodes))
    assert.equal(head, nodes[0]?.id ?? null)
    assert.equal(tail, nodes.at(-1)?.id ?? null)
    assert.equal(new Set(nodes.map(node => node.id)).size, nodes.length)
    nodes.forEach((node, index) => {
      assert(Object.isFrozen(node))
      assert.equal(node.next, nodes[index + 1]?.id ?? (doubly ? null : head))
      if (doubly) assert.equal(node.prev, nodes[index - 1]?.id ?? null)
      else assert.equal(Object.hasOwn(node, 'prev'), false)
    })
  }

  const data = list => list.nodes.map(node => node.value)
  const visits = steps => steps.filter(step => step.pseudocodeLine === 2).map(step => step.active)

  for (const doubly of [true, false]) {
    test(`Linked list (doubly=${doubly}): all insert/remove positions retain valid links, original IDs and frozen trace`, () => {
      for (let size = 0; size <= 8; size++) {
        const values = Array.from({ length: size }, (_, i) => i % 3)
        const original = createList(values, doubly)
        const ids = original.nodes.map(node => node.id)
        for (const [operation, inserting, indices] of [
          ['insert-front', true, [0]], ['insert-back', true, [size]], ['insert-at', true, [...Array(size + 1).keys()]],
          ['delete-front', false, [0]], ['delete-back', false, [size - 1]], ['delete-at', false, [...Array(size).keys()]],
        ]) {
          for (const index of indices) {
            if ((inserting && size === 8) || (!inserting && size === 0)) {
              assert.throws(() => generateListSteps(original, operation, -7, index), RangeError)
              continue
            }
            const trace = generateListSteps(original, operation, -7, index)
            const last = trace.at(-1)
            assert(Object.isFrozen(trace))
            assert(trace.length <= listStepLimit(size))
            assert.deepEqual(trace.filter(step => step.finished), [last])
            for (const step of trace) {
              assert(Object.isFrozen(step))
              checkList(step.list)
            }
            const expectedValues = [...values], expectedIds = [...ids]
            expectedValues.splice(index, Number(!inserting), ...(inserting ? [-7] : []))
            expectedIds.splice(index, Number(!inserting), ...(inserting ? [size] : []))
            assert.deepEqual(data(last.list), expectedValues)
            assert.deepEqual(last.list.nodes.map(node => node.id), expectedIds)
            assert.deepEqual(data(original), values)
            assert.equal(trace[0].list, original)
            if (last.list.nodes.length === 8) continue
            const appended = generateListSteps(last.list, 'insert-back', 42)
            assert.equal(appended.at(-1).list.tail, last.list.nextId)
          }
        }
      }
    })
  }

  test('Circular traversal visits each ID once and terminates for empty lists, singletons and duplicates', () => {
    for (const values of [[], [9], [5, 5, 5, 5, 5, 5, 5, 5]]) {
      const list = createList(values, false)
      const steps = generateListSteps(list)
      assert.deepEqual(visits(steps), values.map((_, i) => i))
      assert.equal(steps.at(-1).visits, values.length)
      assert.equal(steps.at(-1).comparisons, 0)
      assert.equal(steps.at(-1).writes, 0)
      if (values.length > 1) assert.equal(steps.length, listStepLimit(values.length))
      assert.throws(() => generateListSteps(list, 'backward'), RangeError)
    }
    const singleton = createList([-2], false)
    assert.equal(singleton.nodes[0].next, singleton.head)
    const deleted = generateListSteps(singleton, 'delete-back').at(-1)
    assert.equal(deleted.writes, 2)
    assert.equal(deleted.list.head, null)
    assert.equal(deleted.list.tail, null)
  })

  test('Doubly linked traversal follows prev; search stops at the first match', () => {
    const list = createList([4, 1, 9, 1], true)
    assert.deepEqual(visits(generateListSteps(list, 'backward')), [3, 2, 1, 0])
    const trace = generateListSteps(list, 'search', 1)
    assert.deepEqual(visits(trace), [0, 1])
    assert.equal(trace.at(-1).found, true)
    assert.equal(trace.at(-1).comparisons, 2)
    const missing = generateListSteps(list, 'search', -1).at(-1)
    assert.equal(missing.found, false)
    assert.equal(missing.comparisons, 4)
  })

  test('Link counters include only initialized/changed pointer fields and stored endpoints', () => {
    const circular = createList([0, 1, 2], false)
    const removeTail = generateListSteps(circular, 'delete-back').at(-1)
    assert.deepEqual([removeTail.visits, removeTail.writes], [2, 2])
    assert.equal(removeTail.list.nodes.at(-1).next, removeTail.list.head)
    const addHead = generateListSteps(circular, 'insert-front', 8).at(-1)
    assert.deepEqual([addHead.visits, addHead.writes], [0, 3])
    const doubly = createList([0, 1, 2], true)
    const addMiddle = generateListSteps(doubly, 'insert-at', 8, 1).at(-1)
    assert.deepEqual([addMiddle.visits, addMiddle.writes], [1, 4])
    const removeBack = generateListSteps(doubly, 'delete-back').at(-1)
    assert.deepEqual([removeBack.visits, removeBack.writes], [0, 2])
  })

  test('Invalid operation, list values and indices fail before editing', () => {
    for (const input of [[Infinity], [1000], [2.5], new Array(1), Array(9).fill(1)]) {
      assert.throws(() => createList(input, false), RangeError)
    }
    const list = createList([1], true)
    for (const [operation, value, index] of [
      ['insert-marker', 2, 0], ['insert-at', NaN, 0], ['insert-at', 1, 2], ['delete-at', null, -1], ['delete-at', null, 1], ['search', 2.5],
    ]) assert.throws(() => generateListSteps(list, operation, value, index), RangeError)
    assert.deepEqual(data(list), [1])
  })

  // queue-operations
  const finish = steps => steps.at(-1)
  const run = (queue, ...args) => finish(generateQueueSteps(queue, ...args))
  const ringValues = queue => Array.from({ length: queue.size }, (_, i) => queue.slots[(queue.front + i) % queue.capacity])

  test('Circular queue wraps its physical Rear and then serves entries FIFO', () => {
    let queue = createQueue('circular-queue', [10, 20, 30], 3)
    assert.equal(run(queue, 'enqueue', 40).blocked, true)
    const removed = run(queue, 'dequeue')
    assert.equal(removed.result, 10)
    assert.deepEqual([removed.reads, removed.writes], [1, 1])
    assert.equal(removed.queue.front, 1)
    const steps = generateQueueSteps(removed.queue, 'enqueue', 40)
    queue = finish(steps).queue
    assert.equal(queueBackIndex(queue), 0)
    assert.deepEqual(queue.slots, [40, 20, 30])
    assert.deepEqual(ringValues(queue), [20, 30, 40])
    assert.deepEqual(steps[2].indices, [0])
    for (const expected of [20, 30, 40]) {
      const peek = run(queue, 'peek')
      assert.equal(peek.result, expected)
      assert.equal(peek.writes, 0)
      assert.equal(peek.queue, queue)
      const next = run(queue, 'dequeue')
      assert.equal(next.result, expected)
      queue = next.queue
    }
    assert.equal(queue.size, 0)
    assert.equal(queueBackIndex(queue), null)
    assert.equal(run(queue, 'dequeue').queue, queue)
  })

  test('Deque matches a reference array across both ends, at capacities 1 through 5', () => {
    const actions = ['push-front', 'push-back', 'pop-front', 'pop-back', 'peek-front', 'peek-back']
    for (let capacity = 1; capacity <= 5; capacity++) {
      let queue = createQueue('deque', [], capacity)
      const reference = []
      for (let i = 0; i < 150; i++) {
        const command = actions[(i * i + Math.floor(i / 6)) % actions.length]
        const [action, end] = command.split('-')
        const front = end === 'front'
        const blocked = action === 'push' ? reference.length === capacity : !reference.length
        const previous = queue
        const outcome = run(previous, command, i)
        queue = outcome.queue
        assert.equal(outcome.blocked, blocked)
        if (blocked) {
          assert.equal(queue, previous)
          assert.deepEqual([outcome.reads, outcome.writes], [0, 0])
        } else if (action === 'push') {
          if (front) reference.unshift(i)
          else reference.push(i)
          assert.deepEqual([outcome.reads, outcome.writes], [0, 1])
        } else {
          const expected = action === 'pop' ? (front ? reference.shift() : reference.pop()) : reference.at(front ? 0 : -1)
          assert.equal(outcome.result, expected)
          assert.equal(outcome.reads, 1)
          assert.equal(outcome.writes, Number(action === 'pop'))
        }
        assert.deepEqual(ringValues(queue), reference)
        assert.equal(queue.slots.filter(value => value !== null).length, reference.length)
      }
    }

    let deque = createQueue('deque', [10], 3)
    deque = run(deque, 'push-front', 5).queue
    assert.equal(deque.front, 2)
    deque = run(deque, 'push-back', 20).queue
    assert.equal(run(deque, 'pop-front').result, 5)
    assert.equal(run(deque, 'pop-back').result, 20)
  })

  test('Priority heap orders smaller priorities first and preserves FIFO among duplicates', () => {
    let queue = createQueue('priority-queue', [], 12)
    const reference = []
    for (let i = 0; i < 240; i++) {
      const push = (i % 5 < 3 || !reference.length) && reference.length < queue.capacity
      const order = queue.nextOrder
      const priority = (i * 17) % 5 - 2
      const trace = generateQueueSteps(queue, push ? 'enqueue' : 'dequeue', i % 7, priority)
      assert(trace.length <= queueStepLimit(queue.capacity))
      for (const step of trace.slice(0, -1)) assert.equal(step.queue, queue, 'provisional heap must not become the next operation input')
      assert(trace.every(step => step.pseudocodeLine >= 1 && step.pseudocodeLine <= queuePseudocode(queue.kind, push ? 'enqueue' : 'dequeue').length))
      const last = finish(trace)
      if (push) reference.push({ value: i % 7, priority, order })
      else {
        reference.sort((a, b) => a.priority - b.priority || a.order - b.order)
        assert.deepEqual(last.result, reference.shift())
      }
      queue = last.queue
      assert.equal(queue.size, reference.length)
      for (let child = 1; child < queue.size; child++) {
        const parent = queue.slots[Math.floor((child - 1) / 2)], entry = queue.slots[child]
        assert(parent.priority < entry.priority || parent.priority === entry.priority && parent.order < entry.order)
      }
    }

    const equal = createQueue('priority-queue', [{ value: 5, priority: 2 }, { value: 1, priority: 2 }], 2)
    const peek = generateQueueSteps(equal, 'peek')
    const code = queuePseudocode('priority-queue', 'peek')
    assert.equal(code[2], 'value = heap[0]')
    assert.equal(code.length, 4)
    assert.deepEqual(peek.map(step => step.pseudocodeLine), [1, 2, 3, 4])
    assert.equal(finish(peek).result.value, 5)
    assert.equal(finish(peek).queue, equal)
    assert.equal(finish(peek).writes, 0)
    assert.equal(run(equal, 'enqueue', 0, 1).blocked, true)
    assert.equal(run(run(equal, 'dequeue').queue, 'dequeue').result.value, 1)
  })

  test('Queue snapshots and seeds are isolated, and heap counts reflect explicit reads, writes and swaps', () => {
    const seed = [{ value: 4, priority: 3 }]
    const initial = createQueue('priority-queue', seed, 2)
    seed[0].priority = -999
    const trace = generateQueueSteps(initial, 'enqueue', 7, -1)
    const last = finish(trace)
    assert.deepEqual([last.reads, last.writes, last.comparisons, last.swaps], [4, 3, 1, 1])
    assert.equal(initial.slots[0].priority, 3)
    assert.equal(last.queue.slots[0].value, 7)
    for (const step of trace) {
      assert(Object.isFrozen(step))
      assert(Object.isFrozen(step.working))
      assert(Object.isFrozen(step.indices))
      assert(Object.isFrozen(step.queue.slots))
      assert(step.working.every(Object.isFrozen))
    }
    assert(Object.isFrozen(trace))
    assert.deepEqual(trace.filter(step => step.finished), [last])
    const singleton = createQueue('priority-queue', [{ value: 1, priority: 0 }], 1)
    const removed = run(singleton, 'dequeue')
    assert.deepEqual([removed.reads, removed.writes, removed.comparisons, removed.swaps], [1, 1, 0, 0])
    assert.equal(removed.queue.size, 0)
  })

  test('Queue input validation and generic heap mechanics cover empty and singleton cases', () => {
    assert.throws(() => createQueue('stack', [], 1), { name: 'RangeError', message: 'Loại hàng đợi không được hỗ trợ.' })
    for (const capacity of [0, 13, NaN, 2.5]) assert.throws(() => createQueue('deque', [], capacity), RangeError)
    assert.throws(() => createQueue('deque', [1, 2], 1), RangeError)
    assert.throws(() => createQueue('circular-queue', new Array(1), 1), RangeError)
    assert.throws(() => createQueue('priority-queue', [{ value: 1 }], 1), RangeError)
    const queue = createQueue('circular-queue', [], 1)
    assert.throws(() => generateQueueSteps(queue, 'pop-back'), RangeError)
    assert.throws(() => generateQueueSteps(queue, 'enqueue', -1000), RangeError)
    const items = [1, 3, 2, 0]
    siftUp(items, 3, (a, b) => a - b)
    assert.equal(items[0], 0)
    items[0] = 8
    siftDown(items, 0, (a, b) => a - b)
    assert.equal(items[0], 1)
    assert.doesNotThrow(() => siftDown([], 0, (a, b) => a - b))
  })
}
