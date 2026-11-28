import test, { mock } from 'node:test'
import assert from 'node:assert/strict'
import childProcess from 'node:child_process'
import { syncBuiltinESMExports } from 'node:module'
import * as guard from '../../.agents/scripts/m0-workspace-guard.mjs'

const root = 'D:/Code/Projects/algovision-m0'
const gitdir = 'D:/Code/Projects/algovision/.git/worktrees/algovision-m0'
const common = 'D:/Code/Projects/algovision/.git'
const head = '54ce06f970ddffdff4144f4d34941f620a57a77d'
const branch = 'chore/migrate-to-codex'
const rulesHash = 'a36c6a53e0668992b08210d9de2659a1adaf21214168c0e6b6b59f63e46764bc'
const indexHash = '37e73dd34ba7637e21aadafe59282d8ad4bc2a42a5841f399b8e988a241f24be'
const allowed = ['.codex/rules/algovision.rules', '.agents/scripts/git-policy-check.mjs',
  '.agents/scripts/m0-workspace-guard.mjs', 'tests/meta/git-policy-check.test.js',
  'tests/meta/m0-workspace-guard.test.js']
const markers = ['index.lock', 'MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply']
function snapshot() {
  return {
    cwd: root, root, gitdir, common, head, branch,
    status: `# branch.oid ${head}\0# branch.head ${branch}\0? .codex/rules/algovision.rules\0`,
    unstaged: '', staged: '', untracked: '.codex/rules/algovision.rules\0', ignored: '',
    rulesHash, indexHash, indexSignature: 'DIRC', indexVersion: 2,
    pointer: `gitdir: ${gitdir}\n`, commondir: '../..\n', gitdirPointer: `${root}/.git\n`,
    realpaths: [root, `${root}/.git`, gitdir, common, `${gitdir}/index`],
    reparsePoints: [], markers: Object.fromEntries(markers.map(name => [name, false])),
    r7b: '99148b427ec06ee54a7f2d8bf61d1f60674a0b88', env: {},
  }
}
const check = data => guard.evaluateWorkspaceSnapshot(data)
test('guard chấp nhận đúng baseline, không coi đây là runtime enforcement', () => {
  const data = snapshot()
  const before = structuredClone(data)
  assert.equal(check(data).decision, 'pass', 'Baseline hợp lệ phải PASS')
  assert.deepEqual(data, before, 'Không sửa snapshot caller')
})
test('guard chấp nhận đúng năm đường dẫn đã duyệt', () => {
  const s = snapshot()
  s.untracked = allowed.join('\0') + '\0'
  s.status = `# branch.oid ${head}\0# branch.head ${branch}\0` + allowed.map(p => `? ${p}\0`).join('')
  assert.equal(check(s).decision, 'pass')
})
for (const field of ['cwd', 'root', 'gitdir', 'common', 'head', 'branch', 'rulesHash', 'indexHash',
  'pointer', 'commondir', 'gitdirPointer', 'r7b']) {
  test(`STOP khi lệch ${field}`, () => {
    const s = snapshot()
    s[field] = 'unexpected'
    assert.equal(check(s).decision, 'stop', `Phải STOP khi lệch ${field}`)
  })
}
for (const marker of markers) test(`STOP operation marker ${marker}`, () => {
  const s = snapshot()
  s.markers[marker] = true
  assert.equal(check(s).decision, 'stop')
})
for (const name of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE',
  'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_CONFIG_PARAMETERS',
  'GIT_CONFIG_GLOBAL', 'GIT_CONFIG_SYSTEM', 'GIT_CONFIG_NOSYSTEM', 'GIT_NAMESPACE', 'GIT_CONFIG']) {
  test(`STOP biến chuyển hướng ${name}, kể cả rỗng`, () => {
    for (const value of ['other', '']) {
      const s = snapshot()
      s.env[name] = value
      assert.equal(check(s).decision, 'stop')
    }
  })
}
test('chấp nhận injection Sites có count/key/value hợp lệ, không in giá trị', () => {
  const s = snapshot()
  s.env = { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'credential.https://chatgpt.com/backend-api/codex/sites/git/.helper', GIT_CONFIG_VALUE_0: 'SECRET_SENTINEL', GIT_PAGER: 'cat' }
  const result = check(s)
  assert.equal(result.decision, 'pass')
  assert.equal(JSON.stringify(result).includes('SECRET_SENTINEL'), false)
})
for (const env of [
  { GIT_CONFIG_COUNT: 'x' }, { GIT_CONFIG_COUNT: '-1' }, { GIT_CONFIG_COUNT: '999999' },
  { GIT_CONFIG_COUNT: '1' }, { GIT_CONFIG_KEY_0: 'core.bare', GIT_CONFIG_VALUE_0: 'true' },
  { GIT_CONFIG_COUNT: '0', GIT_CONFIG_KEY_0: 'core.bare' },
  { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'core.worktree', GIT_CONFIG_VALUE_0: 'elsewhere' },
  { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'alias.status', GIT_CONFIG_VALUE_0: '!danger' },
]) test(`STOP config injection mơ hồ ${JSON.stringify(Object.keys(env))}`, () => {
  const s = snapshot()
  s.env = env
  assert.equal(check(s).decision, 'stop')
})
for (const mutate of [
  s => { s.untracked += 'secret.txt\0' },
  s => { s.ignored = 'node_modules/\0' },
  s => { s.staged = '.agents/scripts/git-policy-check.mjs\0' },
  s => { s.unstaged = 'AGENTS.md\0' },
  s => { s.status += '? ../outside\0' },
  s => { s.status += '? .agents/scripts/../outside\0' },
  s => { s.status += '? .agents/scripts/git-policy-check.mjs' },
  s => { s.status += 'garbage\0' },
  s => { s.status = '# branch.head other\0' },
  s => { s.status = '' },
  s => { s.indexVersion = 99 },
  s => { s.indexSignature = 'XXXX' },
  s => { s.realpaths[0] = 'D:/Other' },
  s => { s.reparsePoints.push(gitdir) },
  s => { delete s.markers['index.lock'] },
  s => { s.markers['index.lock'] = 'false' },
  s => { delete s.env },
]) test(`STOP snapshot sai ${mutate.toString()}`, () => {
  const s = snapshot()
  mutate(s)
  assert.equal(check(s).decision, 'stop')
})
for (const data of [null, {}, [], { error: 'denied' }]) {
  test(`STOP khi thiếu dữ liệu ${JSON.stringify(data)}`, () => assert.equal(check(data).decision, 'stop'))
}

test('collector không gọi Git khi cwd sai', () => {
  let called = false
  const result = guard.auditWorkspace({ cwd: 'D:/Other', env: {}, runGit: () => { called = true; throw Error('Không được gọi') } })
  assert.equal(result.decision, 'stop')
  assert.equal(called, false)
})
test('collector không gọi Git khi environment chuyển hướng', () => {
  let called = false
  const result = guard.auditWorkspace({ cwd: root, env: { GIT_DIR: 'other' }, runGit: () => { called = true } })
  assert.equal(result.decision, 'stop')
  assert.equal(called, false)
})
for (const response of [{ status: 1, stdout: '', stderr: 'denied' }, { status: null, stdout: '' },
  { status: 0, stdout: '', stderr: '' }, { status: 0, stdout: `${root}\nextra\n`, stderr: '' },
  { status: 0, stdout: `${root}\n`, stderr: 'warning' }]) {
  test(`collector STOP read failure ${JSON.stringify(response)}`, () => {
    assert.equal(guard.auditWorkspace({ cwd: root, env: {}, runGit: () => response }).decision, 'stop')
  })
}

function collectorMock() {
  // Chỉ dùng cho lỗi I/O sớm; không giả lập bytes có thể khớp hash đã pin.
  const outputs = new Map([
    ['rev-parse --show-toplevel', root + '\n'], ['rev-parse --git-dir', gitdir + '\n'],
    ['rev-parse --git-common-dir', common + '\n'], ['rev-parse HEAD', head + '\n'],
    ['branch --show-current', branch + '\n'],
    ['show-ref --verify refs/heads/feat/r7b-touch-targets', '99148b427ec06ee54a7f2d8bf61d1f60674a0b88 refs/heads/feat/r7b-touch-targets\n'],
  ])
  return {
    cwd: root, env: {},
    runGit(args) { return { status: 0, stderr: '', stdout: outputs.get(args.join(' ')) ?? '' } },
    realpath: path => path,
    stat(path) {
      if (markers.some(name => path.endsWith('/' + name))) throw Object.assign(Error('absent'), { code: 'ENOENT' })
      return { isSymbolicLink: () => false }
    },
    read() { throw Error('Fixture chỉ hỗ trợ lỗi I/O sớm') },
  }
}
for (const step of ['git-query', 'stat', 'realpath', 'read']) {
  test(`collector STOP lỗi đọc ở ${step}, không mutation`, () => {
    const io = collectorMock()
    const before = structuredClone(io.env)
    const fail = () => { throw Object.assign(Error('denied'), { code: 'EACCES' }) }
    io[step === 'git-query' ? 'runGit' : step] = fail
    assert.equal(guard.auditWorkspace(io).decision, 'stop')
    assert.deepEqual(io.env, before)
  })
}
test('collector không coi EACCES ở index.lock là không tồn tại', () => {
  const denied = Object.assign(Error('denied'), { code: 'EACCES' })
  assert.throws(() => guard.markerPresent(`${gitdir}/index.lock`, () => { throw denied }),
    error => error === denied, 'EACCES phải được truyền lên collector, không được coi là vắng marker')
})

test('marker positive control: tồn tại và ENOENT được phân biệt', () => {
  const filename = `${gitdir}/index.lock`
  assert.equal(guard.markerPresent(filename, path => {
    assert.equal(path, filename, 'Phải đọc đúng marker')
    return {}
  }), true, 'Marker tồn tại phải được phát hiện')
  assert.equal(guard.markerPresent(filename, () => {
    throw Object.assign(Error('absent'), { code: 'ENOENT' })
  }), false, 'Chỉ ENOENT mới chứng minh marker không tồn tại')
})

test('Git runner luôn dùng no-optional-locks và no-lazy-fetch, không retry', () => {
  const calls = []
  const patched = mock.method(childProcess, 'spawnSync', (exe, argv) => {
    calls.push({ exe, argv })
    return { status: 1, stdout: '', stderr: 'read failed' }
  })
  syncBuiltinESMExports()
  try {
    assert.equal(guard.auditWorkspace({ cwd: root, env: {} }).decision, 'stop')
    assert.equal(calls.length, 1, 'Không fallback hoặc retry khi Git đọc lỗi')
    assert.equal(calls[0].exe, 'C:\\Program Files\\Git\\cmd\\git.exe')
    assert.deepEqual(calls[0].argv,
      ['--no-pager', '--no-optional-locks', '--no-lazy-fetch', 'rev-parse', '--show-toplevel'],
      'Mỗi invocation phải có đủ hai cờ bảo vệ')
  } finally {
    patched.mock.restore()
    syncBuiltinESMExports()
  }
})
