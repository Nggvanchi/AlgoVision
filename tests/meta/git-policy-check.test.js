import test from 'node:test'
import assert from 'node:assert/strict'
import * as policy from '../../.agents/scripts/git-policy-check.mjs'

const root = 'D:\\Code\\Projects\\algovision-m0'
const gitdir = 'D:\\Code\\Projects\\algovision\\.git\\worktrees\\algovision-m0'
const absoluteGit = 'C:\\Program Files\\Git\\cmd\\git.exe'
const executables = ['git', 'git.exe', absoluteGit]
const forbidden = ['push', 'merge', 'reset', 'clean', 'stash', 'restore']
const prompted = ['add', 'commit', 'fetch', 'pull', 'worktree', 'checkout', 'switch', 'rebase']
const reads = [['status'], ['diff'], ['log'], ['show'], ['rev-parse', 'HEAD'], ['ls-files'],
  ['branch', '--show-current'], ['branch', '--list'], ['config', '--get', 'core.bare']]
const check = (argv, expected) => assert.equal(policy.classifyGitCommand(argv).decision, expected,
  `Phải phân loại đúng argv ${JSON.stringify(argv)}`)

// Đúng 98 input của C2 cũ; kỳ vọng mới tách STOP khỏi NO-RULE.
const oldCases = []
for (const exe of executables) {
  for (const command of forbidden) oldCases.push([[exe, command], 'forbidden'])
  for (const command of prompted) oldCases.push([[exe, command], 'prompt'])
  oldCases.push([[exe, 'branch', '-D', 'example'], 'prompt'])
  for (const args of reads) oldCases.push([[exe, ...args], 'no-rule'])
}
const oldOptions = [['--no-pager'], ['--no-optional-locks'], ['-c', 'core.bare=false'],
  ['-C', root], ['--git-dir', gitdir], ['--work-tree', root]]
for (const options of oldOptions) {
  for (const [command, expected] of [['push', 'forbidden'], ['commit', 'prompt'], ['status', 'no-rule']]) {
    oldCases.push([['git', ...options, command], expected])
  }
}
oldCases.push([['git', '--no-pager', '-c', 'core.bare=false', 'push'], 'forbidden'])
oldCases.push([['pwsh', '-NoProfile', '-Command', 'git push'], 'forbidden'])
oldCases.push([['powershell.exe', '-NoProfile', '-Command', `& "${absoluteGit}" push`], 'forbidden'])
oldCases.push([['cmd.exe', '/c', 'git push'], 'forbidden'])
oldCases.push([['bash', '-lc', 'git push'], 'forbidden'])
oldCases.push([['env', `GIT_DIR=${gitdir}`, 'git', 'push'], 'stop'])
oldCases.push([['pwsh', '-Command', `$env:GIT_DIR='${gitdir}'; git push`], 'stop'])
oldCases.push([['git', 'worktree', 'list'], 'prompt'])
test('C2 cũ có đúng 98 input độc lập với implementation', () => assert.equal(oldCases.length, 98))
for (const [index, [argv, expected]] of oldCases.entries()) {
  test(`C2 cũ ${index + 1}: ${JSON.stringify(argv)}`, () => check(argv, expected))
}

const options = [
  ['--no-pager'], ['--paginate'], ['--no-optional-locks'], ['-C', root], ['-c', 'core.bare=false'],
  ['--git-dir', gitdir], [`--git-dir=${gitdir}`], ['--work-tree', root], [`--work-tree=${root}`],
  ['--namespace', 'audit'], ['--namespace=audit'],
  ['--config-env', 'core.bare=ALGO_AUDIT_UNUSED'], ['--config-env=core.bare=ALGO_AUDIT_UNUSED'],
  ['--no-lazy-fetch'], ['--no-replace-objects'], ['--no-advice'], ['--bare'],
  ['--exec-path', 'C:\\Program Files\\Git\\libexec\\git-core'],
  ['--exec-path=C:\\Program Files\\Git\\libexec\\git-core'],
  ['--no-pager', '-C', root, '-c', 'core.bare=false'],
  ['-c', 'core.bare=false', '-C', root, '--no-pager'],
  [`--git-dir=${gitdir}`, '--work-tree', root, '--no-optional-locks'],
  ['--no-optional-locks', `--work-tree=${root}`, '--git-dir', gitdir],
]
let globalCases = 0
for (const [optionIndex, prefix] of options.entries()) {
  for (const exe of executables) {
    // Hai lượt là hai mode resolution của audit cũ. Helper nhận diện executable
    // độc lập với mode của Codex; giữ đủ 276 tuple đã audit.
    for (const resolution of [false, true]) {
      for (const [command, decision] of [['push', 'forbidden'], ['commit', 'prompt']]) {
        globalCases++
        const expected = prefix[0] === '--exec-path' ? 'no-rule' : decision
        test(`Global ${optionIndex}/${exe}/${resolution}/${command}`, () => check([exe, ...prefix, command], expected))
      }
    }
    test(`Global đọc ${optionIndex}/${exe}`, () => check([exe, ...prefix, 'status'], 'no-rule'))
  }
}
test('đủ 276 tuple global-options, không đổi danh sách để làm xanh', () => assert.equal(globalCases, 276))

for (const shell of ['pwsh', 'powershell.exe', 'bash', 'zsh', 'sh']) {
  const flag = shell === 'pwsh' || shell === 'powershell.exe' ? '-Command' : '-c'
  for (const [command, decision] of [['push', 'forbidden'], ['commit', 'prompt'], ['status', 'no-rule']]) {
    test(`Wrapper literal ${shell}/${command}`, () => check([shell, flag, `git ${command}`], decision))
  }
}
for (const [argv, expected] of [
  [['pwsh', '-c', 'git status'], 'no-rule'],
  [['pwsh', '-NoLogo', '-NoProfile', '-NonInteractive', '-Command', 'git commit'], 'prompt'],
  [['cmd.exe', '/d', '/s', '/c', 'git add AGENTS.md'], 'prompt'],
  [['env', '--', 'git', 'diff'], 'no-rule'],
  [['env', 'git', 'push'], 'forbidden'],
  [['pwsh', '-Command', `& '${absoluteGit}' status`], 'no-rule'],
  [['cmd.exe', '/c', `"${absoluteGit}" push`], 'forbidden'],
  [['bash', '-c', `'${absoluteGit}' push`], 'forbidden'],
  [['git', '--exec-path'], 'no-rule'],
  [['git', '--version'], 'no-rule'],
  [['git', '-h'], 'no-rule'],
]) test(`Literal bổ sung ${JSON.stringify(argv)}`, () => check(argv, expected))

const stopped = [null, [], 'git status', ['git', 3], ['git', ''], ['git', 'status\0'],
  ['git', '--bogus', 'push'], ['git', '-C'], ['git', '-c'], ['git', '--git-dir'],
  ['git', '--git-dir='], ['git', '--work-tree', '-x'], ['git', '--namespace'],
  ['git', '--config-env', 'core.bare='], ['git', '-c', 'core.bare'],
  ['git', '-c', 'alias.x=!danger', 'status'], ['git', '-c', 'core.pager=anything', 'log'],
  ['git', '--help', 'push'], ['git', 'unknown-alias'], ['git', 'config', 'core.bare', 'true'],
  ['git', 'config', '--unset', 'core.bare'], ['git', 'branch', '-d', 'example'],
  ['git', 'diff', '--output=out'], ['git', 'log', '--output', 'out'],
  ['git', 'status', '--unknown'], ['git', 'show', '--ext-diff'],
  ['C:\\Other\\git.exe', 'status'], [`"${absoluteGit}"`, 'push'],
  ['pwsh', '-File', 'anything.ps1'], ['pwsh', '-Command', 'git status', 'extra'],
  ['pwsh', '-Command', '$g="git"; & $g push'], ['pwsh', '-Command', 'git $operation'],
  ['pwsh', '-Command', 'Set-Alias g git; g push'], ['pwsh', '-Command', 'git status | Out-Null'],
  ['pwsh', '-Command', 'git status > out'], ['pwsh', '-Command', 'git $(echo push)'],
  ['pwsh', '-Command', 'git `push'], ['pwsh', '-Command', 'git status; git push'],
  ['cmd', '/c', 'git %OP%'], ['cmd', '/c', 'git !OP!'], ['cmd', '/c', 'git pu^sh'],
  ['cmd', '/c', 'git status & git push'], ['bash', '-c', 'git $OP'],
  ['bash', '-c', 'git $(echo push)'], ['bash', '-c', 'git status && git push'],
  ['bash', '-c', 'git status > out'], ['bash', '-c', 'GIT_DIR=other git status'],
  ['bash', '-c', 'git status *'], ['env', 'GIT_DIR=other', 'git', 'status'],
  ['env', '-i', 'git', 'status'], ['fish', '-c', 'git status'],
]
for (const [index, argv] of stopped.entries()) test(`STOP an toàn ${index}`, () => check(argv, 'stop'))

for (const argv of [Array(2), ['git', , 'push'], ['pwsh', '-Command', '"gi"t status'],
  ['pwsh', '-Command', 'git diff “argument”']]) {
  test(`STOP argv/quoting mơ hồ ${JSON.stringify(argv)}`, () => check(argv, 'stop'))
}
for (const shell of ['pwsh', 'bash', 'cmd']) {
  test(`literal global options và dấu bằng trong ${shell}`, () => {
    check([shell, shell === 'cmd' ? '/c' : '-c', 'git -c core.bare=false status --porcelain=v2'], 'no-rule')
  })
}

test('không làm thay đổi structured argv hoặc environment của caller', () => {
  const argv = Object.freeze(['git', '-C', root, '-c', 'core.bare=false', 'status'])
  const before = { ...process.env }
  check(argv, 'no-rule')
  assert.ok(JSON.stringify({ ...process.env }) === JSON.stringify(before), 'Parser không được đổi environment')
  assert.deepEqual(argv, ['git', '-C', root, '-c', 'core.bare=false', 'status'])
})

for (const [args, expected] of [
  [['--git-path'], 'stop'],
  [['--git-path', '--git-dir'], 'stop'],
  [['--git-path', '--'], 'stop'],
  [['--git-path', 'HEAD'], 'no-rule'],
  [['--git-path', 'HEAD', '--git-dir'], 'no-rule'],
  [['--verify'], 'stop'],
  [['--verify', '--quiet'], 'stop'],
  [['--verify', '--quiet', 'HEAD'], 'no-rule'],
  [['--quiet', '--verify', 'HEAD'], 'no-rule'],
]) test(`Arity rev-parse ${JSON.stringify(args)}`, () => check(['git', 'rev-parse', ...args], expected))
