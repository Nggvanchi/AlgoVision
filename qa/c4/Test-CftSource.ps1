$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest

# Negative launch controls parse synthetic strings only. They never evaluate them.
function Assert-NoLaunch([string]$Source) {
  $tokens=$null
  $errors=$null
  $ast=[Management.Automation.Language.Parser]::ParseInput($Source,[ref]$tokens,[ref]$errors)
  if ($errors.Count) { throw 'CFT_AST' }
  $defined=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
  foreach ($fn in $ast.FindAll({param($node) $node -is [Management.Automation.Language.FunctionDefinitionAst]},$true)) {
    if ($fn.Name -notmatch '\A[A-Za-z]+-Cft[A-Za-z0-9]+\z' -or -not $defined.Add($fn.Name)) { throw 'CFT_NO_LAUNCH' }
  }
  $commands=$ast.FindAll({param($node) $node -is [Management.Automation.Language.CommandAst]},$true)
  foreach ($command in $commands) {
    $name=$command.GetCommandName()
    if ([string]::IsNullOrEmpty($name) -or $command.InvocationOperator -ne
        [Management.Automation.Language.TokenKind]::Unknown -or
        $name -notmatch '\A(?:[A-Za-z]+-Cft[A-Za-z0-9]+|Set-StrictMode|Get-Item|Get-FileHash|Get-ChildItem|Test-Path|Join-Path|Split-Path|Get-AuthenticodeSignature|Remove-Item|ConvertTo-Json|Where-Object|ForEach-Object)\z') {
      throw 'CFT_NO_LAUNCH'
    }
    if ($name -match '\A[A-Za-z]+-Cft[A-Za-z0-9]+\z' -and -not $defined.Contains($name)) { throw 'CFT_NO_LAUNCH' }
  }
  $members=$ast.FindAll({param($node) $node -is [Management.Automation.Language.InvokeMemberExpressionAst]},$true)
  foreach ($node in $members) {
    if ($node.Member -isnot [Management.Automation.Language.StringConstantExpressionAst] -or
        $node.Member.Value -match '\A(?:Start|StartAsync|Invoke|CreateProcess|Load|LoadFrom|LoadFile|GetMethod|CreateDelegate)\z') {
      throw 'CFT_NO_LAUNCH'
    }
  }
  $types=$ast.FindAll({param($node) $node -is [Management.Automation.Language.TypeExpressionAst]},$true)
  if (@($types | Where-Object { $_.TypeName.FullName -match '(?:^|\.)(?:Process|ProcessStartInfo|ScriptBlock|PowerShell|Assembly|Activator)$' }).Count) {
    throw 'CFT_NO_LAUNCH'
  }
}

$readerPath=Join-Path $PSScriptRoot 'Read-CftSource.ps1'
$readerText=[IO.File]::ReadAllText($readerPath)
Assert-NoLaunch $readerText
$readerTokens=$null
$readerErrors=$null
$readerAst=[Management.Automation.Language.Parser]::ParseInput($readerText,[ref]$readerTokens,[ref]$readerErrors)
if ($readerAst.ParamBlock -or $readerAst.BeginBlock -or $readerAst.ProcessBlock -or
    $readerAst.DynamicParamBlock -or $readerAst.CleanBlock) { throw 'CFT_NO_LAUNCH' }
$expectedFields = @'
$CftFields = @(
  'schema','architecture','layout','version','platform','generation','packageBytes','packageSha256',
  'entryCount','treeBytes','treeSha256','exeSha256','dllSha256','exeSignerSubject',
  'exeSignerThumbprint','dllSignerSubject','dllSignerThumbprint','imageOS','imageVersion'
)
'@
foreach ($statement in $readerAst.EndBlock.Statements) {
  if ($statement -is [Management.Automation.Language.FunctionDefinitionAst]) { continue }
  if ($statement.Extent.Text -ceq 'Set-StrictMode -Version Latest') { continue }
  if ($statement.Extent.Text.Replace("`r`n", "`n") -ceq $expectedFields.Replace("`r`n", "`n")) { continue }
  throw 'CFT_NO_LAUNCH'
}
. $readerPath

$passed=[Collections.Generic.List[string]]::new()
function Reject([string]$Id,[string]$ErrorCode,[scriptblock]$Action) {
  try { $null=& $Action } catch {
    if ($ErrorCode -eq 'JSON') {
      if ($_.Exception.GetBaseException() -isnot [System.Text.Json.JsonException]) { throw "$Id unexpected error type" }
    } elseif ($_.Exception.Message -cne $ErrorCode) { throw "$Id expected $ErrorCode, got $($_.Exception.Message)" }
    $passed.Add($Id)
    return
  }
  throw "$Id accepted an invalid synthetic fixture"
}

# These values are synthetic test data and are never used by a download.
$fixture=[ordered]@{
  schema='C4-CFT-SOURCE-v2';architecture='x64';layout='chrome-win64/chrome.exe|chrome-win64/chrome.dll'
  version='1.2.3.4';platform='win64';generation='123';packageBytes='4096'
  packageSha256=('a'*64);entryCount='2';treeBytes='2';treeSha256=('b'*64)
  exeSha256=('c'*64);dllSha256=('d'*64);exeSignerSubject='CN=Synthetic, O=Google LLC'
  exeSignerThumbprint=('e'*40);dllSignerSubject='CN=Synthetic DLL, O=Google LLC'
  dllSignerThumbprint=('f'*40);imageOS='win25';imageVersion='20000101.1.1'
}
$text=$fixture | ConvertTo-Json -Compress
$pin=Read-CftPin $text
function Edit-Pin([string]$Key,$Value) {
  $edited=$text | ConvertFrom-Json -AsHashtable
  if ($null -eq $Value) { [void]$edited.Remove($Key) } else { $edited[$Key]=$Value }
  $edited | ConvertTo-Json -Compress
}
function Check-Zip([string[]]$Paths,[int]$Attributes=0,[int]$Length=1,[long]$Package=4096) {
  $memory=[IO.MemoryStream]::new()
  try {
    $zip=[IO.Compression.ZipArchive]::new($memory,'Create',$true)
    try {
      foreach ($path in $Paths) {
        $entry=$zip.CreateEntry($path)
        $entry.ExternalAttributes=$Attributes
        if (-not $path.EndsWith('/')) {
          $s=$entry.Open()
          try { $s.Write([byte[]]::new($Length),0,$Length) } finally { $s.Dispose() }
        }
      }
    } finally { $zip.Dispose() }
    $memory.Position=0
    $zip=[IO.Compression.ZipArchive]::new($memory,'Read',$true)
    try { Get-CftZipPlan $zip $Package } finally { $zip.Dispose() }
  } finally { $memory.Dispose() }
}
function Check-Http([int]$Code,[string]$Gen,[long]$Size) {
  $response=[Net.Http.HttpResponseMessage]::new([Net.HttpStatusCode]$Code)
  try {
    $response.Content=[Net.Http.ByteArrayContent]::new([byte[]]::new(0))
    $response.Content.Headers.ContentLength=$Size
    if ($Gen) { [void]$response.Headers.TryAddWithoutValidation('x-goog-generation',$Gen) }
    Assert-CftResponse $response $pin
  } finally { $response.Dispose() }
}
Reject CF-01 CFT_PIN_SIZE { Read-CftPin ('x'*8193) }
Reject CF-02 JSON { Read-CftPin '{"schema":' }
Reject CF-03 CFT_PIN_SHAPE { Read-CftPin '[]' }
Reject CF-04 CFT_PIN_FIELD { Read-CftPin ($text.Insert(1,'"schema":"x",')) }
Reject CF-05 CFT_PIN_FIELD { Read-CftPin (Edit-Pin 'extra' 'x') }
Reject CF-06 CFT_PIN_COUNT { Read-CftPin (Edit-Pin 'exeSha256' $null) }
Reject CF-07 CFT_PIN_FIELD { Read-CftPin (Edit-Pin 'packageBytes' 4096) }
Reject CF-08 CFT_PIN_IDENTITY { Read-CftPin (Edit-Pin 'schema' 'C4-CFT-SOURCE-v1') }
Reject CF-09 CFT_PIN_IDENTITY { Read-CftPin (Edit-Pin 'platform' 'win32') }
Reject CF-10 CFT_PIN_IDENTITY { Read-CftPin (Edit-Pin 'version' 'latest') }
Reject CF-11 CFT_PIN_LAYOUT { Read-CftPin (Edit-Pin 'layout' 'other/chrome.exe|other/chrome.dll') }
Reject CF-12 CFT_PIN_GENERATION { Read-CftPin (Edit-Pin 'generation' '0') }
Reject CF-13 CFT_PIN_BOUND { Read-CftPin (Edit-Pin 'packageBytes' '999999999') }
Reject CF-14 CFT_PIN_HASH { Read-CftPin (Edit-Pin 'packageSha256' ('A'*64)) }
Reject CF-15 CFT_PIN_SIGNER { Read-CftPin (Edit-Pin 'exeSignerSubject' 'O=Other') }
Reject CF-16 CFT_HTTP_STATUS { Check-Http 302 '123' 4096 }
Reject CF-17 CFT_HTTP_GENERATION { Check-Http 200 '124' 4096 }
Reject CF-18 CFT_HTTP_LENGTH { Check-Http 200 '123' 4097 }
Reject CF-19 CFT_ZIP_PATH { Check-Zip @('chrome-win64/../evil') }
Reject CF-20 CFT_ZIP_PATH { Check-Zip @('C:/chrome-win64/evil') }
Reject CF-21 CFT_ZIP_PATH { Check-Zip @('chrome-win64/chrome.exe:stream') }
Reject CF-22 CFT_ZIP_RESERVED { Check-Zip @('chrome-win64/NUL.txt') }
Reject CF-23 CFT_ZIP_DUPLICATE { Check-Zip @('chrome-win64/foo','chrome-win64/FOO') }
Reject CF-24 CFT_ZIP_COLLISION { Check-Zip @('chrome-win64/foo','chrome-win64/foo/bar') }
Reject CF-25 CFT_ZIP_LINK { Check-Zip @('chrome-win64/link') 0x400 }
Reject CF-26 CFT_ZIP_LINK { Check-Zip @('chrome-win64/link') ([int](-1610612736)) }
Reject CF-27 CFT_ZIP_ENTRY_LIMIT { Check-Zip @('chrome-win64/large') 0 (1MB) }
Reject CF-28 CFT_ZIP_COUNT { Check-Zip @(1..10001 | ForEach-Object { "chrome-win64/entry$_" }) }
Reject CF-29 CFT_BINARY_SIGNER_VERSION {
  Assert-CftSigner @{status='NotSigned';subject=$pin['exeSignerSubject']
    thumbprint=$pin['exeSignerThumbprint'];version=$pin['version']} $pin 'exe'
}
Reject CF-30 CFT_TREE_PIN {
  Assert-CftTree @{digest=('0'*64);bytes=2;records=@{'chrome.exe'='x';'chrome.dll'='y'}} $pin
}
function Check-Package([int]$Length,$Expected) {
  $stream=[IO.MemoryStream]::new([byte[]]::new($Length))
  try { Assert-CftPackage $stream $Expected } finally { $stream.Dispose() }
}

$validTree=@{digest=$pin['treeSha256'];bytes=2;records=@{'chrome.exe'=$pin['exeSha256'];'chrome.dll'=$pin['dllSha256']}}
$drift=@{digest=$pin['treeSha256'];bytes=2;records=@{'chrome.exe'=('0'*64);'chrome.dll'=$pin['dllSha256']}}
Reject CF-31 CFT_PACKAGE_LENGTH { Check-Package 1 $pin }
Reject CF-32 CFT_PACKAGE_HASH { Check-Package 4096 $pin }
Reject CF-33 CFT_BINARY_HASH { Assert-CftCopies $validTree $drift $pin }
Reject CF-34 CFT_BINARY_HASH { Assert-CftCopies $drift $validTree $pin }
Reject CF-35 CFT_PROVENANCE { Assert-CftDispatch ('a'*40) ('a'*40) ('a'*40) ('b'*40) }
Reject CF-36 CFT_CLEANUP_REMAINS { Assert-CftCleanupResult $true }
Reject CF-37 CFT_EVIDENCE_LIMIT { ConvertTo-CftReceipt @{body=('x'*16385)} }
Reject CF-38 CFT_NO_LAUNCH { Assert-NoLaunch 'Start-Process chrome.exe' }
Reject CF-39 CFT_NO_LAUNCH { Assert-NoLaunch '[Diagnostics.Process]::Start("chrome.exe")' }
Reject CF-40 CFT_PIN_IDENTITY { Read-CftPin (Edit-Pin 'architecture' 'arm64') }
Reject CF-41 CFT_LOCATOR_FIELD { Read-CftLocator '{"version":"1.2.3.4","generation":"123","packageSha256":"x"}' }
Reject CF-42 CFT_ZIP_METADATA {
  $stream=[IO.MemoryStream]::new([byte[]]::new(22))
  try { Get-CftDirectoryCount $stream } finally { $stream.Dispose() }
}
Reject CF-43 CFT_NO_LAUNCH { Assert-NoLaunch '& $binary' }
Reject CF-44 CFT_RUNNER_ARCH { Assert-CftRunnerArchitecture 'X64' 'Arm64' 'X64' }
Reject CF-45 CFT_RUNNER_ARCH { Assert-CftRunnerArchitecture 'X64' 'X64' 'X86' }
Reject CF-46 CFT_RUNNER_ARCH { Assert-CftRunnerArchitecture '' 'X64' 'X64' }
Reject CF-47 CFT_NO_LAUNCH { Assert-NoLaunch 'Invoke-CftUnknown' }
Reject CF-48 CFT_NO_LAUNCH { Assert-NoLaunch 'function Test-CftX {}; function test-cftx {}' }
Assert-CftRunnerArchitecture 'X64' 'X64' 'X64'
$fixtureRoot=Join-Path ([IO.Path]::GetTempPath()) ('cft-fixture-'+[guid]::NewGuid().ToString('N'))
if (Test-Path -LiteralPath $fixtureRoot) { throw 'CFT_DEST_EXISTS' }
[void][IO.Directory]::CreateDirectory($fixtureRoot)
try {
  $canonical=[Text.UTF8Encoding]::new($false).GetBytes("C4-CHROME-TREE-v1`nF`t$($pin['dllSha256'])`tchrome.dll`nF`t$($pin['exeSha256'])`tchrome.exe`n")
  $digest=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($canonical)).ToLowerInvariant()
  $observed=@{canonical=$canonical;digest=$digest}
  $receipt=@{status='CANDIDATE';cleanup='PASS';pin=@{treeSha256=$digest}}
  $evidence=Join-Path $fixtureRoot 'evidence'
  $expected=Write-CftEvidence $evidence $receipt $observed $observed
  Assert-CftEvidence $evidence $expected
  $receiptPath=Join-Path $evidence 'receipt.json'
  $original=[IO.File]::ReadAllBytes($receiptPath)
  [IO.File]::Delete($receiptPath)
  Reject CF-49 CFT_EVIDENCE_FILES { Assert-CftEvidence $evidence $expected }
  [IO.File]::WriteAllBytes($receiptPath,$original)
  $sumsPath=Join-Path $evidence 'SHA256SUMS'
  $original=[IO.File]::ReadAllBytes($sumsPath)
  [IO.File]::WriteAllText($sumsPath,'invalid')
  Reject CF-50 CFT_EVIDENCE_HASH { Assert-CftEvidence $evidence $expected }
  [IO.File]::WriteAllBytes($sumsPath,$original)
  $sourcePath=Join-Path $evidence 'source.tsv'
  [IO.File]::WriteAllText($sourcePath,'invalid')
  Reject CF-51 CFT_EVIDENCE_HASH { Assert-CftEvidence $evidence $expected }
  [IO.File]::WriteAllBytes($sourcePath,$canonical)
  [IO.File]::Delete((Join-Path $evidence 'copy.tsv'))
  Reject CF-52 CFT_EVIDENCE_FILES { Assert-CftEvidence $evidence $expected }
  [IO.File]::WriteAllBytes((Join-Path $evidence 'copy.tsv'),$canonical)
  $extra=Join-Path $evidence 'extra.txt'
  [IO.File]::WriteAllText($extra,'extra')
  Reject CF-53 CFT_EVIDENCE_FILES { Assert-CftEvidence $evidence $expected }
  [IO.File]::Delete($extra)
  $oversize=@{canonical=[byte[]]::new(1MB+1);digest=$digest}
  Reject CF-54 CFT_EVIDENCE_LIMIT { Write-CftEvidence (Join-Path $fixtureRoot 'oversize') $receipt $oversize $observed }
  $driftEvidence=@{canonical=[byte[]]@(1,2);digest=$digest}
  Reject CF-55 CFT_EVIDENCE_HASH { Write-CftEvidence (Join-Path $fixtureRoot 'drift') $receipt $driftEvidence $observed }
  Assert-CftEvidence $evidence $expected
} finally { Remove-CftOwnedRoot $fixtureRoot }
$missingCert=@{signatureStatus='NV';certificatePresent=$null}
Reject CF-56 CFT_BINARY_CERT { Assert-CftCertificate @{Status='NotSigned';SignerCertificate=$null} $missingCert }
if ($missingCert.signatureStatus -cne 'NotSigned' -or $missingCert.certificatePresent -ne $false) { throw 'Fixture diagnostic mismatch' }
Reject CF-57 CFT_BINARY_CERT { Assert-CftCertificate @{Status='Valid';SignerCertificate=$null} $missingCert }
if ($missingCert.signatureStatus -cne 'Valid' -or $missingCert.certificatePresent -ne $false) { throw 'Fixture diagnostic mismatch' }
# Synthetic presence is not proof of Valid Authenticode; Assert-CftSigner remains mandatory.
$presentCert=@{signatureStatus='NV';certificatePresent=$null}
Assert-CftCertificate @{Status='HashMismatch';SignerCertificate=@{synthetic=$true}} $presentCert
if ($presentCert.signatureStatus -cne 'HashMismatch' -or $presentCert.certificatePresent -ne $true) { throw 'Fixture diagnostic mismatch' }
Reject CF-58 CFT_BINARY_SIGNER_VERSION {
  Assert-CftSigner @{status=$presentCert.signatureStatus;subject=$pin['exeSignerSubject']
    thumbprint=$pin['exeSignerThumbprint'];version=$pin['version']} $pin 'exe'
}
$bounded=Limit-CftDiagnosticText ("a`nb/"+('x'*100))
if ($bounded.Length -ne 64 -or -not $bounded.StartsWith('a?b?') -or (Limit-CftDiagnosticText '') -cne 'NV') { throw 'Fixture diagnostic bound' }
$passed.Add('CF-59')
$packageObservation=Get-CftPackageObservation $pin
if ($packageObservation.bytes -cne $pin['packageBytes'] -or $packageObservation.sha256 -cne $pin['packageSha256'] -or
    $packageObservation.generation -cne $pin['generation'] -or $packageObservation.version -cne $pin['version']) { throw 'Fixture package observation' }
$failureRoot=Join-Path ([IO.Path]::GetTempPath()) ('cft-failure-fixture-'+[guid]::NewGuid().ToString('N'))
if (Test-Path -LiteralPath $failureRoot) { throw 'CFT_DEST_EXISTS' }
[void][IO.Directory]::CreateDirectory($failureRoot)
try {
  $failure=@{status='FAIL';stage='source-signature';error='CFT_BINARY_CERT';cleanup='PASS'
    failureDiagnostics=@{package=$packageObservation;source=@{exe=$missingCert};copy=@{}}}
  $failurePath=Join-Path $failureRoot 'evidence'
  $failureExpected=Write-CftEvidence $failurePath $failure $null $null
  Assert-CftEvidence $failurePath $failureExpected
  $decoded=[IO.File]::ReadAllText((Join-Path $failurePath 'receipt.json')) | ConvertFrom-Json -AsHashtable
  if ($failureExpected.Count -ne 2 -or $decoded.status -cne 'FAIL' -or $decoded.error -cne 'CFT_BINARY_CERT' -or
      $decoded.failureDiagnostics.source.exe.signatureStatus -cne 'Valid' -or
      $decoded.failureDiagnostics.source.exe.certificatePresent -ne $false -or
      $decoded.failureDiagnostics.package.sha256 -cne $pin['packageSha256'] -or $decoded.Contains('pin')) { throw 'Fixture failure evidence' }
  $passed.Add('CF-60')
} finally { Remove-CftOwnedRoot $failureRoot }
Assert-CftCopies $validTree $validTree $pin
Assert-CftCleanupResult $false
$positive=Check-Zip @('chrome-win64/chrome.exe','chrome-win64/chrome.dll')
if ($positive.count -ne 2 -or $positive.bytes -ne 2 -or $passed.Count -ne 60) { throw 'Fixture control failed' }
[ordered]@{fixture='synthetic';passed=@($passed.ToArray());count=$passed.Count} | ConvertTo-Json -Compress
