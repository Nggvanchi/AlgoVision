$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$root = Join-Path $env:RUNNER_TEMP ("c4-browser-" + [guid]::NewGuid().ToString('N'))
$browser = Join-Path $root 'browser'
$staging = Join-Path $browser 'chrome-win64'
$env:C4_BROWSER_EXE = Join-Path $staging 'chrome.exe'
$env:C4_ROOT = $root
$evidence = $env:C4_EVIDENCE
$helper = Join-Path $PSScriptRoot 'Test-RendererToken.ps1'
$mode = $env:C4_MODE
$pinText = $env:C4_APPROVED_CHROME_PIN
$chromePaths = @('C:\Program Files\Google\Chrome\Application\chrome.exe',
  'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe')
$pinFields = @('imageOS','imageVersion','sourcePath','version','thumbprint','subject','exeSha256','dllSha256','treeSha256')
$runner = @{
  status = 'FAIL'; stage = 'runner'; os = [Environment]::OSVersion.VersionString
  mode = $mode; runId = $env:GITHUB_RUN_ID; workflow = $env:WORKFLOW_SHA
}
$cleanup = @{ pf = 'PF-08'; status = 'NOT VERIFIED'; rootRemoved = $false }
$before = @()
$exitCode = 1

function Read-Inventory {
  $json = & $helper
  return @(ConvertFrom-Json -InputObject $json)
}
function Get-Key($item) { return "$($item.pid)|$($item.created)|$($item.executable)" }
function Test-Cleanup([object[]]$remaining, [bool]$removed, [bool]$closed, [bool]$priorFailure) {
  return $remaining.Count -eq 0 -and $removed -and $closed -and -not $priorFailure
}
function Get-PublisherPredicates($status, $subject, $productVersion, [string]$expectedVersion) {
  return @{
    signatureStatus = $null -ne $status -and $status -eq 'Valid'
    signerSubject = $null -ne $subject -and $subject -match '(?:^|,\s*)O=Google LLC(?:,|$)'
    productVersion = $null -ne $productVersion -and $productVersion -ceq $expectedVersion
  }
}
function Test-PublisherRejected($result, [string]$failedPredicate) {
  $failed = @($result.Keys | Where-Object { -not $result[$_] })
  return $failed.Count -eq 1 -and $failed[0] -ceq $failedPredicate
}
function Test-Mode([string]$mode, [bool]$hasPin) {
  return ($mode -ceq 'pin-only' -and -not $hasPin) -or ($mode -ceq 'preflight' -and $hasPin)
}
function Read-Pin([string]$text) {
  if ($text.Length -gt 4096) { throw 'Chrome pin exceeds size limit' }
  $doc = [System.Text.Json.JsonDocument]::Parse($text, [System.Text.Json.JsonDocumentOptions]::new())
  try {
    $pin = [System.Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
    foreach ($field in $doc.RootElement.EnumerateObject()) {
      if ($field.Name -cnotin $pinFields -or $field.Value.ValueKind -ne 'String' -or
          -not $pin.TryAdd($field.Name, $field.Value.GetString())) {
        throw 'Chrome pin has an unexpected, duplicate or non-string field'
      }
    }
    if ($pin.Count -ne $pinFields.Count -or
        $pin['imageOS'] -cnotmatch '^[A-Za-z0-9][A-Za-z0-9-]{0,63}$' -or
        $pin['imageVersion'] -cnotmatch '^\d{8}\.\d+\.\d+$' -or
        $pin['version'] -cnotmatch '^\d+\.\d+\.\d+\.\d+$' -or
        $pin['thumbprint'] -cnotmatch '^[a-f0-9]{40}$') { throw 'Chrome pin format rejected' }
    foreach ($name in 'exeSha256','dllSha256','treeSha256') {
      if ($pin[$name] -cnotmatch '^[a-f0-9]{64}$') { throw 'Chrome hash pin format rejected' }
    }
    if ($pin['sourcePath'] -cnotin $chromePaths -or
        $pin['subject'] -notmatch '(?:^|,\s*)O=Google LLC(?:,|$)') {
      throw 'Chrome path or signer pin rejected'
    }
    return ,$pin
  } finally { $doc.Dispose() }
}
function Test-PinMatch($expected, $observed, [string[]]$fields) {
  $result = @{}
  foreach ($name in $fields) { $result[$name] = $expected[$name] -ceq $observed[$name] }
  return $result
}
function Test-All($verdicts) {
  return $verdicts.Count -gt 0 -and $verdicts.Values -notcontains $false
}
function Assert-PlainPath([string]$filePath) {
  $depth = 0
  $reason = 'lookup'
  try {
    $entry = Get-Item -LiteralPath $filePath -Force -ErrorAction Stop
    while ($true) {
      $reason = 'unexpected-type'
      if ($entry -isnot [IO.DirectoryInfo] -and $entry -isnot [IO.FileInfo]) {
        throw 'Chrome path entry has an unexpected type'
      }
      $reason = 'inspect'
      $entry.Refresh()
      if (-not $entry.Exists) {
        $reason = 'missing-or-inaccessible'
        throw 'Chrome path entry is missing or inaccessible'
      }
      if ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) {
        $reason = 'reparse-point'
        throw 'Chrome path contains a reparse point'
      }
      $reason = 'parent'
      if ($entry -is [IO.DirectoryInfo]) {
        $parent = $entry.Parent
        if ($null -eq $parent -and $entry.FullName -ieq $entry.Root.FullName) { return }
      } else {
        $parent = $entry.Directory
      }
      if ($null -eq $parent) { throw 'Chrome path ancestor is unavailable' }
      $entry = $parent
      $depth++
    }
  } catch {
    $runner.pathFailure = @{
      reason = $reason; depth = $depth
      errorType = $_.Exception.GetType().Name
      category = [string]$_.CategoryInfo.Category
    }
    throw
  }
}
function Get-ApplicationTree([string]$application) {
  Assert-PlainPath $application
  if (-not [IO.Directory]::Exists($application)) { throw 'Chrome application root missing' }
  $records = [System.Collections.Generic.SortedDictionary[string,string]]::new([StringComparer]::Ordinal)
  $folders = [System.Collections.Generic.Stack[string]]::new()
  $folders.Push($application)
  [long]$bytes = 0
  while ($folders.Count) {
    foreach ($item in (Get-ChildItem -LiteralPath ($folders.Pop()) -Force)) {
      if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Chrome tree contains a reparse point' }
      $relative = [IO.Path]::GetRelativePath($application, $item.FullName).Replace('\','/')
      if ($relative -match '[\x00-\x1f\x7f]' -or $records.Count -ge 10000) { throw 'Chrome tree path or count rejected' }
      if ($item.PSIsContainer) {
        $records.Add($relative, 'D')
        $folders.Push($item.FullName)
      } else {
        $bytes += $item.Length
        if ($bytes -gt 2GB) { throw 'Chrome tree size limit exceeded' }
        $records.Add($relative, (Get-FileHash -LiteralPath $item.FullName).Hash.ToLowerInvariant())
      }
    }
  }
  $text = [Text.StringBuilder]::new("C4-CHROME-TREE-v1`n")
  foreach ($record in $records.GetEnumerator()) {
    $tag = if ($record.Value -ceq 'D') { 'D' } else { "F`t$($record.Value)" }
    [void]$text.Append("$tag`t$($record.Key)`n")
  }
  $canonical = [Text.UTF8Encoding]::new($false, $true).GetBytes($text.ToString())
  $digest = [Convert]::ToHexString(
    [Security.Cryptography.SHA256]::HashData($canonical)
  ).ToLowerInvariant()
  return @{
    records = $records; digest = $digest
    entryCount = $records.Count; bytes = $bytes
    canonical = $canonical
  }
}
function Write-TreeManifest($tree, [string]$name) {
  if ($name -cnotin @(
      'chrome-tree-source-1.tsv',
      'chrome-tree-source-2.tsv'
  )) {
    throw 'Chrome manifest name rejected'
  }
  if ($tree.canonical.Length -gt 1MB) {
    throw 'Chrome manifest size limit exceeded'
  }
  Assert-PlainPath $evidence
  $path = Join-Path $evidence $name
  if (Test-Path -LiteralPath $path) {
    throw 'Chrome manifest destination already exists'
  }
  $stream = [IO.File]::Open(
    $path, [IO.FileMode]::CreateNew,
    [IO.FileAccess]::Write, [IO.FileShare]::None
  )
  try {
    $stream.Write($tree.canonical, 0, $tree.canonical.Length)
  } finally {
    $stream.Dispose()
  }
  Assert-PlainPath $path
  $actual = (Get-FileHash -LiteralPath $path).Hash.ToLowerInvariant()
  if ($actual -cne $tree.digest) {
    throw 'Chrome manifest readback mismatch'
  }
}

function Assert-TreeStability($source) {
  $first = $source.tree
  $runner.treeStability = @{
    status = 'FAIL'
    first = @{
      digest = $first.digest
      entryCount = $first.entryCount
      bytes = $first.bytes
    }
  }
  Write-TreeManifest $first 'chrome-tree-source-1.tsv'
  $second = Get-ApplicationTree $source.application
  $runner.treeStability.second = @{
    digest = $second.digest
    entryCount = $second.entryCount
    bytes = $second.bytes
  }
  Write-TreeManifest $second 'chrome-tree-source-2.tsv'
  if ($first.digest -cne $second.digest -or
      $first.entryCount -ne $second.entryCount -or
      $first.bytes -ne $second.bytes) {
    throw 'Chrome source inventory is unstable'
  }
  $runner.treeStability.status = 'PASS'
}

function Read-Chrome([string]$executable, [string]$sourcePath) {
  Assert-PlainPath $executable
  $facts = @{
    imageOS = $env:ImageOS; imageVersion = $env:ImageVersion; sourcePath = $sourcePath; actualPath = $executable
    version = (Get-Item -LiteralPath $executable).VersionInfo.ProductVersion
    exeSha256 = (Get-FileHash -LiteralPath $executable).Hash.ToLowerInvariant()
    dllSha256 = $null; treeSha256 = $null; status = $null; statusMessage = $null
    subject = $null; issuer = $null; thumbprint = $null
  }
  $signature = Get-AuthenticodeSignature -LiteralPath $executable
  if ($null -ne $signature) {
    $facts.status = [string]$signature.Status
    $facts.statusMessage = $signature.StatusMessage
    if ($null -ne $signature.SignerCertificate) {
      $facts.subject = $signature.SignerCertificate.Subject
      $facts.issuer = $signature.SignerCertificate.Issuer
      $thumbprint = $signature.SignerCertificate.Thumbprint
      if ($thumbprint) { $facts.thumbprint = $thumbprint.ToLowerInvariant() }
    }
  }
  $application = Split-Path -LiteralPath $executable
  $tree = Get-ApplicationTree $application
  $facts.treeSha256 = $tree.digest
  $facts.entryCount = $tree.entryCount
  $facts.bytes = $tree.bytes
  if ($facts.version -cmatch '^\d+\.\d+\.\d+\.\d+$') {
    $dll = "$($facts.version)/chrome.dll"
    if ($tree.records.ContainsKey($dll) -and $tree.records[$dll] -cne 'D') {
      $facts.dllSha256 = $tree.records[$dll]
    }
  }
  if (-not $tree.records.ContainsKey('chrome.exe') -or $tree.records['chrome.exe'] -cne $facts.exeSha256) {
    throw 'Chrome executable changed during inventory'
  }
  return @{ facts = $facts; tree = $tree; application = $application }
}
function Get-ChromeSource {
  if ($env:RUNNER_OS -cne 'Windows' -or $env:RUNNER_ENVIRONMENT -cne 'github-hosted' -or
      $env:ImageOS -cnotmatch '^[A-Za-z0-9][A-Za-z0-9-]{0,63}$' -or
      $env:ImageVersion -cnotmatch '^\d{8}\.\d+\.\d+$') { throw 'Windows hosted image rejected' }
  $candidates = @($chromePaths | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf })
  if ($candidates.Count -ne 1) { throw 'Chrome Stable path missing or ambiguous' }
  return $candidates[0]
}
function Copy-Chrome($source, [string]$destination) {
  if (Test-Path -LiteralPath $destination) { throw 'Chrome staging destination already exists' }
  New-Item -ItemType Directory -Path $destination | Out-Null
  foreach ($record in $source.tree.records.GetEnumerator()) {
    $from = Join-Path $source.application $record.Key
    $to = Join-Path $destination $record.Key
    Assert-PlainPath $from
    if ($record.Value -ceq 'D') {
      New-Item -ItemType Directory -Path $to | Out-Null
    } else {
      [IO.File]::Copy($from, $to, $false)
    }
  }
}

function Assert-Mode {
  $runner.negativeModes = @{
    missingPin = -not (Test-Mode 'preflight' $false)
    pinInPinOnly = -not (Test-Mode 'pin-only' $true)
    unknownMode = -not (Test-Mode 'other' $true)
  }
  if (-not (Test-All $runner.negativeModes) -or
      -not (Test-Mode $mode (-not [string]::IsNullOrWhiteSpace($pinText)))) { throw 'Mode or pin presence rejected' }
}
function Assert-Publisher($facts, [string]$version) {
  $facts.predicates = Get-PublisherPredicates $facts.status $facts.subject $facts.version $version
  $controlSubject = 'CN=Synthetic Control, O=Google LLC, C=US'
  $facts.negativeControls = @{
    invalidSignature = Test-PublisherRejected (Get-PublisherPredicates 'HashMismatch' $controlSubject $version $version) 'signatureStatus'
    wrongSigner = Test-PublisherRejected (Get-PublisherPredicates 'Valid' 'CN=Synthetic Control, O=Other Publisher' $version $version) 'signerSubject'
    wrongVersion = Test-PublisherRejected (Get-PublisherPredicates 'Valid' $controlSubject 'not-a-version' $version) 'productVersion'
    missingCertificate = Test-PublisherRejected (Get-PublisherPredicates 'Valid' $null $version $version) 'signerSubject'
  }
  if (-not (Test-All $facts.negativeControls) -or -not (Test-All $facts.predicates) -or
      $facts.version -cnotmatch '^\d+\.\d+\.\d+\.\d+$' -or
      $facts.thumbprint -cnotmatch '^[a-f0-9]{40}$' -or
      $facts.dllSha256 -cnotmatch '^[a-f0-9]{64}$') { throw 'Chrome publisher or versioned DLL rejected' }
}
function Test-ComparisonControls {
  $a = @{ imageVersion = '20260101.1.1'; version = '1.2.3.4'; exeSha256 = ('a' * 64)
    dllSha256 = ('b' * 64); treeSha256 = ('c' * 64); subject = 'O=Google LLC' }
  $fields = @('imageVersion','version','exeSha256','dllSha256','treeSha256','subject')
  if (-not (Test-All (Test-PinMatch $a $a $fields))) { throw 'Chrome comparison baseline rejected' }
  $results = @{}
  foreach ($field in $fields) {
    $different = $a.Clone()
    $different[$field] = 'wrong'
    $results[$field] = Test-PublisherRejected (Test-PinMatch $a $different $fields) $field
  }
  $copy = $a.Clone()
  $copy.treeSha256 = 'd' * 64
  $results.sourceCopyMismatch = Test-PublisherRejected (Test-PinMatch $a $copy $fields) 'treeSha256'
  try { $null = Read-Pin ''; $results.missingPinDocument = $false }
  catch { $results.missingPinDocument = $true }
  return $results
}

if ($mode -ceq 'pin-only') {
  try {
    Assert-Mode
    $runner.stage = 'pin-only-inventory'
    $install = Get-ChromeSource
    $source = Read-Chrome $install $install
    $runner.source = $source.facts
    Assert-Publisher $source.facts $source.facts.version
    Assert-TreeStability $source
    $candidate = [ordered]@{}
    foreach ($field in $pinFields) { $candidate[$field] = $source.facts[$field] }
    $runner.pinCandidate = $candidate
    $runner.status = 'PASS'
  } catch {
    $runner.errorType = $_.Exception.GetType().Name
    $runner.line = $_.InvocationInfo.ScriptLineNumber
  } finally {
    $runner | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $evidence 'runner.json') -Encoding utf8
  }
  if ($runner.status -cne 'PASS') { exit 1 }
  return
}

try {
  Assert-Mode
  $runner.stage = 'approved-pin'
  $pin = Read-Pin $pinText
  $runner.negativeComparisons = Test-ComparisonControls
  if (-not (Test-All $runner.negativeComparisons)) { throw 'Chrome comparison negative control failed' }
  $runner.stage = 'chrome-source'
  $install = Get-ChromeSource
  $source = Read-Chrome $install $install
  $runner.source = $source.facts
  $runner.sourcePinMatch = Test-PinMatch $pin $source.facts $pinFields
  Assert-Publisher $source.facts $pin['version']
  Assert-TreeStability $source
  if (-not (Test-All $runner.sourcePinMatch)) { throw 'Installed Chrome does not match approved pin' }
  $runner.node = & node --version
  if ($runner.node -cne 'v24.22.3') { throw 'Node pin rejected' }
  $before = @(Read-Inventory)
  $runner.before = $before
  $runner.stage = 'chrome-staging'
  New-Item -ItemType Directory -Path $root | Out-Null
  New-Item -ItemType Directory -Path $browser | Out-Null
  Copy-Chrome $source $staging
  $copy = Read-Chrome $env:C4_BROWSER_EXE $install
  $runner.copy = $copy.facts
  $runner.copyPinMatch = Test-PinMatch $pin $copy.facts $pinFields
  $runner.sourceCopyMatch = Test-PinMatch $source.facts $copy.facts $pinFields
  Assert-Publisher $copy.facts $pin['version']
  if (-not (Test-All $runner.copyPinMatch) -or -not (Test-All $runner.sourceCopyMatch) -or
      (Get-ApplicationTree $source.application).digest -cne $pin['treeSha256']) {
    throw 'Chrome source/copy integrity mismatch'
  }
  $env:C4_BROWSER_VERSION = $pin['version']
  $runner.browserExeSha256 = $copy.facts.exeSha256
  $runner.signerThumbprint = $copy.facts.thumbprint
  $runner.stage = 'npm-integrity'
  foreach ($name in 'package.json','package-lock.json','preflight.mjs','Test-RendererToken.ps1') {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination $root
  }
  Push-Location $root
  try {
    $lock = Get-Content -Raw package-lock.json | ConvertFrom-Json -AsHashtable
    $packagePin = $lock.packages['node_modules/playwright-core']
    $registry = Invoke-RestMethod -Uri 'https://registry.npmjs.org/playwright-core/1.65.1' -MaximumRedirection 0 -TimeoutSec 20
    if ($packagePin.version -cne '1.65.1' -or $registry.version -cne $packagePin.version -or
        $registry.dist.integrity -cne $packagePin.integrity -or $registry.dist.tarball -cne $packagePin.resolved) {
      throw 'npm registry and lock integrity mismatch'
    }
    & npm ci --ignore-scripts --no-audit --no-fund --registry=https://registry.npmjs.org --cache (Join-Path $root 'npm-cache')
    if ($LASTEXITCODE -ne 0) { throw 'npm ci integrity/install failed' }
    $runner.npmIntegrity = $packagePin.integrity
    $runner.browser = @{ source = 'installed-chrome-stable'; version = $pin['version']; playwright = '1.65.1' }
    $runner.stage = 'browser-harness'
    $runner.status = 'PASS'
    & node ./preflight.mjs
    $exitCode = $LASTEXITCODE
  } finally { Pop-Location }
} catch {
  $runner.status = 'FAIL'
  $runner.errorType = $_.Exception.GetType().Name
  $runner.line = $_.InvocationInfo.ScriptLineNumber
} finally {
  try {
    $cleanup.negativeCleanup = -not (Test-Cleanup @(@{ pid = -1 }) $true $true $false)
    $cleanup.negativePriorFailure = -not (Test-Cleanup @() $true $true $true)
    $reportPath = Join-Path $evidence 'browser.json'
    $report = if (Test-Path -LiteralPath $reportPath) {
      Get-Content -Raw -LiteralPath $reportPath | ConvertFrom-Json -AsHashtable
    }
    $during = @()
    $priorFailure = $false
    if ($report) {
      $priorFailure = $report.pf['PF-08'] -ceq 'FAIL' -or $report.close -ceq 'FAIL' -or
        @($report.closeFailures).Count -gt 0
      $cleanup.closeFailures = $report.closeFailures
      foreach ($snapshot in @($report.sandbox.before, $report.isolation.secondary, $report.sandbox.after)) {
        if ($snapshot) {
          $during += @($snapshot.inventory | Where-Object {
            $_.executable -and $_.executable.StartsWith("$browser\", [StringComparison]::OrdinalIgnoreCase)
          })
          $during += @($snapshot.broker) + @($snapshot.renderers | ForEach-Object { @($_) + @($_.ancestry) })
        }
      }
    }
    $duringKeys = @($during | ForEach-Object { Get-Key $_ } | Sort-Object -Unique)
    $cleanup.duringKeys = $duringKeys
    $cleanup.priorFailure = $priorFailure
    $beforeKeys = @($before | ForEach-Object { Get-Key $_ })
    $cleanup.overlapBefore = @($duringKeys | Where-Object { $_ -cin $beforeKeys })
    $after = @(Read-Inventory)
    for ($i = 0; $i -lt 5; $i++) {
      $remaining = @($after | Where-Object {
        ((Get-Key $_) -cin $duringKeys) -or
        ($_.executable -and $_.executable.StartsWith("$browser\", [StringComparison]::OrdinalIgnoreCase)) -or
        (-not $_.executable -and (Get-Key $_) -cnotin $beforeKeys)
      })
      if ($remaining.Count -eq 0 -or $i -eq 4) { break }
      Start-Sleep -Milliseconds 500
      $after = @(Read-Inventory)
    }
    $cleanup.after = $after
    $cleanup.remaining = $remaining
    if ($remaining.Count -eq 0 -and (Test-Path -LiteralPath $root)) {
      Remove-Item -LiteralPath $root -Recurse -Force
    }
    $cleanup.rootRemoved = -not (Test-Path -LiteralPath $root)
    if ($report) {
      $closed = $report.close -ceq 'PASS' -and $duringKeys.Count -gt 0
      if ($cleanup.negativeCleanup -and $cleanup.negativePriorFailure -and $cleanup.overlapBefore.Count -eq 0 -and
          (Test-Cleanup $remaining $cleanup.rootRemoved $closed $priorFailure)) {
        $cleanup.status = 'PASS'
      } else { $cleanup.status = 'FAIL' }
    } elseif ($remaining.Count -ne 0 -or -not $cleanup.rootRemoved) {
      $cleanup.status = 'FAIL'
    }
  } catch {
    $cleanup.status = 'FAIL'
    $cleanup.errorType = $_.Exception.GetType().Name
    $cleanup.line = $_.InvocationInfo.ScriptLineNumber
  } finally {
    $runner | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $evidence 'runner.json') -Encoding utf8
    $cleanup | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $evidence 'cleanup.json') -Encoding utf8
  }
}
if ($exitCode -ne 0 -or $cleanup.status -cne 'PASS') { exit 1 }
