import test from 'node:test'
import assert from 'node:assert/strict'
import { generateProbeSteps, probeCapacities, probeSequence } from '../src/algorithms/hashExpansion.js'
import { connectR2Shell } from '../src/lessons/shell.js'
import { withFullApp } from './helpers/app-dom.js'

// Hash expansion.
{
  const last = input => generateProbeSteps(input).at(-1)
  const keys = table => table.slots.filter(cell => cell.kind === 'occupied').map(cell => cell.key).sort((a,b) => a-b)
  const mod = (value, divisor) => value - divisor * Math.floor(value / divisor)

  test('Quadratic Probing exhausts reachable slots before a non-full table and reports the exact sequence', () => {
    const table = last({ seed: [0, 5, 10] }).expansion
    const failed = last({ table, operation: 'insert', key: 15 })
    assert.equal(failed.result, 'probe-exhausted')
    assert.equal(failed.expansion.size, 3)
    assert.equal(failed.expansion.slots.filter(slot => slot.kind === 'empty').length, 2)
    assert.deepEqual(failed.sequence, [0, 1, 4])
    assert.deepEqual([failed.probes, failed.comparisons, failed.writes], [3, 3, 0])
    const built = last({ seed: [0, 5, 10, 15] })
    assert.equal(built.result, 'build-skipped')
    assert.deepEqual(keys(built.expansion), [0, 5, 10])
  })

  test('Double Hashing has a nonzero coprime jump and covers every slot, including negative keys', () => {
    for (const m of probeCapacities) {
      for (let key = -140; key <= 140; key++) {
        const expected = Array.from({ length: m }, (_, i) => mod(key + i * (1 + mod(key, m - 1)), m))
        for (const strategy of ['double', 'rehashing']) {
          const actual = [...probeSequence(key, m, strategy)]
          assert.equal(new Set(actual).size, m)
          assert.deepEqual(actual, expected)
        }
        const quadratic = [...probeSequence(key, m, 'quadratic')]
        assert.deepEqual(quadratic, Array.from({ length: (m + 1) / 2 }, (_, i) => mod(key + i * i, m)))
        assert.equal(new Set(quadratic).size, (m + 1) / 2)
      }
    }
    const t = last({ strategy: 'double', seed: [-10, -5, 0, 5, 10] }).expansion
    const full = last({ strategy: 'double', table: t, operation: 'insert', key: 15 })
    assert.equal(full.result, 'full')
    assert.equal(full.probes, 5)
    const empty = last({ strategy: 'double', operation: 'search', key: -1 })
    assert.equal(empty.result, 'missing')
    assert.deepEqual([empty.probes, empty.comparisons, empty.writes], [1, 0, 0])
  })

  test('Tombstones preserve reachability, defer reuse until duplicate detection, and count only real operations', () => {
    for (const strategy of ['quadratic', 'double']) {
      let table = last({ strategy, seed: [0, 20] }).expansion
      const deleted = last({ strategy, table, operation: 'delete', key: 0 })
      assert.equal(deleted.expansion.tombstones, 1)
      assert.equal(deleted.expansion.slots[0].kind, 'tombstone')
      assert.deepEqual([deleted.probes, deleted.comparisons, deleted.writes], [1, 1, 1])
      table = deleted.expansion
      const found = last({ strategy, table, operation: 'search', key: 20 })
      assert.equal(found.result, 'found')
      assert.deepEqual(found.sequence, [0, 1])
      const duplicate = last({ strategy, table, operation: 'insert', key: 20 })
      assert.equal(duplicate.result, 'duplicate')
      assert.deepEqual([duplicate.probes, duplicate.comparisons, duplicate.writes], [2, 1, 0])
      assert.equal(duplicate.expansion.tombstones, 1)
      const reused = last({ strategy, table, operation: 'insert', key: 40 })
      assert.equal(reused.expansion.slots[0].key, 40)
      assert.equal(reused.expansion.tombstones, 0)
      assert.deepEqual(keys(reused.expansion), [20,40])
      assert.deepEqual([reused.probes, reused.comparisons, reused.writes], [3, 1, 1])
    }
  })

  test('Automatic rehash uses projected live load, transfers all keys and drops old tombstones', () => {
    const strategy = 'rehashing'
    const seeded = last({ strategy, seed: [0, 5, 10] })
    assert.equal(seeded.expansion.capacity, 5)
    const deleted = last({ strategy, table: seeded.expansion, operation: 'delete', key: 5 })
    const inserted = last({ strategy, table: deleted.expansion, operation: 'insert', key: 15 })
    assert.equal(inserted.expansion.capacity, 5)
    assert.equal(last({ strategy, table: inserted.expansion, operation: 'insert', key: 15 }).expansion.capacity, 5)
    const steps = generateProbeSteps({ strategy, table: inserted.expansion, operation: 'insert', key: 1 })
    const grow = steps.find(step => step.pseudocodeLine === 6)
    const end = steps.at(-1)
    assert.equal(grow.previousTable.capacity, 5)
    assert.equal(grow.expansion.capacity, 11)
    assert.equal(grow.expansion.size, 0)
    assert.deepEqual(keys(grow.previousTable), [0, 10, 15])
    assert.deepEqual(keys(end.expansion), [0, 1, 10, 15])
    assert.deepEqual([end.expansion.tombstones, end.scans, end.writes], [0, 5, 4])
    const dirty = last({ strategy, table: end.expansion, operation: 'delete', key: 10 }).expansion
    const clean = last({ strategy, table: dirty, operation: 'rehash' })
    assert.equal(dirty.tombstones, 1)
    assert.equal(clean.previousTable.tombstones, 1)
    assert.equal(clean.expansion.capacity, 11)
    assert.equal(clean.expansion.tombstones, 0)
    assert.deepEqual(keys(clean.expansion), [0, 1, 15])
    assert.equal(clean.scans, 11)
  })

  test('Fixed and growing tables preserve a Set over mixed operations and bounded failures', () => {
    for (const strategy of ['quadratic', 'double', 'rehashing']) {
      let table = last({ strategy }).expansion
      const expected = new Set()
      let prng = 9
      for (let i = 0; i < 240; i++) {
        prng = (Math.imul(prng, 1664525) + 1013904223) >>> 0
        const key = (prng >>> 5) % 47 - 23
        const operation = i % 5 < 3 ? 'insert' : i % 5 === 3 ? 'search' : 'delete'
        const trace = generateProbeSteps({ strategy, operation, key, table })
        const result = trace.at(-1)
        if (operation === 'insert') {
          if (expected.has(key)) assert.equal(result.result, 'duplicate')
          else if (result.result === 'inserted') expected.add(key)
          else if (result.result === 'full') assert.equal(table.size, table.capacity)
          else if (result.result === 'probe-exhausted') {
            assert.equal(strategy, 'quadratic')
            const reachable = Array.from({ length: (table.capacity + 1) / 2 }, (_, i) => mod(key + i * i, table.capacity))
            assert(reachable.every(index => table.slots[index].kind === 'occupied'))
            assert(table.size < table.capacity)
          } else {
            assert.equal(strategy, 'rehashing')
            assert.equal(result.result, 'capacity-limit')
            assert.equal(table.capacity, 47)
          }
        } else if (operation === 'search') assert.equal(result.result, expected.has(key) ? 'found' : 'missing')
        else assert.equal(result.result, expected.delete(key) ? 'deleted' : 'missing')
        assert.deepEqual(keys(result.expansion), [...expected].sort((a,b)=>a-b))
        for (const step of trace) {
          assert.equal(step.expansion.slots.length, step.expansion.capacity)
          assert.equal(step.expansion.size, keys(step.expansion).length)
          assert.equal(step.expansion.slots.filter(slot => slot.kind === 'tombstone').length, step.expansion.tombstones)
          assert(step.sequence.length <= step.expansion.capacity)
          assert.equal(new Set(step.sequence).size, step.sequence.length)
          assert(step.comparisons <= step.probes)
        }
        assert(trace.length <= 4096)
        table = result.expansion
      }
    }
  })

  test('Snapshots are isolated and malformed keys, states and capacities are rejected', () => {
    const t = { strategy:'double', capacity:5, size:1, tombstones:0,
      slots:[{kind:'occupied',key:0}, ...Array.from({length:4},()=>({kind:'empty'}))] }
    const trace = generateProbeSteps({ strategy: 'double', table: t, operation: 'delete', key: 0 })
    t.slots[0].key = 2
    assert.equal(trace[0].expansion.slots[0].key, 0)
    assert.equal(trace.at(-1).expansion.slots[0].kind, 'tombstone')
    assert.throws(() => { trace[0].expansion.slots[0].key = 33 }, TypeError)
    assert.throws(() => { trace.at(-1).sequence.push(0) }, TypeError)
    assert.throws(() => generateProbeSteps({ capacity:6 }), RangeError)
    assert.throws(() => generateProbeSteps({ seed:Array(17).fill(0) }), RangeError)
    assert.throws(() => generateProbeSteps({ seed:[NaN] }), RangeError)
    assert.throws(() => generateProbeSteps({ seed:Array(1) }), RangeError)
    assert.throws(() => generateProbeSteps({ strategy:'double', table:{...t, size:2} }), RangeError)
  })
}

// Hash expansion ui.
{
  const withProbe = run => withFullApp(({ document, window, scheduler }) => {
    const bridge = connectR2Shell(document, { scheduler })
    const $ = selector => document.querySelector(selector)
    const click = selector => $(selector).click()
    const form = $('form:has([name=probeStrategy])')
    const fields = form.elements
    const set = (field, value) => {
      fields[field].value = value
      fields[field].dispatchEvent(new window.Event('change', { bubbles: true }))
    }
    const seek = position => {
      const slider = $('.r2-slider')
      slider.value = position === 'last' ? slider.max : String(position)
      slider.dispatchEvent(new window.Event('input'))
    }
    try { run({ $, click, fields, form, set, seek, window, document, scheduler, snapshot: bridge.controller.getSnapshot }) }
    finally { bridge.unmount() }
  }, { url: 'https://example.test/' })

  test('Hash expansion opens through Dashboard, Library, Sidebar, Global Search and a deep link', () => withProbe(({ $, click, window, snapshot, form }) => {
    const expectExpansion = () => {
      assert.equal(snapshot().lesson.topic.id, 'hash-table-expansion')
      assert.equal(Object.hasOwn(snapshot().lesson.topic, 'pdfPages'), false)
      assert.equal(form.hidden, false)
      assert.equal(window.location.hash, '#/structures/hash-table-expansion')
    }
    click('#dashboard-section [data-dashboard-open="structure:hash-table-expansion"]')
    expectExpansion()
    click('.nav-item[data-page=structures]')
    click('[data-structure-target=hash-table-expansion]')
    expectExpansion()
    click('.nav-item[data-page=structures]')
    click('[data-structure-nav=hash-table-expansion]')
    expectExpansion()
    click('#global-search-open')
    const query = $('#global-search-query')
    query.value = 'Double Hashing'
    query.dispatchEvent(new window.Event('input', { bubbles: true }))
    click('#global-search-results button')
    expectExpansion()
    click('#r2-know-tab')
    assert.match($('#r2-know-panel').textContent, /nguyên tố cùng nhau/)
    window.location.hash = '#/structures/hash-table'
    window.dispatchEvent(new window.Event('hashchange'))
    assert.equal(snapshot().lesson.topic.id, 'hash-table')
    assert.equal(form.hidden, true)
    assert.equal(snapshot().step.table.strategy, 'chaining')
    assert.deepEqual([...$('#hash-table-strategy').options].map(x => x.value), ['chaining', 'probing'])
    assert.equal(snapshot().lesson.topic.pdfPages.length, 2)
    window.location.hash = '#/structures/hash-table-expansion'
    window.dispatchEvent(new window.Event('hashchange'))
    expectExpansion()
  }))

  test('Hash expansion validates input, focuses errors, and supports keyboard slot selection', () => withProbe(({ $, click, fields, set, seek, window, document, snapshot }) => {
    click('#dashboard-section [data-dashboard-open="structure:hash-table-expansion"]')
    seek('last')
    const canvas = $('.r2-scene')
    const item = canvas.querySelector('[data-ordered-key=slot-1]')
    item.dispatchEvent(new window.Event('click',{ bubbles: true }))
    assert.equal(item.hasAttribute('data-ordered-selected'), true)
    assert(document.activeElement === canvas)
    canvas.dispatchEvent(new window.KeyboardEvent('keydown',{ key: 'End', bubbles: true }))
    assert.equal(canvas.querySelector('[data-ordered-selected]').dataset.orderedKey,'slot-4')
    assert.match($('[data-probe-selection]').textContent, /ô 4: khóa 10/)
    fields.probeSeed.value = '4,1,,3'
    click('[value=probe-load]')
    assert.equal(fields.probeSeed.getAttribute('aria-invalid'), 'true')
    assert(document.activeElement === fields.probeSeed)
    fields.probeSeed.value = '0, 5, 10'
    click('[value=probe-load]')
    assert.equal($('#av2-probe-feedback').dataset.state,'success', $('#av2-probe-feedback').textContent)
    seek('last')
    fields.probeKey.value = '15'
    click('[value=probe-run]')
    assert.equal($('#av2-probe-feedback').dataset.state,'error')
    assert.match($('#av2-probe-feedback').textContent,/Chuỗi dò/)
    seek('last')
    assert.equal(snapshot().step.result,'probe-exhausted')
    set('probeOperation','search')
    fields.probeKey.value = '5'
    click('[value=probe-run]')
    seek('last')
    assert.equal(snapshot().step.result,'found')
  }))

  test('Rapid strategy/capacity changes cancel playback, reset presets and expose both rehash tables', () => withProbe(({ $, click, set, seek, window, fields, scheduler, snapshot }) => {
    click('#dashboard-section [data-dashboard-open="structure:hash-table-expansion"]')
    $('.r2-speed').value = '4'
    click('.r2-play')
    assert.equal(scheduler.scheduledDelays.at(-1),162.5)
    assert.equal(scheduler.pendingCount,1)
    set('probeStrategy','double')
    assert.equal(scheduler.pendingCount,0, $('#av2-probe-feedback').textContent)
    set('probeCapacity','11')
    assert.equal(snapshot().step.expansion.capacity,11)
    set('probeStrategy','rehashing')
    fields.probePreset.click()
    seek('last')
    assert.equal(snapshot().step.expansion.capacity,11)
    const rehash = snapshot().lesson.steps.findIndex(step => step.previousTable && step.phase === 'rehash')
    seek(rehash)
    assert($('[data-ordered-key=old-0]'))
    assert($('[data-ordered-key=slot-0]'))
    const canvas = $('.r2-scene')
    canvas.dispatchEvent(new window.KeyboardEvent('keydown',{ key:'Home', bubbles:true }))
    assert.match($('[data-probe-selection]').textContent,/Bảng cũ/)
    set('probeOperation','rehash')
    click('[value=probe-run]')
    assert.match($('#av2-probe-feedback').textContent,/bước ổn định/)
    seek('last')
    click('[value=probe-run]')
    seek('last')
    assert.equal(snapshot().step.result, 'rehashed')
    fields.probeReset.click()
    assert.equal(snapshot().step.expansion.capacity, 5)
  }))
}
