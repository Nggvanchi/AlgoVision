// Structured argv classifier only; no command execution and no implicit ALLOW.
// CLI: node .agents/scripts/git-policy-check.mjs '["git","status"]'
import { pathToFileURL } from 'node:url'

const forbidden = new Set(['push', 'merge', 'reset', 'clean', 'stash', 'restore'])
const prompted = new Set(['add', 'commit', 'fetch', 'pull', 'worktree', 'checkout', 'switch', 'rebase'])
const gitPaths = new Set([
  'c:/program files/git/cmd/git.exe',
  'c:/program files/windowsapps/openai.codexprimaryruntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies/native/git/cmd/git.exe',
])
const shellPaths = new Set([
  'c:/windows/system32/windowspowershell/v1.0/powershell.exe', 'c:/windows/system32/cmd.exe',
  'c:/program files/git/bin/bash.exe', 'c:/program files/git/usr/bin/bash.exe',
  '/bin/bash', '/usr/bin/bash', '/bin/sh', '/usr/bin/sh', '/bin/zsh', '/usr/bin/zsh',
  'c:/program files/windowsapps/openai.codexprimaryruntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies/native/powershell/pwsh.exe',
])
const shellNames = new Set(['pwsh', 'powershell', 'cmd', 'bash', 'zsh', 'sh', 'env'])
const flags = new Set(['--no-pager', '--paginate', '-P', '-p', '--no-optional-locks', '--no-lazy-fetch',
  '--no-replace-objects', '--no-advice', '--bare', '--literal-pathspecs', '--no-literal-pathspecs',
  '--glob-pathspecs', '--noglob-pathspecs', '--icase-pathspecs'])
const operands = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--config-env'])
const safeConfig = new Set(['core.bare', 'core.worktree', 'core.fsmonitor', 'core.untrackedcache',
  'core.splitindex', 'core.preloadindex', 'core.filemode', 'core.ignorecase', 'core.protectntfs',
  'core.safecrlf', 'extensions.worktreeconfig', 'safe.directory', 'index.version', 'index.skiphash',
  'status.showuntrackedfiles', 'status.aheadbehind'])

function stop(reason) { return { decision: 'stop', reason } }
function result(decision, argv) { return { decision, command: argv[1] } }
function validArgv(argv) {
  return Array.isArray(argv) && argv.length > 0 && argv.length <= 256
    && Array.from(argv).every(word => typeof word === 'string' && word.length > 0 && word.length <= 32768
      && !/[\x00-\x1f\x7f]/.test(word))
}
function programName(word) {
  const path = word.replaceAll('\\', '/').toLowerCase()
  const base = path.slice(path.lastIndexOf('/') + 1).replace(/\.exe$/, '')
  if (path === 'git' || path === 'git.exe' || gitPaths.has(path)) return 'git'
  if (shellNames.has(base) && (path === base || path === `${base}.exe` || shellPaths.has(path))) return base
  return null
}

// Small literal grammar: no expansions, pipelines, redirects, assignments or eval.
function literalWords(script, shell) {
  if (!script || /[\u2018-\u201f\u2013-\u2015]/.test(script) || script.length > 32768 || /[\x00-\x1f\x7f$`|;<>!*?{}\[\]~]/.test(script)) return null
  if (shell === 'cmd' && /[%^]/.test(script)) return null
  let source = script.trim()
  if ((shell === 'pwsh' || shell === 'powershell') && source.startsWith('& ')) source = source.slice(2).trimStart()
  if (source.includes('&')) return null
  const words = []
  let word = '', quote = null, started = false
  for (let i = 0; i < source.length; i++) {
    const ch = source[i]
    if (quote) {
      if (ch === quote) {
        if (i + 1 < source.length && !/\s/.test(source[i + 1])) return null
        quote = null
      }
      else {
        if (ch === '\\' && quote !== "'" && ['bash', 'zsh', 'sh'].includes(shell)) return null
        word += ch
      }
      continue
    }
    if (ch === '"' || ch === "'") {
      if (started || (shell === 'cmd' && ch === "'")) return null
      started = true
      quote = ch
    } else if (/\s/.test(ch)) {
      if (started) { words.push(word); word = ''; started = false }
    } else {
      if (ch === '#' || ch === '(' || ch === ')' || ch === '\\' && ['bash', 'zsh', 'sh'].includes(shell)) return null
      word += ch
      started = true
    }
  }
  if (quote) return null
  if (started) words.push(word)
  return validArgv(words) ? words : null
}
function unwrap(argv, name) {
  if (name === 'env') {
    const inner = argv.slice(argv[1] === '--' ? 2 : 1)
    return validArgv(inner) && !inner[0].startsWith('-') && !inner.some(w => /^[A-Za-z_][A-Za-z0-9_]*=/.test(w)) ? inner : null
  }
  if (['bash', 'zsh', 'sh'].includes(name)) {
    return argv.length === 3 && ['-c', '-lc'].includes(argv[1]) ? literalWords(argv[2], name) : null
  }
  let i = 1
  const commandFlags = name === 'cmd' ? ['/c'] : ['-command', '-c']
  const passiveFlags = name === 'cmd' ? ['/d', '/s'] : ['-nologo', '-noprofile', '-noninteractive']
  while (i < argv.length && passiveFlags.includes(argv[i].toLowerCase())) i++
  return i === argv.length - 2 && commandFlags.includes(argv[i]?.toLowerCase()) ? literalWords(argv[i + 1], name) : null
}
function configOperand(value, fromEnvironment) {
  const split = value.indexOf('=')
  if (split < 1 || !safeConfig.has(value.slice(0, split).toLowerCase())) return false
  return fromEnvironment ? /^[A-Za-z_][A-Za-z0-9_]*$/.test(value.slice(split + 1)) : true
}
function readCommand(argv) {
  const [exe, command, ...args] = argv
  if (command === 'branch') {
    if (args.includes('-D') || args.some(a => a.startsWith('-D') && a.length > 2)) return result('prompt', argv)
    return args.length === 0 || args.every(a => ['--show-current', '--list', '-l', '-a', '-r', '-v', '-vv', '--no-color'].includes(a))
      ? result('no-rule', argv) : stop('Branch operation is not an approved read form')
  }
  if (command === 'config') {
    return ['--get', '--get-all', '--get-regexp'].includes(args[0]) && args.length === 2 && !args[1].startsWith('-')
      ? result('no-rule', argv) : stop('Only explicit config queries are supported')
  }
  const readFlags = {
    status: new Set(['--short', '-s', '--branch', '-b', '--porcelain', '--porcelain=v1', '--porcelain=v2', '--untracked-files=all', '--untracked-files=no', '-z']),
    diff: new Set(['--stat', '--numstat', '--name-only', '--name-status', '--check', '--cached', '--staged', '--no-ext-diff', '--no-textconv', '--quiet', '--exit-code', '-z']),
    log: new Set(['--oneline', '--all', '--no-decorate', '--no-color']),
    show: new Set(['--stat', '--name-only', '--name-status', '--no-ext-diff', '--no-textconv', '--no-color']),
    'rev-parse': new Set(['--show-toplevel', '--git-dir', '--git-common-dir', '--is-inside-work-tree', '--is-bare-repository', '--verify', '--quiet', '--git-path']),
    'ls-files': new Set(['--others', '--exclude-standard', '--ignored', '--directory', '--stage', '--cached', '--modified', '--deleted', '--eol', '-z']),
  }
  if (!Object.hasOwn(readFlags, command)) return stop('Unknown command or alias')
  if (command === 'rev-parse' && args.includes('--verify')
    && (args.includes('--git-path') || args.filter(arg => !arg.startsWith('-')).length !== 1)) {
    return stop('Missing or ambiguous revision for --verify')
  }
  let paths = false
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (!paths && command === 'rev-parse' && arg === '--git-path') {
      const operand = args[++i]
      if (!operand || operand.startsWith('-')) return stop('Missing or ambiguous path for --git-path')
      continue
    }
    if (paths) continue
    if (arg === '--') { paths = true; continue }
    if (arg.startsWith('-') && !readFlags[command].has(arg) && !(command === 'log' && /^-[1-9][0-9]*$/.test(arg))) return stop('Unsupported read-command option')
    if (command === 'status' && !arg.startsWith('-')) return stop('Ambiguous status operand')
  }
  return result('no-rule', [exe, command, ...args])
}

export function classifyGitCommand(input) {
  if (!validArgv(input)) return stop('Malformed argv')
  let argv = [...input]
  for (let depth = 0; depth <= 8; depth++) {
    const name = programName(argv[0])
    if (!name) return stop('Unrecognized executable')
    if (name === 'git') break
    if (depth === 8) return stop('Wrapper nesting limit')
    argv = unwrap(argv, name)
    if (!argv) return stop('Wrapper is not a supported literal command')
  }
  let i = 1
  while (i < argv.length && argv[i].startsWith('-')) {
    const option = argv[i++]
    if (flags.has(option)) continue
    // git.c v2.54.0: bare --exec-path prints a path and exits; no separate operand.
    if (option === '--exec-path') return result('no-rule', [argv[0], '--exec-path'])
    if (['--version', '-v', '--help', '-h', '--html-path', '--man-path', '--info-path'].includes(option)) {
      return i === argv.length ? result('no-rule', [argv[0], option]) : stop('Ambiguous query suffix')
    }
    let key = option, value
    const equals = option.indexOf('=')
    if (equals > 0) { key = option.slice(0, equals); value = option.slice(equals + 1) }
    if (key === '--exec-path' && equals > 0 && value) continue
    if (!operands.has(key) || equals > 0 && ['-C', '-c'].includes(key)) return stop('Unknown global option')
    if (value === undefined) value = argv[i++]
    if (typeof value !== 'string' || !value || value.startsWith('-')) return stop('Missing or ambiguous global operand')
    if ((key === '-c' || key === '--config-env') && !configOperand(value, key === '--config-env')) return stop('Unsupported config override')
  }
  const command = argv[i]
  if (!command) return stop('Missing Git subcommand')
  const normalized = [argv[0], ...argv.slice(i)]
  if (forbidden.has(command)) return result('forbidden', normalized)
  if (prompted.has(command)) return result('prompt', normalized)
  return readCommand(normalized)
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  let evaluation
  try { evaluation = process.argv.length === 3 ? classifyGitCommand(JSON.parse(process.argv[2])) : stop('Expected one JSON argv array') }
  catch { evaluation = stop('Invalid JSON argv') }
  console.log(JSON.stringify(evaluation))
  process.exitCode = evaluation.decision === 'stop' ? 1 : 0
}
