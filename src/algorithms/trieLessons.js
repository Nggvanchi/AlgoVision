import { assertWithinStepLimit } from './stepLimit.js'

const TRIE_LIMITS = Object.freeze({ words: 10, length: 8, suggestions: 8 })
const node = (id, terminal = false, children = {}) => Object.freeze({ id, terminal, children: Object.freeze(children) })
const state = (root, size, nextId) => Object.freeze({ root, size, nextId })

function normalizeTrieWord(input) {
  if (typeof input !== 'string') throw new RangeError('Nhập một từ hoặc tiền tố.')
  const word = input.trim()
  if (!/^[A-Za-z]{1,8}$/.test(word)) throw new RangeError('Dùng 1–8 chữ cái A–Z, không dấu.')
  return word.toLowerCase()
}

function replaceAt(current, prefix, replacement, depth = 0) {
  if (depth === prefix.length) return replacement
  const letter = prefix[depth]
  const child = replaceAt(current.children[letter], prefix, replacement, depth + 1)
  const children = { ...current.children }
  if (child) children[letter] = child
  else delete children[letter]
  return node(current.id, current.terminal, children)
}

function collect(start, prefix, limit, visit) {
  const words = []
  function walk(current, word, ancestors) {
    visit?.(current, word, ancestors)
    if (current.terminal) words.push(word)
    for (const letter of Object.keys(current.children).sort()) {
      if (words.length === limit) break
      const child = current.children[letter]
      walk(child, word + letter, [...ancestors, child.id])
    }
  }
  walk(start, prefix, [])
  return words
}

export function trieSuggestions(trie, input) {
  const prefix = normalizeTrieWord(input)
  let current = trie.root
  for (const letter of prefix) {
    current = current.children[letter]
    if (!current) return Object.freeze([])
  }
  return Object.freeze(collect(current, prefix, TRIE_LIMITS.suggestions))
}

export const trieCode = Object.freeze([
  'node = root',
  'for letter in word: child = node.children[letter]',
  '    if child != NIL: node = child; else if op != insert: break',
  '    if child == NIL and op == insert: node = attachChild(node, letter)',
  'if op == insert: node.terminal = true; else if op == delete: node.terminal = false',
  'while not node.terminal and node.children.empty(): prune(node)',
  'for child in sorted(node.children): collect(child)',
  'return result',
])
const LINE = Object.freeze({ start: 1, lookup: 2, move: 3, create: 4, terminal: 5, prune: 6, collect: 7, finish: 8 })

// Deletion needs at most 3L + 4 steps including pruning. Autocomplete with
// prefix length p spends 2p finding the prefix, visits it and at most
// suggestions*(L-p) descendants, and emits start and finish. Each visited
// descendant leads to a returned word because the trie has no dead branches.
export const trieStepLimit = Math.max(
  3 * TRIE_LIMITS.length + 4,
  5 + TRIE_LIMITS.suggestions * (TRIE_LIMITS.length - 1),
)

export function generateTrieSteps(initial, operation = 'build', input) {
  if (!['build', 'insert', 'search', 'starts-with', 'delete', 'autocomplete'].includes(operation)) {
    throw new RangeError('Thao tác Trie không hợp lệ.')
  }
  const word = operation === 'build' ? '' : normalizeTrieWord(input)
  const steps = []
  let trie = initial, current = trie.root, active = current.id, prefix = ''
  let lookups = 0, visits = 0, writes = 0, pruned = 0, letter = null, result = null
  let path = [current.id], suggestions = []
  const emit = (pseudocodeLine, message, finished = false) => {
    assertWithinStepLimit(steps, trieStepLimit - 1, 'Trie')
    steps.push(Object.freeze({
      trie, committed: finished ? trie : initial, active, letter, path: Object.freeze([...path]),
      lookups, visits, writes, pruned, result, suggestions: Object.freeze([...suggestions]),
      pseudocodeLine, message, finished,
    }))
  }
  const finish = message => {
    emit(LINE.finish, message, true)
    return Object.freeze(steps)
  }
  if (operation === 'build') return finish(`Trie đã nạp ${trie.size} từ.`)
  emit(LINE.start, 'Bắt đầu ở gốc.')
  for (const char of word) {
    letter = char
    let child = current.children[char]
    lookups++
    emit(LINE.lookup, `Tìm nhánh «${char}».`)
    if (!child && operation !== 'insert') {
      result = false
      return finish(`Không có nhánh «${char}» sau «${prefix || 'gốc'}».`)
    }
    const created = !child
    if (created) {
      if (initial.size === TRIE_LIMITS.words) throw new RangeError('Trie đã đủ 10 từ phân biệt.')
      child = node(trie.nextId)
      const updated = node(current.id, current.terminal, { ...current.children, [char]: child })
      trie = state(replaceAt(trie.root, prefix, updated), trie.size, trie.nextId + 1)
      writes++
    }
    prefix += char
    current = child
    active = current.id
    path.push(active)
    visits++
    emit(created ? LINE.create : LINE.move,
      created ? `Tạo và đi vào nhánh «${char}».` : `Đi vào nhánh «${char}».`)
  }

  if (operation === 'autocomplete') {
    suggestions = []
    const prefixPath = path
    collect(current, prefix, TRIE_LIMITS.suggestions, (item, candidate, suffixPath) => {
      path = [...prefixPath, ...suffixPath]
      active = item.id
      letter = candidate.at(-1)
      visits++
      if (item.terminal) suggestions.push(candidate)
      emit(LINE.collect, item.terminal ? `Ghi nhận từ «${candidate}».` : `Xét tiền tố «${candidate}».`)
    })
    result = suggestions.length > 0
    return finish(`Có ${suggestions.length} gợi ý hiển thị cho «${word}».`)
  }

  if (operation === 'starts-with') {
    result = true
    return finish(`Có đường đi cho tiền tố «${word}».`)
  }

  result = current.terminal
  emit(LINE.terminal, result ? `«${word}» có dấu kết thúc từ.` : `«${word}» chưa có dấu kết thúc từ.`)
  if (operation === 'search') return finish(result ? `Tìm thấy từ «${word}».` : `Không tìm thấy từ «${word}».`)
  if (operation === 'insert' && result) return finish(`Từ «${word}» đã có trong Trie.`)
  if (operation === 'delete' && !result) return finish(`Không có từ «${word}» để xóa.`)

  const insert = operation === 'insert'
  if (insert && initial.size === TRIE_LIMITS.words) throw new RangeError('Trie đã đủ 10 từ phân biệt.')
  current = node(current.id, insert, { ...current.children })
  trie = state(replaceAt(trie.root, word, current), trie.size + (insert ? 1 : -1), trie.nextId)
  writes++
  result = true
  emit(LINE.terminal, insert ? `Đánh dấu kết thúc «${word}».` : `Bỏ dấu kết thúc «${word}».`)
  if (!insert) {
    for (let depth = word.length; depth > 0 && !current.terminal && !Object.keys(current.children).length; depth--) {
      trie = state(replaceAt(trie.root, word.slice(0, depth), null), trie.size, trie.nextId)
      prefix = word.slice(0, depth - 1)
      current = [...prefix].reduce((parent, char) => parent.children[char], trie.root)
      path.pop()
      active = current.id
      letter = word[depth - 1]
      writes++
      pruned++
      emit(LINE.prune, `Bỏ nhánh «${word.slice(0, depth)}» không còn dùng.`)
    }
  }
  return finish(insert ? `Đã thêm từ «${word}».` : `Đã xóa từ «${word}».`)
}

export function buildTrie(words) {
  if (!Array.isArray(words)) throw new RangeError('Cần một danh sách từ.')
  const values = [...new Set([...words].map(normalizeTrieWord))]
  if (values.length > TRIE_LIMITS.words) throw new RangeError('Dùng tối đa 10 từ phân biệt.')
  let trie = state(node(0), 0, 1)
  for (const word of values) trie = generateTrieSteps(trie, 'insert', word).at(-1).trie
  return trie
}
