import { execFile, execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs, promisify } from 'node:util'

export const limits = Object.freeze({ js: 350000, css: 140000, woff2: 175000, dist: 1200000, initialRoute: 1000000 })
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
}

export function inventory(root) {
  if (!lstatSync(root).isDirectory()) throw new Error('dist must be a real directory')
  const files = [], payloads = new Map()
  const totals = { js: 0, css: 0, woff2: 0, dist: 0 }
  const counts = { js: 0, css: 0, woff2: 0 }
  function visit(directory) {
    for (const name of readdirSync(directory).sort()) {
      const file = join(directory, name)
      const stat = lstatSync(file)
      if (stat.isSymbolicLink()) throw new Error('Symlink in dist: ' + file)
      if (stat.isDirectory()) { visit(file); continue }
      if (!stat.isFile()) throw new Error('Non-regular file in dist: ' + file)

      const path = relative(root, file).split(sep).join('/')
      const ext = extname(path).toLowerCase().slice(1)
      const type = ['js', 'mjs', 'cjs'].includes(ext) ? 'js' : ext
      const data = readFileSync(file)
      totals.dist += data.byteLength
      if (Object.hasOwn(counts, type)) {
        totals[type] += data.byteLength
        counts[type]++
      }
      payloads.set('/' + path, data)
      files.push({ path, type, bytes: data.byteLength, sha256: createHash('sha256').update(data).digest('hex') })
    }
  }
  visit(root)
  return { totals, counts, files, payloads }
}

// Use the exact dist bytes and an uncompressed, cache-free loopback origin.
// Count each completed response, including repeated requests.
export async function startRouteProbe(payloads, { port = 0, onResponse = () => {} } = {}) {
  const responses = []
  const origin = 'http://127.0.0.1'
  const server = createServer((request, response) => {
    let path
    try {
      path = decodeURIComponent(new URL(request.url, origin).pathname)
    } catch {
      response.writeHead(400).end()
      return
    }
    const key = path === '/' ? '/index.html' : path
    const data = payloads.get(key)
    if (!data || request.method !== 'GET') {
      response.writeHead(404).end()
      responses.push({ path, status: 404, bytes: 0 })
      return
    }
    response.writeHead(200, {
      'Content-Type': contentTypes[extname(key).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length': data.byteLength,
      'Cache-Control': 'no-store',
    })
    response.on('finish', () => {
      const record = { path, status: 200, bytes: data.byteLength }
      responses.push(record)
      onResponse(record)
    })
    response.end(data)
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', resolve)
  })
  return {
    origin: origin + ':' + server.address().port, responses,
    close() {
      return new Promise(resolve => {
        server.close(resolve)
        server.closeAllConnections()
      })
    },
  }
}

export function checkRouteResponses(responses) {
  const paths = responses.filter(response => response.status === 200).map(response => response.path)
  const required = ['/', '/templates/app.html']
  const missing = required.filter(path => !paths.includes(path))
  for (const ext of ['.js', '.css', '.woff2']) {
    if (!paths.some(path => path.endsWith(ext))) missing.push(ext)
  }
  const bytes = responses.reduce((total, response) => total + response.bytes, 0)
  return { bytes, responses, missing, passed: missing.length === 0 && responses.every(response => response.status === 200) && bytes <= limits.initialRoute }
}

async function measureWithBrowser(payloads, browser) {
  const profile = mkdtempSync(join(tmpdir(), 'algovision-budget-'))
  const probe = await startRouteProbe(payloads)
  try {
    const { stdout } = await promisify(execFile)(browser, [
      '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
      '--disable-sync', '--run-all-compositor-stages-before-draw', '--virtual-time-budget=8000',
      '--user-data-dir=' + profile, '--dump-dom', probe.origin + '/',
    ], { timeout: 45000, maxBuffer: 4 * 1024 * 1024 })
    if (!/<html\b[^>]*class="[^"]*\br2-enabled\b/.test(stdout) || !/id="dashboard-section"/.test(stdout)) {
      throw new Error('Chromium did not finish rendering the initial Dashboard route')
    }
    return checkRouteResponses(probe.responses)
  } finally {
    await probe.close()
    rmSync(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 150 })
  }
}

async function main() {
  const { values } = parseArgs({ options: {
    browser: { type: 'string' }, root: { type: 'string', default: 'dist' },
    serve: { type: 'string' }, 'inventory-only': { type: 'boolean' }, 'route-log': { type: 'string' },
  } })
  const { totals, counts, files, payloads } = inventory(resolve(values.root))
  const assetsPass = Object.keys(counts).every(type => counts[type] > 0 && totals[type] <= limits[type]) && totals.dist <= limits.dist
  if (values.serve) {
    const probe = await startRouteProbe(payloads, { port: Number(values.serve), onResponse: record => console.log(JSON.stringify(record)) })
    console.error('Asset probe listening on ' + probe.origin)
    return
  }

  let initialRoute
  if (values['route-log']) {
    const responses = readFileSync(values['route-log'], 'utf8').trim().split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line))
    for (const { path, bytes, status } of responses) {
      if (status !== 200 || bytes !== payloads.get(path === '/' ? '/index.html' : path)?.byteLength) {
        throw new Error('Response does not match the current dist: ' + path)
      }
    }
    initialRoute = checkRouteResponses(responses)
  } else if (!values['inventory-only']) {
    const edge = process.platform === 'win32' && join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe')
    const browser = values.browser ?? (edge && existsSync(edge) ? edge : undefined)
    if (!browser) throw new Error('Provide a Chromium executable with --browser or a cold browser trace with --route-log')
    initialRoute = await measureWithBrowser(payloads, browser)
  }
  const passed = assetsPass && (initialRoute?.passed ?? true)
  const status = passed ? initialRoute ? 'PASS' : 'INVENTORY_PASS_ROUTE_NOT_VERIFIED' : 'FAIL'
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
  const provenance = existsSync('.git') ? {
    checkoutSha: git('rev-parse', 'HEAD'),
    tree: git('rev-parse', 'HEAD^{tree}'),
    workingTreeDirty: !!git('status', '--porcelain'),
  } : {}
  console.log(JSON.stringify({ ...provenance, os: process.env.RUNNER_OS ?? process.platform, totals, limits, counts, files, initialRoute, status }, null, 2))
  if (!passed) process.exitCode = 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main()
