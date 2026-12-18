import test from 'node:test'
import assert from 'node:assert/strict'
import { inventory, limits, startRouteProbe, checkRouteResponses } from '../scripts/check-asset-budgets.mjs'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

test('AV2 budget inventory reports raw JS, CSS, WOFF2 and total bytes for every regular artifact', () => {
  const temp = mkdtempSync(join(tmpdir(), 'algo-assets-'))
  try {
    mkdirSync(join(temp, 'assets'))
    for (const [file, size] of [['index.html', 19], ['assets/app.js', 5], ['assets/extras.mjs', 6], ['assets/app.css', 3], ['assets/font.woff2', 8], ['license.txt', 11]]) {
      writeFileSync(join(temp, file), Buffer.alloc(size))
    }
    const result = inventory(temp)
    assert.deepEqual(result.totals, { js: 11, css: 3, woff2: 8, dist: 52 })
    assert.equal(result.files.length, 6)
    assert.deepEqual(limits, { js: 350000, css: 140000, woff2: 175000, dist: 1200000, initialRoute: 1000000 })
  } finally { rmSync(temp, { recursive: true, force: true }) }
})

test('Cold route probe serves exact bytes and rejects over-budget or incomplete traces', async () => {
  const files = new Map(['/index.html', '/templates/app.html', '/assets/app.js', '/assets/app.css', '/fonts/font.woff2'].map(path => [path, Buffer.alloc(12)]))
  const probe = await startRouteProbe(files)
  try {
    for (const path of ['/', '/templates/app.html', '/assets/app.js', '/assets/app.css', '/fonts/font.woff2', '/assets/app.js']) {
      const response = await fetch(probe.origin + path)
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('content-encoding'), null)
      assert.equal((await response.arrayBuffer()).byteLength, 12)
    }
    const result = checkRouteResponses(probe.responses)
    assert.equal(result.passed, true)
    assert.equal(result.bytes, 72)
    assert.equal(checkRouteResponses(probe.responses.filter(record => record.path !== '/templates/app.html')).passed, false)
    const nearLimit = [...probe.responses, { path: '/extra.svg', status: 200, bytes: limits.initialRoute - 72 }]
    assert.equal(checkRouteResponses(nearLimit).passed, true)
    nearLimit.at(-1).bytes++
    assert.equal(checkRouteResponses(nearLimit).passed, false)
    await fetch(probe.origin + '/missing.svg')
    assert.equal(checkRouteResponses(probe.responses).passed, false)
  } finally { await probe.close() }
})
