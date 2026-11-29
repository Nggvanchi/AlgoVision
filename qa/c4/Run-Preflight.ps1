$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$root = Join-Path $env:RUNNER_TEMP ("c4-browser-" + [guid]::NewGuid().ToString('N'))
$browser = Join-Path $root 'browser'
$generation = '1794440813766545'
$length = 217364368
$gcsCrc32c = 'crc32c=1kUKCQ=='
$gcsMd5 = 'md5=/D0bAnch4OXv43Ig5iwAQg=='
$zip = Join-Path $root 'browser.zip'
$version = '159.0.8154.6'
$url = "https://storage.googleapis.com/chrome-for-testing-public/$version/win64/chrome-win64.zip"
$env:C4_BROWSER_EXE = Join-Path $browser 'chrome-win64\chrome.exe'
$env:C4_ROOT = $root
$env:C4_BROWSER_VERSION = $version
$evidence = $env:C4_EVIDENCE
$helper = Join-Path $PSScriptRoot 'Test-RendererToken.ps1'
$runner = @{ status = 'FAIL'; stage = 'runner'; os = [Environment]::OSVersion.VersionString }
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
try {
  $runner.node = & node --version
  $runner.image = $env:ImageVersion
  if ($env:RUNNER_OS -cne 'Windows' -or $env:RUNNER_ENVIRONMENT -cne 'github-hosted' -or
      $runner.node -cne 'v24.22.3') { throw 'Runner or Node pin rejected' }
  $before = @(Read-Inventory)
  $runner.before = $before
  $runner.stage = 'npm-integrity'
  New-Item -ItemType Directory -Path $root | Out-Null
  foreach ($name in 'package.json','package-lock.json','preflight.mjs','Test-RendererToken.ps1') {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination $root
  }
  Push-Location $root
  try {
    $lock = Get-Content -Raw package-lock.json | ConvertFrom-Json -AsHashtable
    $pin = $lock.packages['node_modules/playwright-core']
    $registry = Invoke-RestMethod -Uri 'https://registry.npmjs.org/playwright-core/1.65.1' -MaximumRedirection 0 -TimeoutSec 20
    if ($pin.version -cne '1.65.1' -or $registry.version -cne $pin.version -or
        $registry.dist.integrity -cne $pin.integrity -or $registry.dist.tarball -cne $pin.resolved) {
      throw 'npm registry and lock integrity mismatch'
    }
    & npm ci --ignore-scripts --no-audit --no-fund --registry=https://registry.npmjs.org --cache (Join-Path $root 'npm-cache')
    if ($LASTEXITCODE -ne 0) { throw 'npm ci integrity/install failed' }
    $runner.npmIntegrity = $pin.integrity
    $runner.stage = 'browser-catalog'
    $manifest = Get-Content -Raw node_modules/playwright-core/browsers.json | ConvertFrom-Json
    $chromium = @($manifest.browsers | Where-Object name -ceq 'chromium')
    $catalog = Invoke-RestMethod -Uri "https://googlechromelabs.github.io/chrome-for-testing/$version.json" -MaximumRedirection 0 -TimeoutSec 20
    $windows = @($catalog.downloads.chrome | Where-Object platform -ceq 'win64')
    if ($chromium.Count -ne 1 -or $chromium[0].revision -cne '1255' -or
        $chromium[0].browserVersion -cne $version -or $catalog.version -cne $version -or
        $catalog.revision -cne '1739869' -or $windows.Count -ne 1 -or $windows[0].url -cne $url) {
      throw 'Independent browser catalog mismatch'
    }
    $runner.stage = 'browser-zip-integrity'
    $objectUrl = "${url}?generation=$generation"
    $download = Invoke-WebRequest -Method Head -Uri $objectUrl -MaximumRedirection 0 -TimeoutSec 20
    $hashHeaders = @($download.Headers['x-goog-hash'] | ForEach-Object { $_ -split ',\s*' })
    $runner.gcs = @{
      generation = @($download.Headers['x-goog-generation'])[0]
      size = [long](@($download.Headers['x-goog-stored-content-length'])[0])
      checksums = $hashHeaders
    }
    if ($runner.gcs.generation -cne $generation -or $runner.gcs.size -ne $length -or
        $gcsCrc32c -cnotin $hashHeaders -or $gcsMd5 -cnotin $hashHeaders) {
      throw 'GCS object metadata mismatch'
    }
    Invoke-WebRequest -Uri $objectUrl -MaximumRedirection 0 -TimeoutSec 90 -OutFile $zip
    if ((Get-Item -LiteralPath $zip).Length -ne $length -or
        (Get-FileHash -LiteralPath $zip -Algorithm MD5).Hash -cne 'FC3D1B027721E0E5EFE37220E62C0042') {
      throw 'GCS object byte count or MD5 mismatch'
    }
    $runner.browserZipSha256 = (Get-FileHash -LiteralPath $zip).Hash.ToLowerInvariant()
    if ($runner.browserZipSha256 -cne $env:BROWSER_ZIP_SHA256) { throw 'Browser ZIP digest mismatch' }
    $runner.stage = 'browser-publisher'
    Expand-Archive -LiteralPath $zip -DestinationPath $browser
    $runner.browserExeSha256 = (Get-FileHash -LiteralPath $env:C4_BROWSER_EXE).Hash.ToLowerInvariant()
    $publisher = @{
      status = $null; statusMessage = $null; subject = $null; issuer = $null
      thumbprint = $null; productVersion = $null
    }
    $runner.publisher = $publisher
    $versionInfo = (Get-Item -LiteralPath $env:C4_BROWSER_EXE).VersionInfo
    if ($null -ne $versionInfo) { $publisher.productVersion = $versionInfo.ProductVersion }
    $signature = Get-AuthenticodeSignature -LiteralPath $env:C4_BROWSER_EXE
    if ($null -ne $signature) {
      if ($null -ne $signature.Status) { $publisher.status = [string]$signature.Status }
      $publisher.statusMessage = $signature.StatusMessage
      $certificate = $signature.SignerCertificate
      if ($null -ne $certificate) {
        $publisher.subject = $certificate.Subject
        $publisher.issuer = $certificate.Issuer
        $publisher.thumbprint = $certificate.Thumbprint
      }
    }

    $publisher.predicates = Get-PublisherPredicates $publisher.status $publisher.subject $publisher.productVersion $version
    $controlSubject = 'CN=Synthetic Control, O=Google LLC, C=US'
    $publisher.negativeControls = @{
      invalidSignature = Test-PublisherRejected (Get-PublisherPredicates 'HashMismatch' $controlSubject $version $version) 'signatureStatus'
      wrongSigner = Test-PublisherRejected (Get-PublisherPredicates 'Valid' 'CN=Synthetic Control, O=Other Publisher' $version $version) 'signerSubject'
      wrongVersion = Test-PublisherRejected (Get-PublisherPredicates 'Valid' $controlSubject '0.0.0.0' $version) 'productVersion'
      missingCertificate = Test-PublisherRejected (Get-PublisherPredicates 'Valid' $null $version $version) 'signerSubject'
    }
    if ($publisher.negativeControls.Values -contains $false) { throw 'Publisher negative control failed' }
    if ($publisher.predicates.Values -contains $false) { throw 'Browser Authenticode signer or version rejected' }
    $runner.signerThumbprint = $publisher.thumbprint
    $runner.browser = @{ version = $version; playwrightRevision = '1255'; googleRevision = '1739869' }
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
