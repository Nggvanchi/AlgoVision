$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

function Require([bool]$condition, [string]$message) {
  if (-not $condition) { throw $message }
}
function Expect-Error([scriptblock]$action, [string]$message) {
  try { & $action | Out-Null }
  catch {
    if ($_.Exception.Message -cne $message) { throw }
    return
  }
  throw "Expected rejection: $message"
}
function Read-Ast([string]$file) {
  $tokens = $null
  $errors = $null
  $ast = [System.Management.Automation.Language.Parser]::ParseFile($file, [ref]$tokens, [ref]$errors)
  Require ($errors.Count -eq 0) 'Production PowerShell parse failed'
  return $ast
}
function Assert-Commands($ast, [string[]]$allowed) {
  $commands = $ast.FindAll({ param($n) $n -is [System.Management.Automation.Language.CommandAst] }, $true)
  foreach ($command in $commands) {
    Require ($command.InvocationOperator -eq 'Unknown' -and $command.GetCommandName() -cin $allowed) 'Unexpected command in diagnostic extraction'
  }
}

$expectedIds = @(1..20 | ForEach-Object { 'DT-{0:D2}' -f $_ })
$results = [System.Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
$suite = $null
$suiteFailed = $false

function Test-Case([string]$id, [scriptblock]$body) {
  Require ($id -cin $expectedIds) 'Unexpected diagnostic ID'
  Require (-not $results.ContainsKey($id)) 'Duplicate diagnostic ID'
  $results.Add($id, 'FAIL')
  try {
    $case = Join-Path $suite $id
    New-Item -ItemType Directory -Path $case | Out-Null
    $evidence = Join-Path $case 'evidence'
    New-Item -ItemType Directory -Path $evidence | Out-Null
    $runner = @{}
    $result = & $body
    if ($id -ceq 'DT-12' -and $result -is [string] -and $result -ceq 'NV: junction unavailable') {
      $results[$id] = 'NV'
      Write-Host "$id NV (junction unavailable)"
      return
    }
    Require ($null -eq $result) 'Unexpected diagnostic output'
    $results[$id] = 'PASS'
    if ($id -ceq 'DT-15') { Write-Host "$id PASS (static AST only)" }
    else { Write-Host "$id PASS" }
  } catch {
    $results[$id] = 'FAIL'
    Write-Host "$id FAIL at test line $($_.InvocationInfo.ScriptLineNumber) [$($_.Exception.GetType().Name)]"
  }
}
function Write-Text([string]$path, [string]$text) { [IO.File]::WriteAllText($path, $text, $utf8) }
function New-SizedFile([string]$path, [long]$size) {
  $stream = [IO.File]::Open($path, [IO.FileMode]::CreateNew)
  try { $stream.SetLength($size) } finally { $stream.Dispose() }
}
function Hash-Bytes([byte[]]$bytes) {
  return [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($bytes)).ToLowerInvariant()
}
function New-Golden([string]$dir) {
  New-Item -ItemType Directory -Path (Join-Path $dir 'café') | Out-Null
  Write-Text (Join-Path $dir 'café/a.txt') 'A'
  Write-Text (Join-Path $dir 'B.txt') 'A'
  return (Get-ApplicationTree $dir)
}
function Invoke-Packaging([scriptblock]$check) {
  $oldEvidence = $env:C4_EVIDENCE
  $oldEnvFile = $env:GITHUB_ENV
  $env:C4_EVIDENCE = $evidence
  $env:GITHUB_ENV = Join-Path $case 'fake-github-env'
  try { & $check }
  finally {
    $env:C4_EVIDENCE = $oldEvidence
    $env:GITHUB_ENV = $oldEnvFile
  }
}
function Assert-ZipExport {
  $line = [IO.File]::ReadAllText($env:GITHUB_ENV).TrimEnd("`r", "`n")
  Require ($line -ceq "C4_ZIP=$evidence.zip") 'Expected exact ZIP export in isolated environment file'
}
function Assert-PinOnlyAst {
  $branches = @($statements | Where-Object {
    $_ -is [System.Management.Automation.Language.IfStatementAst] -and
    $_.Clauses[0].Item1.Extent.Text -ceq '$mode -ceq ''pin-only'''
  })
  Require ($branches.Count -eq 1) 'Expected one top-level pin-only branch'
  $branch = $branches[0]
  Require ($branch.Clauses.Count -eq 1 -and $null -eq $branch.ElseClause) 'Unexpected pin-only alternatives'
  $body = @($branch.Clauses[0].Item2.Statements)
  Require ($body.Count -eq 3 -and $body[0] -is [System.Management.Automation.Language.TryStatementAst] -and
    $body[1].Extent.Text -ceq 'if ($runner.status -cne ''PASS'') { exit 1 }' -and
    $body[2] -is [System.Management.Automation.Language.ReturnStatementAst] -and
    $null -eq $body[2].Pipeline) 'Pin-only must exit on failure and return on success'
  $allowed = @(
    'Assert-PlainPath','Get-ApplicationTree','Write-TreeManifest','Assert-TreeStability',
    'Get-PublisherPredicates','Test-PublisherRejected','Test-All','Assert-Publisher',
    'Get-Item','Get-ChildItem','Get-FileHash','Join-Path','Test-Path','Where-Object',
    'Assert-Mode','Get-ChromeSource','Read-Chrome','ConvertTo-Json','Set-Content',
    'Test-Mode','Get-AuthenticodeSignature','Split-Path'
  )
  Assert-Commands $branch $allowed
  $safeFunctions = @('Assert-Mode','Test-Mode','Get-ChromeSource','Read-Chrome','Assert-Publisher',
    'Get-PublisherPredicates','Test-PublisherRejected','Test-All','Assert-TreeStability',
    'Write-TreeManifest','Assert-PlainPath','Get-ApplicationTree')
  foreach ($name in $safeFunctions) {
    $definition = @($statements | Where-Object {
      $_ -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $_.Name -ceq $name
    })
    Require ($definition.Count -eq 1) 'Pin-only call graph changed'
    Assert-Commands $definition[0] $allowed
    $members = $definition[0].FindAll({
      param($node) $node -is [System.Management.Automation.Language.InvokeMemberExpressionAst]
    }, $true)
    foreach ($member in $members) {
      Require ($member.Member -is [System.Management.Automation.Language.StringConstantExpressionAst] -and
        $member.Member.Value -cin @('new','Refresh','Pop','Push','GetRelativePath','Replace','Add',
        'GetEnumerator','Append','GetBytes','ToString','ToHexString','HashData','ToLowerInvariant',
        'Open','Write','Dispose','ContainsKey','IsNullOrWhiteSpace','GetType','Exists')) 'Unexpected pin-only member invocation'
    }
  }
  foreach ($statement in $statements) {
    if ($statement -eq $branch) { break }
    if ($statement -is [System.Management.Automation.Language.FunctionDefinitionAst]) { continue }
    Require ($statement -is [System.Management.Automation.Language.AssignmentStatementAst] -or
      $statement.Extent.Text -ceq 'Set-StrictMode -Version Latest') 'Unexpected top-level prelude'
    Assert-Commands $statement @('Set-StrictMode','Join-Path')
  }
  return $body[0].Body
}

try {
  $production = Read-Ast (Join-Path $PSScriptRoot 'Run-Preflight.ps1')
  $statements = @($production.EndBlock.Statements)
  $names = @(
    'Assert-PlainPath','Get-ApplicationTree','Write-TreeManifest','Assert-TreeStability',
    'Get-PublisherPredicates','Test-PublisherRejected','Test-All','Assert-Publisher',
    'Test-PinMatch','Read-Pin'
  )
  $functionCommands = $names + @('Get-Item','Get-ChildItem','Get-FileHash','Join-Path','Test-Path','Where-Object')
  foreach ($name in $names) {
    $matches = @($statements | Where-Object {
      $_ -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $_.Name -ceq $name
    })
    Require ($matches.Count -eq 1) 'Expected exactly one top-level production function'
    Assert-Commands $matches[0] $functionCommands
    . ([scriptblock]::Create($matches[0].Extent.Text))
  }
  $realWriter = (Get-Command Write-TreeManifest -CommandType Function).ScriptBlock
  $packaging = [scriptblock]::Create($env:C4_PACKAGING_SCRIPT)
  Assert-Commands $packaging.Ast @(
    'Get-ChildItem','Where-Object','Sort-Object','Measure-Object','Set-Content','Join-Path',
    'Get-Item','ForEach-Object','Get-FileHash','Compress-Archive','Expand-Archive','Split-Path'
  )
  Require (-not [string]::IsNullOrWhiteSpace($env:RUNNER_TEMP)) 'RUNNER_TEMP required'
  $runner = @{}
  Assert-PlainPath $env:RUNNER_TEMP
  $fixture = Join-Path $env:RUNNER_TEMP ("c4-dt-" + [guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Path $fixture | Out-Null
  $suite = $fixture
  $utf8 = [Text.UTF8Encoding]::new($false, $true)

  Test-Case DT-01 {
    $source = Join-Path $case 'source'
    New-Item -ItemType Directory $source | Out-Null
    $tree = New-Golden $source
    Require ($tree.digest -ceq '9fc5d5bba546365e8b1737b7e760326e885d07c38cce5096fa8a7399659a364a') 'Independent v1 golden hash mismatch'
  }
  Test-Case DT-02 {
    $digests = @()
    foreach ($order in @('forward','reverse')) {
      $dir = Join-Path $case $order
      New-Item -ItemType Directory $dir | Out-Null
      $paths = if ($order -ceq 'forward') { @('B.txt','a.txt') } else { @('a.txt','B.txt') }
      foreach ($leaf in $paths) { Write-Text (Join-Path $dir $leaf) $leaf }
      $tree = Get-ApplicationTree $dir
      Require ((@($tree.records.Keys) -join ',') -ceq 'B.txt,a.txt') 'Ordering is not ordinal'
      $digests += $tree.digest
    }
    Require ($digests[0] -ceq $digests[1]) 'Insertion order changed digest'
  }
  Test-Case DT-03 {
    $digests = foreach ($label in 'short','different-absolute-root') {
      $dir = Join-Path $case $label
      New-Item -ItemType Directory $dir | Out-Null
      (New-Golden $dir).digest
    }
    Require ($digests[0] -ceq $digests[1]) 'Absolute root changed digest'
  }
  Test-Case DT-04 {
    $file = Join-Path $case 'file.txt'
    Write-Text $file 'A'
    $a = Get-ApplicationTree $case
    Write-Text $file 'B'
    $b = Get-ApplicationTree $case
    Require ($a.bytes -eq $b.bytes -and $a.entryCount -eq $b.entryCount -and $a.digest -cne $b.digest) 'Same-size content mutation missed'
  }
  Test-Case DT-05 {
    Write-Text (Join-Path $case 'lower.txt') 'A'
    $a = Get-ApplicationTree $case
    Move-Item -LiteralPath (Join-Path $case 'lower.txt') -Destination (Join-Path $case 'middle.txt')
    $b = Get-ApplicationTree $case
    Move-Item -LiteralPath (Join-Path $case 'middle.txt') -Destination (Join-Path $case 'LOWER.txt')
    $c = Get-ApplicationTree $case
    Require ($a.digest -cne $b.digest -and $a.digest -cne $c.digest -and
      $a.bytes -eq $c.bytes -and $a.entryCount -eq $c.entryCount) 'Path or case mutation missed'
  }
  Test-Case DT-06 {
    $source = Join-Path $case 'source'
    New-Item -ItemType Directory $source | Out-Null
    $first = New-Golden $source
    Assert-TreeStability @{ tree = $first; application = $source }
    Require ($runner.treeStability.status -ceq 'PASS' -and
      $runner.treeStability.second.digest -ceq $first.digest -and
      (Get-FileHash (Join-Path $evidence 'chrome-tree-source-1.tsv')).Hash -ceq
      (Get-FileHash (Join-Path $evidence 'chrome-tree-source-2.tsv')).Hash) 'Stable receipt mismatch'
  }
  Test-Case DT-07 {
    $source = Join-Path $case 'source'
    New-Item -ItemType Directory $source | Out-Null
    $first = New-Golden $source
    $mutateFile = Join-Path $source 'B.txt'
    $mutation = @{ count = 0 }
    function Write-TreeManifest($tree, [string]$name) {
      & $realWriter $tree $name
      if ($name -ceq 'chrome-tree-source-1.tsv') {
        Write-Text $mutateFile 'B'
        $mutation.count++
      }
    }
    Expect-Error { Assert-TreeStability @{ tree = $first; application = $source } } 'Chrome source inventory is unstable'
    Require ($mutation.count -eq 1 -and $runner.treeStability.status -ceq 'FAIL' -and
      $runner.treeStability.first.bytes -eq $runner.treeStability.second.bytes -and
      $runner.treeStability.first.digest -cne $runner.treeStability.second.digest) 'Mutation receipt missing'
  }
  Test-Case DT-08 {
    $bytes = [byte[]]::new(1MB)
    $digest = Hash-Bytes $bytes
    $name = 'chrome-tree-source-1.tsv'
    Write-TreeManifest @{ canonical = $bytes; digest = $digest } $name
    $file = Get-Item -LiteralPath (Join-Path $evidence $name)
    Require ($file.Length -eq 1MB -and (Get-FileHash -LiteralPath $file.FullName).Hash.ToLowerInvariant() -ceq $digest) 'Exact 1 MiB manifest failed'
  }
  Test-Case DT-09 {
    $name = 'chrome-tree-source-1.tsv'
    Expect-Error { Write-TreeManifest @{ canonical = [byte[]]::new(1MB + 1); digest = ('0' * 64) } $name } 'Chrome manifest size limit exceeded'
    Require (-not (Test-Path -LiteralPath (Join-Path $evidence $name))) 'Oversize manifest created'
  }
  Test-Case DT-10 {
    $name = 'chrome-tree-source-1.tsv'
    $file = Join-Path $evidence $name
    Write-Text $file 'original'
    Expect-Error { Write-TreeManifest @{ canonical = $utf8.GetBytes('replacement'); digest = ('0' * 64) } $name } 'Chrome manifest destination already exists'
    Require ([IO.File]::ReadAllText($file) -ceq 'original') 'Manifest overwritten'
  }
  Test-Case DT-11 {
    Expect-Error { Write-TreeManifest @{ canonical = $utf8.GetBytes('A'); digest = ('0' * 64) } 'chrome-tree-source-1.tsv' } 'Chrome manifest readback mismatch'
    Require ([IO.File]::ReadAllText((Join-Path $evidence 'chrome-tree-source-1.tsv')) -ceq 'A') 'Readback fixture missing'
  }
  Test-Case DT-12 {
    $target = Join-Path $case 'target'
    $link = Join-Path $case 'junction'
    New-Item -ItemType Directory $target | Out-Null
    try {
      try { New-Item -ItemType Junction -Path $link -Target $target | Out-Null }
      catch {
        if ($_.Exception -is [UnauthorizedAccessException] -or
            $_.Exception -is [PlatformNotSupportedException] -or
            ($_.Exception.HResult -band 0xFFFF) -in @(1, 50, 1314)) { return 'NV: junction unavailable' }
        throw
      }
      Require ((Get-Item -LiteralPath $link -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) 'Fixture is not a reparse point'
      Expect-Error { Get-ApplicationTree $link } 'Chrome path contains a reparse point'
      $evidence = $link
      Expect-Error { Write-TreeManifest @{ canonical = $utf8.GetBytes('A'); digest = ('0' * 64) } 'chrome-tree-source-1.tsv' } 'Chrome path contains a reparse point'
      Require (@(Get-ChildItem -LiteralPath $target -Force).Count -eq 0) 'Reparse destination written'
    } finally {
      if (Test-Path -LiteralPath $link) { [IO.Directory]::Delete($link) }
    }
  }
  Test-Case DT-13 {
    $facts = @{ status = 'NotSigned'; subject = $null; version = '1.2.3.4'; thumbprint = $null; dllSha256 = ('a' * 64) }
    Expect-Error { Assert-Publisher $facts '1.2.3.4' } 'Chrome publisher or versioned DLL rejected'
    Require ($facts.predicates.Count -eq 3 -and -not $facts.predicates.signatureStatus -and
      -not $facts.predicates.signerSubject -and $facts.predicates.productVersion -and
      $facts.negativeControls.Count -eq 4 -and (Test-All $facts.negativeControls)) 'Synthetic publisher verdict mismatch'
  }
  Test-Case DT-14 {
    $fields = @('imageOS','imageVersion','sourcePath','version','thumbprint','subject','exeSha256','dllSha256','treeSha256')
    $expected = @{}
    foreach ($field in $fields) { $expected[$field] = 'original' }
    foreach ($field in $fields) {
      $observed = $expected.Clone()
      $observed[$field] = 'changed'
      $match = Test-PinMatch $expected $observed $fields
      Require ($match.Count -eq 9 -and -not (Test-All $match) -and
        (Test-PublisherRejected $match $field)) 'Exact 8/9 mismatch was accepted'
    }
  }
  Test-Case DT-15 { Assert-PinOnlyAst | Out-Null }
  Test-Case DT-16 {
    Invoke-Packaging {
      $file = Join-Path $evidence 'runner.json'
      New-SizedFile $file 9MB
      & $packaging
      Assert-ZipExport
      Require (-not (Test-Path -LiteralPath (Join-Path $evidence 'budget.json'))) 'Exact 9 MiB was rejected'
    }
    $evidence = Join-Path $case 'over'
    New-Item -ItemType Directory $evidence | Out-Null
    Remove-Item -LiteralPath (Join-Path $case 'fake-github-env')
    Invoke-Packaging {
      New-SizedFile (Join-Path $evidence 'runner.json') (9MB + 1)
      Expect-Error { & $packaging } 'Evidence budget exceeded'
      Assert-ZipExport
      Require ((Test-Path -LiteralPath (Join-Path "$evidence-readback" 'budget.json')) -and
        -not (Test-Path -LiteralPath (Join-Path "$evidence-readback" 'runner.json'))) 'Oversize fallback ZIP incorrect'
    }
  }
  Test-Case DT-17 {
    Write-Text (Join-Path $evidence 'runner.json') '{}'
    Invoke-Packaging {
      $mockCalls = @{ compress = 0; expand = 0 }
      function Compress-Archive($LiteralPath, $DestinationPath) {
        Require ($DestinationPath -ceq "$evidence.zip" -and @($LiteralPath).Count -eq 2) 'Unexpected archive mock inputs'
        $mockCalls.compress++
        New-SizedFile $DestinationPath $mockZipSize
      }
      function Expand-Archive($LiteralPath, $DestinationPath) {
        Require ($LiteralPath -ceq "$evidence.zip" -and $DestinationPath -ceq "$evidence-readback") 'Unexpected readback mock inputs'
        $mockCalls.expand++
        throw 'DT-17 reached archive readback'
      }
      $mockZipSize = 10MB + 1
      Expect-Error { & $packaging } 'Evidence ZIP exceeds 10 MiB'
      Require ($mockCalls.compress -eq 1 -and $mockCalls.expand -eq 0 -and
        (Get-Item -LiteralPath "$evidence.zip").Length -eq (10MB + 1) -and
        -not (Test-Path -LiteralPath $env:GITHUB_ENV) -and
        -not (Test-Path -LiteralPath "$evidence-readback")) 'Oversize ZIP escaped pre-readback gate'
      Remove-Item -LiteralPath "$evidence.zip"
      $mockZipSize = 10MB
      Expect-Error { & $packaging } 'DT-17 reached archive readback'
      Require ($mockCalls.compress -eq 2 -and $mockCalls.expand -eq 1 -and
        (Get-Item -LiteralPath "$evidence.zip").Length -eq 10MB -and
        -not (Test-Path -LiteralPath $env:GITHUB_ENV)) 'Exact ZIP boundary fixture failed'
    }
  }
  Test-Case DT-18 {
    Write-Text (Join-Path $evidence 'runner.json') '{}'
    $source = Join-Path $case 'source'
    New-Item -ItemType Directory $source | Out-Null
    $tree = New-Golden $source
    Write-TreeManifest $tree 'chrome-tree-source-1.tsv'
    Write-Text (Join-Path $evidence 'excluded.txt') 'excluded'
    Invoke-Packaging {
      & $packaging
      Assert-ZipExport
      $readback = "$evidence-readback"
      $names = @('chrome-tree-source-1.tsv','runner.json')
      $expected = @($names | ForEach-Object {
        $hash = Hash-Bytes ([IO.File]::ReadAllBytes((Join-Path $evidence $_)))
        "$hash  $_"
      })
      Require ((@([IO.File]::ReadAllLines((Join-Path $readback 'SHA256SUMS'))) -join "`n") -ceq
        ($expected -join "`n")) 'Packaged SHA256SUMS mismatch'
      Require ((@((Get-ChildItem -LiteralPath $readback -File).Name | Sort-Object) -join ',') -ceq
        'chrome-tree-source-1.tsv,runner.json,SHA256SUMS') 'Unexpected readback inventory'
      foreach ($name in $names) {
        Require ((Get-FileHash -LiteralPath (Join-Path $evidence $name)).Hash -ceq
          (Get-FileHash -LiteralPath (Join-Path $readback $name)).Hash) 'Packaged entry differs'
      }
    }
  }
  Test-Case DT-19 {
    $source = Join-Path $case 'source'
    New-Item -ItemType Directory $source | Out-Null
    $tree = New-Golden $source
    $a = '559aead08264d5795d3909718cdd05abd49572e84fe55590eef31a88a08fdffd'
    $golden = "C4-CHROME-TREE-v1`nF`t$a`tB.txt`nD`tcafé`nF`t$a`tcafé/a.txt`n"
    Require ($utf8.GetString($tree.canonical) -ceq $golden -and
      [Convert]::ToHexString($tree.canonical) -ceq [Convert]::ToHexString($utf8.GetBytes($golden)) -and
      $tree.canonical.Length -eq 178) 'Canonical UTF-8/no BOM/TAB/LF mismatch'
    $definition = $statements | Where-Object {
      $_ -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $_.Name -ceq 'Get-ApplicationTree'
    }
    $encoder = @($definition.Body.EndBlock.Statements | Where-Object {
      $_.Extent.Text -ceq '$canonical = [Text.UTF8Encoding]::new($false, $true).GetBytes($text.ToString())'
    })
    Require ($encoder.Count -eq 1 -and $encoder[0] -is [System.Management.Automation.Language.AssignmentStatementAst]) 'Strict production encoder changed'
    $encode = [scriptblock]::Create($encoder[0].Extent.Text)
    $text = [char]0xD800
    try { & $encode; throw 'Malformed surrogate was accepted' }
    catch {
      if ($_.Exception.InnerException -isnot [Text.EncoderFallbackException] -and
          $_.Exception -isnot [Text.EncoderFallbackException]) { throw }
    }
  }
  Test-Case DT-20 {
    $body = Assert-PinOnlyAst
    $nodes = @($body.Statements)
    $part = @($nodes | Where-Object { $_.Extent.Text -cin @(
      '$candidate = [ordered]@{}',
      'foreach ($field in $pinFields) { $candidate[$field] = $source.facts[$field] }',
      '$runner.pinCandidate = $candidate'
    ) })
    Require ($part.Count -eq 3 -and $part[0] -is [System.Management.Automation.Language.AssignmentStatementAst] -and
      $part[1] -is [System.Management.Automation.Language.ForEachStatementAst] -and
      $part[2] -is [System.Management.Automation.Language.AssignmentStatementAst]) 'Production pinCandidate construction changed'
    $chromePaths = @('C:\Program Files\Google\Chrome\Application\chrome.exe')
    $facts = [ordered]@{
      imageOS = 'windows-2025'; imageVersion = '20260101.1.1'; sourcePath = $chromePaths[0]
      version = '1.2.3.4'; thumbprint = ('a' * 40); subject = 'CN=Synthetic, O=Google LLC'
      exeSha256 = ('b' * 64); dllSha256 = ('c' * 64); treeSha256 = ('d' * 64)
    }
    $fieldNode = @($statements | Where-Object {
      $_ -is [System.Management.Automation.Language.AssignmentStatementAst] -and
      $_.Left -is [System.Management.Automation.Language.VariableExpressionAst] -and
      $_.Left.VariablePath.UserPath -ceq 'pinFields'
    })
    Require ($fieldNode.Count -eq 1 -and $fieldNode[0].Right.Extent.Text -ceq
      "@('imageOS','imageVersion','sourcePath','version','thumbprint','subject','exeSha256','dllSha256','treeSha256')") 'Production pin field declaration changed'
    . ([scriptblock]::Create($fieldNode[0].Extent.Text))
    Require (($pinFields -join ',') -ceq (@($facts.Keys) -join ',')) 'Pin field order or schema changed'
    $source = @{ facts = $facts }
    . ([scriptblock]::Create(($part.Extent.Text -join "`n")))
    $json = $runner.pinCandidate | ConvertTo-Json -Compress
    $parsed = Read-Pin $json
    Require ($parsed.Count -eq 9 -and (Test-All (Test-PinMatch $facts $parsed $pinFields))) 'Pin roundtrip mismatch'
    $missing = [ordered]@{}
    foreach ($field in $pinFields) { if ($field -cne 'subject') { $missing[$field] = $facts[$field] } }
    Expect-Error { Read-Pin ($missing | ConvertTo-Json -Compress) } 'Chrome pin format rejected'
    foreach ($suffix in ',"extra":"x"}', ',"imageOS":"duplicate"}') {
      $invalid = $json.Substring(0, $json.Length - 1) + $suffix
      Expect-Error { Read-Pin $invalid } 'Chrome pin has an unexpected, duplicate or non-string field'
    }
    Expect-Error { Read-Pin ($json.Replace('"1.2.3.4"', '123')) } 'Chrome pin has an unexpected, duplicate or non-string field'
  }
} catch {
  $suiteFailed = $true
  Write-Host "DT-SUITE FAIL at line $($_.InvocationInfo.ScriptLineNumber) [$($_.Exception.GetType().Name)]"
} finally {
  if ($null -ne $suite) {
    try {
      $reparseCase = Join-Path $suite 'DT-12'
      if (Test-Path -LiteralPath $reparseCase) {
        $link = @(Get-ChildItem -LiteralPath $reparseCase -Force | Where-Object Name -CEQ 'junction')
        Require ($link.Count -eq 0) 'DT-12 junction remains; recursive cleanup refused'
      }
      Remove-Item -LiteralPath $suite -Recurse -Force
      Require (-not (Test-Path -LiteralPath $suite)) 'Diagnostic fixture cleanup incomplete'
    } catch {
      $suiteFailed = $true
      Write-Host "DT-CLEANUP FAIL [$($_.Exception.GetType().Name)]"
    }
  }
}
$missing = @($expectedIds | Where-Object { -not $results.ContainsKey($_) })
if ($missing.Count -gt 0) { Write-Host "DT-MISSING $($missing -join ',')" }
$total = $results.Count
$pass = @($results.Values | Where-Object { $_ -ceq 'PASS' }).Count
$fail = @($results.Values | Where-Object { $_ -ceq 'FAIL' }).Count
$nv = @($results.Values | Where-Object { $_ -ceq 'NV' }).Count
Write-Host "DT-SUMMARY total=$total pass=$pass fail=$fail nv=$nv"
if ($suiteFailed -or $missing.Count -ne 0 -or $total -ne 20 -or
    $pass -ne 20 -or $fail -ne 0 -or $nv -ne 0) { exit 1 }
