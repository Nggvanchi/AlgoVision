// Read-only M0 snapshot guard. Voluntary invocation is NOT a runtime boundary.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, realpathSync } from 'node:fs'
import { win32 as path } from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT = 'D:/Code/Projects/algovision-m0'
const COMMON = 'D:/Code/Projects/algovision/.git'
const GITDIR = COMMON + '/worktrees/algovision-m0'
const HEAD = '54ce06f970ddffdff4144f4d34941f620a57a77d'
const BRANCH = 'chore/migrate-to-codex'
const R7B = '99148b427ec06ee54a7f2d8bf61d1f60674a0b88'
const RULES_HASH = 'a36c6a53e0668992b08210d9de2659a1adaf21214168c0e6b6b59f63e46764bc'
const INDEX_HASH = '37e73dd34ba7637e21aadafe59282d8ad4bc2a42a5841f399b8e988a241f24be'
const GIT = 'C:\\Program Files\\Git\\cmd\\git.exe'
const RULES = '.codex/rules/algovision.rules'
const allowed = new Set([RULES, '.agents/scripts/git-policy-check.mjs',
  '.agents/scripts/m0-workspace-guard.mjs', 'tests/meta/git-policy-check.test.js',
  'tests/meta/m0-workspace-guard.test.js'])
const markers = ['index.lock', 'MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply']
const identityPaths = [ROOT, ROOT + '/.git', GITDIR, COMMON, GITDIR + '/index']
const hash = data => createHash('sha256').update(data).digest('hex')
const stop = reason => ({ decision: 'stop', reason })
const samePath = (a, b) => typeof a === 'string' && path.isAbsolute(a)
  && path.normalize(a).toLowerCase() === path.normalize(b).toLowerCase()
function requireCondition(ok, reason) { if (!ok) throw new Error(reason) }

function checkEnvironment(env) {
  requireCondition(env && typeof env === 'object' && !Array.isArray(env), 'Missing environment snapshot')
  const entries = Object.entries(env).filter(([key]) => /^GIT_/i.test(key))
  const values = new Map()
  for (const [key, value] of entries) {
    const upper = key.toUpperCase()
    requireCondition(typeof value === 'string' && !values.has(upper), 'Malformed or duplicated Git environment')
    values.set(upper, value)
    requireCondition(upper === 'GIT_PAGER' || upper === 'GIT_CONFIG_COUNT'
      || /^GIT_CONFIG_(KEY|VALUE)_(0|[1-9][0-9]*)$/.test(upper), 'Git environment redirection or unsupported override')
  }
  const countText = values.get('GIT_CONFIG_COUNT') ?? '0'
  requireCondition(/^(0|[1-9][0-9]*)$/.test(countText) && Number(countText) <= 32, 'Invalid Git config count')
  const count = Number(countText)
  for (const key of values.keys()) {
    const match = /^GIT_CONFIG_(KEY|VALUE)_([0-9]+)$/.exec(key)
    if (match) requireCondition(Number(match[2]) < count && values.has('GIT_CONFIG_COUNT'), 'Uncounted config injection')
  }
  for (let i = 0; i < count; i++) {
    const key = values.get('GIT_CONFIG_KEY_' + i)
    requireCondition(typeof key === 'string' && values.has('GIT_CONFIG_VALUE_' + i), 'Incomplete config injection')
    // Only the observed Codex Sites key families; values are never returned/logged.
    requireCondition(/^(credential\.https:\/\/chatgpt(?:-staging)?\.com\/backend-api\/codex\/sites\/git\/\.(helper|useHttpPath)|http\.https:\/\/chatgpt(?:-staging)?\.com\/backend-api\/codex\/sites\/git\/\.(proactiveAuth|followRedirects))$/i.test(key), 'Unapproved config injection')
  }
}
function nulRecords(text) {
  requireCondition(typeof text === 'string' && (text === '' || text.endsWith('\0')), 'Malformed NUL-delimited output')
  const records = text === '' ? [] : text.slice(0, -1).split('\0')
  requireCondition(records.every(r => r.length > 0), 'Empty NUL record')
  return records
}
function approvedPath(value) {
  return typeof value === 'string' && !value.includes('\\') && allowed.has(value)
}
function checkStatus(s) {
  const rows = nulRecords(s.status)
  requireCondition(rows[0] === '# branch.oid ' + HEAD && rows[1] === '# branch.head ' + BRANCH, 'Status identity mismatch')
  const seen = new Set()
  for (const row of rows.slice(2)) {
    requireCondition(row.startsWith('? '), 'Tracked, staged, conflicted or unknown status')
    const name = row.slice(2)
    requireCondition(approvedPath(name) && !seen.has(name), 'Status outside allowlist or duplicate')
    seen.add(name)
  }
  const untracked = nulRecords(s.untracked)
  requireCondition(untracked.length === seen.size && untracked.every(p => seen.has(p))
    && new Set(untracked).size === untracked.length, 'Status/untracked disagreement')
  requireCondition(nulRecords(s.staged).length === 0, 'Staged changes are forbidden')
  requireCondition(nulRecords(s.unstaged).length === 0, 'Unexpected tracked modifications')
  requireCondition(nulRecords(s.ignored).length === 0, 'Ignored entries require separate approval')
}

/** Pure verifier for a complete snapshot; does not update its pinned baseline. */
export function evaluateWorkspaceSnapshot(s) {
  try {
    requireCondition(s && typeof s === 'object' && !Array.isArray(s), 'Missing snapshot')
    checkEnvironment(s.env)
    for (const [field, expected] of [['cwd', ROOT], ['root', ROOT], ['gitdir', GITDIR], ['common', COMMON]]) {
      requireCondition(samePath(s[field], expected), 'Repository path mismatch: ' + field)
    }
    requireCondition(s.head === HEAD && s.branch === BRANCH && s.r7b === R7B, 'Branch, HEAD or R7b mismatch')
    requireCondition(s.rulesHash === RULES_HASH && s.indexHash === INDEX_HASH, 'Rules or index baseline mismatch')
    requireCondition(s.indexSignature === 'DIRC' && s.indexVersion === 2, 'Unsupported index header')
    requireCondition(s.pointer === 'gitdir: ' + GITDIR + '\n' && s.commondir === '../..\n'
      && s.gitdirPointer === ROOT + '/.git\n', 'Worktree metadata mismatch')
    requireCondition(Array.isArray(s.realpaths) && s.realpaths.length === identityPaths.length
      && s.realpaths.every((p, i) => samePath(p, identityPaths[i])), 'Canonical identity mismatch')
    requireCondition(Array.isArray(s.reparsePoints) && s.reparsePoints.length === 0, 'Reparse point detected')
    requireCondition(s.markers && markers.every(name => Object.hasOwn(s.markers, name) && s.markers[name] === false), 'Operation marker present or unreadable')
    checkStatus(s)
    return { decision: 'pass', runtimeEnforcement: false }
  } catch (error) {
    return stop(error instanceof Error ? error.message : 'Invalid snapshot')
  }
}

function defaultRunGit(args) {
  return spawnSync(GIT, ['--no-pager', '--no-optional-locks', '--no-lazy-fetch', ...args],
    { encoding: 'utf8', windowsHide: true, timeout: 10000, maxBuffer: 4 * 1024 * 1024 })
}
export function markerPresent(filename, stat) {
  try { stat(filename); return true }
  catch (error) { if (error?.code === 'ENOENT') return false; throw error }
}

/** Collector reads only fixed M0 paths and fixed Git queries. Adapters support in-memory tests. */
export function auditWorkspace({
  cwd = process.cwd(), env = process.env, runGit = defaultRunGit,
  read = readFileSync, stat = lstatSync, realpath = realpathSync,
} = {}) {
  try {
    requireCondition(samePath(cwd, ROOT), 'Cwd mismatch')
    checkEnvironment(env)
    function git(args) {
      const r = runGit(args)
      requireCondition(r && r.status === 0 && typeof r.stdout === 'string'
        && (r.stderr === '' || r.stderr === undefined) && !r.error, 'Git read failed')
      return r.stdout
    }
    function line(args) {
      const output = git(args)
      requireCondition(/^[^\r\n\0]+\r?\n$/.test(output), 'Invalid single-line Git output')
      return output.trimEnd()
    }
    const s = { cwd, env }
    s.root = line(['rev-parse', '--show-toplevel'])
    requireCondition(samePath(s.root, ROOT), 'Git root mismatch')
    s.gitdir = line(['rev-parse', '--git-dir'])
    s.common = line(['rev-parse', '--git-common-dir'])
    requireCondition(samePath(s.gitdir, GITDIR) && samePath(s.common, COMMON), 'Git metadata directory mismatch')
    s.head = line(['rev-parse', 'HEAD'])
    s.branch = line(['branch', '--show-current'])
    const r7b = line(['show-ref', '--verify', 'refs/heads/feat/r7b-touch-targets'])
    requireCondition(r7b === R7B + ' refs/heads/feat/r7b-touch-targets', 'R7b ref mismatch')
    s.r7b = R7B
    s.realpaths = []
    s.reparsePoints = []
    for (const filename of identityPaths) {
      const info = stat(filename)
      if (info.isSymbolicLink()) s.reparsePoints.push(filename)
      s.realpaths.push(realpath(filename))
    }
    s.markers = Object.fromEntries(markers.map(name => [name, markerPresent(GITDIR + '/' + name, stat)]))
    const index = read(GITDIR + '/index')
    requireCondition(Buffer.isBuffer(index) && index.length >= 12, 'Index is unreadable or truncated')
    s.indexHash = hash(index)
    s.indexSignature = index.toString('ascii', 0, 4)
    s.indexVersion = index.readUInt32BE(4)
    const rulesPath = ROOT + '/' + RULES
    requireCondition(!stat(rulesPath).isSymbolicLink() && samePath(realpath(rulesPath), rulesPath), 'Rules path is redirected')
    s.rulesHash = hash(read(rulesPath))
    s.pointer = read(ROOT + '/.git', 'utf8')
    s.commondir = read(GITDIR + '/commondir', 'utf8')
    s.gitdirPointer = read(GITDIR + '/gitdir', 'utf8')
    s.status = git(['status', '--porcelain=v2', '-z', '--branch', '--untracked-files=all'])
    s.unstaged = git(['diff', '--name-only', '-z'])
    s.staged = git(['diff', '--cached', '--name-only', '-z'])
    s.untracked = git(['ls-files', '--others', '--exclude-standard', '-z'])
    s.ignored = git(['ls-files', '--others', '--ignored', '--exclude-standard', '--directory', '-z'])
    git(['diff', '--check'])
    git(['diff', '--cached', '--check'])
    requireCondition(hash(read(GITDIR + '/index')) === s.indexHash && hash(read(rulesPath)) === s.rulesHash, 'Index or rules changed during collection')
    requireCondition(line(['rev-parse', 'HEAD']) === s.head && line(['branch', '--show-current']) === s.branch
      && samePath(line(['rev-parse', '--show-toplevel']), s.root), 'Identity changed during collection')
    return evaluateWorkspaceSnapshot(s)
  } catch {
    // Read errors can contain sensitive paths/config. Return a bounded diagnostic.
    return stop('Read failed, invalid output, or workspace identity changed')
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const evaluation = process.argv.length === 2 ? auditWorkspace() : stop('Guard accepts no baseline overrides')
  console.log(JSON.stringify(evaluation))
  process.exitCode = evaluation.decision === 'pass' ? 0 : 1
}
