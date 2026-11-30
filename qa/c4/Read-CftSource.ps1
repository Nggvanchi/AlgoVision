Set-StrictMode -Version Latest

$CftFields = @(
  'schema','architecture','layout','version','platform','generation','packageBytes','packageSha256',
  'entryCount','treeBytes','treeSha256','exeSha256','dllSha256','exeSignerSubject',
  'exeSignerThumbprint','dllSignerSubject','dllSignerThumbprint','imageOS','imageVersion'
)

function Read-CftPin([string]$Text) {
  if ($Text.Length -lt 2 -or $Text.Length -gt 8192) { throw 'CFT_PIN_SIZE' }
  $doc = [System.Text.Json.JsonDocument]::Parse($Text, [System.Text.Json.JsonDocumentOptions]::new())
  try {
    if ($doc.RootElement.ValueKind -ne 'Object') { throw 'CFT_PIN_SHAPE' }
    $pin = [Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
    foreach ($field in $doc.RootElement.EnumerateObject()) {
      if ($field.Name -cnotin $CftFields -or $field.Value.ValueKind -ne 'String' -or
          -not $pin.TryAdd($field.Name, $field.Value.GetString())) { throw 'CFT_PIN_FIELD' }
    }
    if ($pin.Count -ne 19) { throw 'CFT_PIN_COUNT' }
    if ($pin['schema'] -cne 'C4-CFT-SOURCE-v2' -or $pin['architecture'] -cne 'x64' -or
        $pin['platform'] -cne 'win64' -or $pin['version'] -cnotmatch '\A[0-9]{1,6}(\.[0-9]{1,6}){3}\z') {
      throw 'CFT_PIN_IDENTITY'
    }
    if ($pin['layout'] -cne 'chrome-win64/chrome.exe|chrome-win64/chrome.dll') { throw 'CFT_PIN_LAYOUT' }
    if ($pin['generation'] -cnotmatch '\A[1-9][0-9]{0,19}\z') { throw 'CFT_PIN_GENERATION' }
    foreach ($bound in @(@('packageBytes',300MB),@('entryCount',10000),@('treeBytes',2GB))) {
      $v = $pin[[string]$bound[0]]
      if ($v -cnotmatch '\A[1-9][0-9]{0,9}\z' -or [long]$v -gt $bound[1]) { throw 'CFT_PIN_BOUND' }
    }
    foreach ($key in 'packageSha256','treeSha256','exeSha256','dllSha256') {
      if ($pin[$key] -cnotmatch '\A[a-f0-9]{64}\z') { throw 'CFT_PIN_HASH' }
    }
    foreach ($prefix in 'exe','dll') {
      if ($pin[$prefix+'SignerThumbprint'] -cnotmatch '\A[a-f0-9]{40}\z' -or
          $pin[$prefix+'SignerSubject'].Length -gt 512 -or
          $pin[$prefix+'SignerSubject'] -notmatch '(?:^|,\s*)O=Google LLC(?:,|$)' -or
          $pin[$prefix+'SignerSubject'] -match '[\x00-\x1f\x7f]') { throw 'CFT_PIN_SIGNER' }
    }
    if ($pin['imageOS'] -cnotmatch '\A[A-Za-z0-9][A-Za-z0-9-]{0,63}\z' -or
        $pin['imageVersion'] -cnotmatch '\A[0-9]{8}\.[0-9]{1,8}\.[0-9]{1,8}\z') { throw 'CFT_PIN_IMAGE' }
    return ,$pin
  } finally { $doc.Dispose() }
}

function Read-CftLocator([string]$Text) {
  if ($Text.Length -lt 2 -or $Text.Length -gt 1024) { throw 'CFT_LOCATOR_SIZE' }
  $doc=[System.Text.Json.JsonDocument]::Parse($Text,[System.Text.Json.JsonDocumentOptions]::new())
  try {
    if ($doc.RootElement.ValueKind -ne 'Object') { throw 'CFT_LOCATOR_SHAPE' }
    $locator=[Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
    foreach ($field in $doc.RootElement.EnumerateObject()) {
      if ($field.Name -cnotin @('version','generation') -or $field.Value.ValueKind -ne 'String' -or
          -not $locator.TryAdd($field.Name,$field.Value.GetString())) { throw 'CFT_LOCATOR_FIELD' }
    }
    if ($locator.Count -ne 2 -or $locator['version'] -cnotmatch '\A[0-9]{1,6}(\.[0-9]{1,6}){3}\z' -or
        $locator['generation'] -cnotmatch '\A[1-9][0-9]{0,19}\z') { throw 'CFT_LOCATOR_IDENTITY' }
    return ,$locator
  } finally { $doc.Dispose() }
}

function Get-CftUrl([string]$Version) {
  if ($Version -cnotmatch '\A[0-9]{1,6}(\.[0-9]{1,6}){3}\z') { throw 'CFT_PIN_IDENTITY' }
  "https://storage.googleapis.com/chrome-for-testing-public/$Version/win64/chrome-win64.zip"
}

function Assert-CftDispatch([string]$Approved,[string]$Workflow,[string]$Event,[string]$CheckedOut) {
  if ($Approved -cnotmatch '\A[a-f0-9]{40}\z' -or $Approved -cne $Workflow -or
      $Approved -cne $Event -or $Approved -cne $CheckedOut) { throw 'CFT_PROVENANCE' }
}

function Assert-CftRunnerArchitecture([string]$Runner,[string]$OS,[string]$Process) {
  if ($Runner -cne 'X64' -or $OS -cne 'X64' -or $Process -cne 'X64') { throw 'CFT_RUNNER_ARCH' }
}

function Assert-CftPlainPath([string]$Path) {
  $item = Get-Item -LiteralPath $Path -Force
  while ($null -ne $item) {
    $item.Refresh()
    if (-not $item.Exists -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'CFT_REPARSE' }
    $item = if ($item -is [IO.FileInfo]) { $item.Directory } else { $item.Parent }
  }
}

function Get-CftHash([string]$Path) {
  Assert-CftPlainPath $Path
  (Get-FileHash -Algorithm SHA256 -LiteralPath $Path).Hash.ToLowerInvariant()
}

function Copy-CftBounded([IO.Stream]$InputStream,[IO.Stream]$OutputStream,[long]$Expected) {
  $buffer = [byte[]]::new(65536)
  [long]$total = 0
  while (($count = $InputStream.Read($buffer,0,$buffer.Length)) -gt 0) {
    $total += $count
    if ($total -gt $Expected) { throw 'CFT_STREAM_LIMIT' }
    $OutputStream.Write($buffer,0,$count)
  }
  if ($total -ne $Expected) { throw 'CFT_STREAM_LENGTH' }
}

function Assert-CftResponse($Response,$Pin,[bool]$Collect=$false) {
  if ([int]$Response.StatusCode -ne 200) { throw 'CFT_HTTP_STATUS' }
  [Collections.Generic.IEnumerable[string]]$generation = $null
  if (-not $Response.Headers.TryGetValues('x-goog-generation',[ref]$generation) -or
      @($generation).Count -ne 1 -or @($generation)[0] -cne $Pin['generation']) { throw 'CFT_HTTP_GENERATION' }
  $length=$Response.Content.Headers.ContentLength
  if ($null -eq $length -or $length -lt 1 -or $length -gt 300MB -or
      $Response.Content.Headers.ContentEncoding.Count -ne 0 -or
      (-not $Collect -and $length -ne [long]$Pin['packageBytes'])) { throw 'CFT_HTTP_LENGTH' }
  if ($Collect) { $Pin['packageBytes']=[string]$length }
}

function Save-CftPackage($Pin,[string]$Path,[bool]$Collect) {
  $handler = [Net.Http.HttpClientHandler]::new()
  $handler.AllowAutoRedirect = $false
  $handler.UseCookies = $false
  $handler.AutomaticDecompression = [Net.DecompressionMethods]::None
  $client = [Net.Http.HttpClient]::new($handler)
  $clock = [Threading.CancellationTokenSource]::new([TimeSpan]::FromMinutes(3))
  try {
    $response = $client.GetAsync((Get-CftUrl $Pin['version'])+'?generation='+$Pin['generation'],
      [Net.Http.HttpCompletionOption]::ResponseHeadersRead,$clock.Token).GetAwaiter().GetResult()
    try {
      Assert-CftResponse $response $Pin $Collect
      $inputStream = $response.Content.ReadAsStream($clock.Token)
      try {
        $file = [IO.File]::Open($Path,'CreateNew','Write','None')
        try {
          $buf = [byte[]]::new(65536)
          [long]$total = 0
          while (($count = $inputStream.ReadAsync($buf,0,$buf.Length,$clock.Token).GetAwaiter().GetResult()) -gt 0) {
            $total += $count
            if ($total -gt [long]$Pin['packageBytes']) { throw 'CFT_STREAM_LIMIT' }
            $file.Write($buf,0,$count)
          }
          if ($total -ne [long]$Pin['packageBytes']) { throw 'CFT_STREAM_LENGTH' }
        } finally { $file.Dispose() }
      } finally { $inputStream.Dispose() }
    } finally { $response.Dispose() }
  } finally { $clock.Dispose(); $client.Dispose() }
  $observed=Get-CftHash $Path
  if ($Collect) { $Pin['packageSha256']=$observed }
  elseif ($observed -cne $Pin['packageSha256']) { throw 'CFT_PACKAGE_HASH' }
}

function Get-CftZipPlan([IO.Compression.ZipArchive]$Archive,[long]$PackageBytes) {
  if ($Archive.Entries.Count -lt 1 -or $Archive.Entries.Count -gt 10000) { throw 'CFT_ZIP_COUNT' }
  $nodes = [Collections.Generic.Dictionary[string,string]]::new([StringComparer]::OrdinalIgnoreCase)
  $seen = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
  $plan = [Collections.Generic.List[object]]::new()
  [long]$bytes = 0
  foreach ($entry in $Archive.Entries) {
    $name = $entry.FullName
    if ($name.Length -gt 220 -or $name -cnotmatch '\Achrome-win64(?:/[A-Za-z0-9_][A-Za-z0-9_. -]*)*/?\z') {
      throw 'CFT_ZIP_PATH'
    }
    $dir = $name.EndsWith('/')
    $parts = $name.TrimEnd('/').Split('/')
    if ($parts.Length -gt 16 -or ($parts.Length -eq 1 -and -not $dir)) { throw 'CFT_ZIP_DEPTH' }
    foreach ($part in $parts) {
      if ($part.EndsWith('.') -or $part.EndsWith(' ') -or
          $part -match '\A(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9]) *(?:\.|\z)') { throw 'CFT_ZIP_RESERVED' }
    }
    $attributes = $entry.ExternalAttributes
    $unixType = ($attributes -shr 16) -band 0xf000
    if (($attributes -band 0x400) -or ($attributes -band 0x10 -and -not $dir) -or
        $unixType -notin @(0,$(if ($dir) { 0x4000 } else { 0x8000 }))) { throw 'CFT_ZIP_LINK' }
    $path = $name.TrimEnd('/')
    if (-not $seen.Add($path)) { throw 'CFT_ZIP_DUPLICATE' }
    for ($i=0; $i -lt $parts.Length; $i++) {
      $node = $parts[0..$i] -join '/'
      $kind = if ($i -lt $parts.Length-1 -or $dir) { 'D' } else { 'F' }
      $record = "$kind/$node"
      if ($nodes.ContainsKey($node) -and $nodes[$node] -cne $record) { throw 'CFT_ZIP_COLLISION' }
      $nodes[$node] = $record
      if ($nodes.Count -gt 10001) { throw 'CFT_TREE_COUNT' }
    }
    $length = $entry.Length
    $compressed = $entry.CompressedLength
    if ($length -lt 0 -or $compressed -lt 0 -or $compressed -gt $PackageBytes -or
        ($dir -and $length -ne 0) -or $length -gt 512MB -or
        $length -gt 250 * [Math]::Max(1L,$compressed)) { throw 'CFT_ZIP_ENTRY_LIMIT' }
    $bytes += $length
    if ($bytes -gt 2GB -or $bytes -gt 250 * $PackageBytes) { throw 'CFT_ZIP_TOTAL_LIMIT' }
    $plan.Add(@{entry=$entry; path=$path; dir=$dir})
  }
  @{ entries=$plan; bytes=$bytes; count=$nodes.Count-1 }
}

# Bound metadata before ZipArchive materializes the central directory.
# CfT uses a single-disk ZIP. ZIP64 and trailing data are outside this profile.
function Get-CftDirectoryCount([IO.Stream]$Stream) {
  if ($Stream.Length -lt 22) { throw 'CFT_ZIP_METADATA' }
  $reader=[IO.BinaryReader]::new($Stream,[Text.Encoding]::UTF8,$true)
  try {
    $eocd=$Stream.Length-22
    $Stream.Position=$eocd
    if ($reader.ReadUInt32() -ne 0x06054b50 -or $reader.ReadUInt16() -ne 0 -or
        $reader.ReadUInt16() -ne 0) { throw 'CFT_ZIP_METADATA' }
    $diskCount=$reader.ReadUInt16()
    $count=$reader.ReadUInt16()
    $size=$reader.ReadUInt32()
    $offset=$reader.ReadUInt32()
    if ($reader.ReadUInt16() -ne 0 -or $count -ne $diskCount -or
        $count -lt 1 -or $count -gt 10000 -or $size -gt 4MB -or [long]$offset+$size -ne $eocd) {
      throw 'CFT_ZIP_METADATA'
    }
    $Stream.Position=$offset
    for ($i=0; $i -lt $count; $i++) {
      $start=$Stream.Position
      if ($eocd-$start -lt 46 -or $reader.ReadUInt32() -ne 0x02014b50) { throw 'CFT_ZIP_METADATA' }
      $Stream.Position=$start+8
      $flags=$reader.ReadUInt16()
      $method=$reader.ReadUInt16()
      if (($flags -band 1) -or $method -notin @(0,8)) { throw 'CFT_ZIP_ENCODING' }
      $Stream.Position=$start+20
      $packed=$reader.ReadUInt32()
      $expanded=$reader.ReadUInt32()
      $name=$reader.ReadUInt16()
      $extra=$reader.ReadUInt16()
      $comment=$reader.ReadUInt16()
      $disk=$reader.ReadUInt16()
      $Stream.Position=$start+42
      $local=$reader.ReadUInt32()
      $end=$start+46+$name+$extra+$comment
      if ($disk -ne 0 -or $packed -eq [uint32]::MaxValue -or $expanded -eq [uint32]::MaxValue -or
          $local -ge $offset -or $name -lt 1 -or $name -gt 220 -or $end -gt $eocd) {
        throw 'CFT_ZIP_METADATA'
      }
      $Stream.Position=$end
    }
    if ($Stream.Position -ne $eocd) { throw 'CFT_ZIP_METADATA' }
    return $count
  } finally { $reader.Dispose() }
}

function Expand-CftPackage([IO.Stream]$Package,[string]$Destination,$Pin,[bool]$Collect) {
  Assert-CftPlainPath (Split-Path -LiteralPath $Destination)
  if (Test-Path -LiteralPath $Destination) { throw 'CFT_DEST_EXISTS' }
  $count=Get-CftDirectoryCount $Package
  $Package.Position=0
  $archive=[IO.Compression.ZipArchive]::new($Package,[IO.Compression.ZipArchiveMode]::Read,$true)
  try {
    if ($archive.Entries.Count -ne $count) { throw 'CFT_ZIP_METADATA' }
    $plan=Get-CftZipPlan $archive ([long]$Pin['packageBytes'])
    if ($Collect) { $Pin['treeBytes']=[string]$plan.bytes; $Pin['entryCount']=[string]$plan.count }
    if ($plan.bytes -ne [long]$Pin['treeBytes'] -or $plan.count -ne [long]$Pin['entryCount']) {
      throw 'CFT_ZIP_PIN_INVENTORY'
    }
    [void][IO.Directory]::CreateDirectory($Destination)
    $prefix=[IO.Path]::GetFullPath($Destination)+[IO.Path]::DirectorySeparatorChar
    foreach ($item in $plan.entries) {
      $path=[IO.Path]::GetFullPath((Join-Path $Destination $item.path))
      if (-not $path.StartsWith($prefix,[StringComparison]::OrdinalIgnoreCase)) { throw 'CFT_ZIP_CONTAINMENT' }
      $parent=if ($item.dir) { $path } else { [IO.Path]::GetDirectoryName($path) }
      [void][IO.Directory]::CreateDirectory($parent)
      Assert-CftPlainPath $parent
      if ($item.dir) { continue }
      $inputStream=$item.entry.Open()
      try {
        $file=[IO.File]::Open($path,'CreateNew','Write','None')
        try { Copy-CftBounded $inputStream $file $item.entry.Length } finally { $file.Dispose() }
      } finally { $inputStream.Dispose() }
    }
  } finally { $archive.Dispose() }
}

function Get-CftTree([string]$Root) {
  Assert-CftPlainPath $Root
  $records=[Collections.Generic.SortedDictionary[string,string]]::new([StringComparer]::Ordinal)
  $dirs=[Collections.Generic.Stack[string]]::new()
  $dirs.Push($Root)
  [long]$bytes=0
  while ($dirs.Count) {
    foreach ($item in Get-ChildItem -LiteralPath ($dirs.Pop()) -Force) {
      Assert-CftPlainPath $item.FullName
      $name=[IO.Path]::GetRelativePath($Root,$item.FullName).Replace('\','/')
      if ($name -match '[\x00-\x1f\x7f]' -or $records.Count -ge 10000) { throw 'CFT_TREE_LIMIT' }
      if ($item.PSIsContainer) { $records.Add($name,'D'); $dirs.Push($item.FullName) }
      else {
        $bytes += $item.Length
        if ($bytes -gt 2GB) { throw 'CFT_TREE_LIMIT' }
        $records.Add($name,(Get-CftHash $item.FullName))
      }
    }
  }
  $text=[Text.StringBuilder]::new("C4-CHROME-TREE-v1`n")
  foreach ($record in $records.GetEnumerator()) {
    $label=if ($record.Value -ceq 'D') { 'D' } else { "F`t$($record.Value)" }
    [void]$text.Append("$label`t$($record.Key)`n")
  }
  $canonical=[Text.UTF8Encoding]::new($false,$true).GetBytes($text.ToString())
  if ($canonical.Length -gt 1MB) { throw 'CFT_TREE_MANIFEST_LIMIT' }
  @{ records=$records; bytes=$bytes; canonical=$canonical; digest=[Convert]::ToHexString(
    [Security.Cryptography.SHA256]::HashData($canonical)).ToLowerInvariant() }
}

function Assert-CftTree($Tree,$Pin) {
  if ($Tree.digest -cne $Pin['treeSha256'] -or $Tree.bytes -ne [long]$Pin['treeBytes'] -or
      $Tree.records.Count -ne [long]$Pin['entryCount']) { throw 'CFT_TREE_PIN' }
  foreach ($prefix in 'exe','dll') {
    $name="chrome.$prefix"
    if (-not $Tree.records.ContainsKey($name) -or $Tree.records[$name] -cne $Pin[$prefix+'Sha256']) {
      throw 'CFT_BINARY_HASH'
    }
  }
}

function Assert-CftSigner($Facts,$Pin,[string]$Prefix) {
  if ($Facts.status -cne 'Valid' -or $Facts.subject -cne $Pin[$Prefix+'SignerSubject'] -or
      $Facts.thumbprint -cne $Pin[$Prefix+'SignerThumbprint'] -or $Facts.version -cne $Pin['version']) {
    throw 'CFT_BINARY_SIGNER_VERSION'
  }
}

function Assert-CftX64([string]$Path) {
  Assert-CftPlainPath $Path
  $stream=[IO.File]::Open($Path,'Open','Read','Read')
  try {
    $reader=[IO.BinaryReader]::new($stream,[Text.Encoding]::UTF8,$true)
    try {
      if ($stream.Length -lt 64 -or $reader.ReadUInt16() -ne 0x5a4d) { throw 'CFT_PE_ARCH' }
      $stream.Position=60
      $pe=$reader.ReadUInt32()
      if ($pe -lt 64 -or [long]$pe+6 -gt $stream.Length) { throw 'CFT_PE_ARCH' }
      $stream.Position=$pe
      if ($reader.ReadUInt32() -ne 0x4550 -or $reader.ReadUInt16() -ne 0x8664) { throw 'CFT_PE_ARCH' }
    } finally { $reader.Dispose() }
  } finally { $stream.Dispose() }
}

# Diagnostic strings are bounded tokens, never raw paths, exception messages or certificate subjects.
function Limit-CftDiagnosticText([string]$Value) {
  if ([string]::IsNullOrEmpty($Value)) { return 'NV' }
  $valueBounded=$Value.Substring(0,[Math]::Min(64,$Value.Length))
  $valueBounded -replace '[^A-Za-z0-9._-]','?'
}

function Assert-CftCertificate($Signature,$Observation) {
  $Observation.signatureStatus=Limit-CftDiagnosticText ([string]$Signature.Status)
  $Observation.certificatePresent=$null -ne $Signature.SignerCertificate
  if ($null -eq $Signature.SignerCertificate) { throw 'CFT_BINARY_CERT' }
}

function Get-CftPackageObservation($Pin) {
  # Called only after Save-CftPackage has verified generation, length and SHA-256.
  @{version=$Pin['version'];generation=$Pin['generation'];bytes=$Pin['packageBytes'];sha256=$Pin['packageSha256']}
}

function Assert-CftBinaries([string]$Root,$Pin,[bool]$Collect,$Diagnostics) {
  foreach ($prefix in 'exe','dll') {
    $path=Join-Path $Root "chrome.$prefix"
    # Hash is from the immediately preceding validated full tree, not a new signature claim.
    $observation=[ordered]@{binary="chrome.$prefix";treeVerifiedSha256=$Pin[$prefix+'Sha256']
      signatureStatus='NV';certificatePresent=$null;productVersion='NV'}
    $Diagnostics[$prefix]=$observation
    Assert-CftX64 $path
    $sig=Get-AuthenticodeSignature -LiteralPath $path
    if ($null -eq $sig.SignerCertificate) {
      # Best-effort metadata only; a version-read error must not mask the certificate rejection.
      try { $observation.productVersion=Limit-CftDiagnosticText ((Get-Item -LiteralPath $path).VersionInfo.ProductVersion) }
      catch { $observation.productVersion='NV' }
    }
    Assert-CftCertificate $sig $observation
    $facts=@{
      status=[string]$sig.Status
      subject=$sig.SignerCertificate.Subject
      thumbprint=$sig.SignerCertificate.Thumbprint.ToLowerInvariant()
      version=(Get-Item -LiteralPath $path).VersionInfo.ProductVersion
    }
    $observation.productVersion=Limit-CftDiagnosticText $facts.version
    if ($Collect) {
      if ($facts.status -cne 'Valid' -or $facts.subject -notmatch '(?:^|,\s*)O=Google LLC(?:,|$)') {
        throw 'CFT_BINARY_SIGNER_VERSION'
      }
      $Pin[$prefix+'SignerSubject']=$facts.subject
      $Pin[$prefix+'SignerThumbprint']=$facts.thumbprint
    }
    Assert-CftSigner $facts $Pin $prefix
    $facts
  }
}

function Copy-CftTree([string]$Source,[string]$Copy,$Tree) {
  Assert-CftPlainPath (Split-Path -LiteralPath $Copy)
  if (Test-Path -LiteralPath $Copy) { throw 'CFT_DEST_EXISTS' }
  [void][IO.Directory]::CreateDirectory($Copy)
  foreach ($entry in $Tree.records.GetEnumerator()) {
    $from=Join-Path $Source $entry.Key
    $to=Join-Path $Copy $entry.Key
    Assert-CftPlainPath $from
    Assert-CftPlainPath (Split-Path -LiteralPath $to)
    if ($entry.Value -ceq 'D') { [void][IO.Directory]::CreateDirectory($to) }
    else { [IO.File]::Copy($from,$to,$false) }
  }
}

function Assert-CftCleanupResult([bool]$Remains) {
  if ($Remains) { throw 'CFT_CLEANUP_REMAINS' }
}

function Remove-CftOwnedRoot([string]$Root) {
  Assert-CftPlainPath $Root
  $pending=[Collections.Generic.Stack[string]]::new()
  $pending.Push($Root)
  $count=0
  while ($pending.Count) {
    foreach ($item in Get-ChildItem -LiteralPath ($pending.Pop()) -Force) {
      Assert-CftPlainPath $item.FullName
      if (++$count -gt 20010) { throw 'CFT_CLEANUP_LIMIT' }
      if ($item.PSIsContainer) { $pending.Push($item.FullName) }
    }
  }
  Remove-Item -LiteralPath $Root -Recurse -Force
  Assert-CftCleanupResult (Test-Path -LiteralPath $Root)
}

function Assert-CftPackage([IO.Stream]$Stream,$Pin) {
  if ($Stream.Length -ne [long]$Pin['packageBytes']) { throw 'CFT_PACKAGE_LENGTH' }
  $Stream.Position=0
  $hash=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($Stream)).ToLowerInvariant()
  if ($hash -cne $Pin['packageSha256']) { throw 'CFT_PACKAGE_HASH' }
}

function Assert-CftCopies($Source,$Copy,$Pin) {
  Assert-CftTree $Source $Pin
  Assert-CftTree $Copy $Pin
}

function ConvertTo-CftReceipt($Receipt) {
  $data=[Text.UTF8Encoding]::new($false).GetBytes(($Receipt | ConvertTo-Json -Depth 6 -Compress)+"`n")
  if ($data.Length -gt 16384) { throw 'CFT_EVIDENCE_LIMIT' }
  return ,$data
}

# Evidence contains metadata only, never the archive or browser binaries.
function Assert-CftEvidence([string]$Directory,$Expected) {
  Assert-CftPlainPath $Directory
  $items=@(Get-ChildItem -LiteralPath $Directory -Force)
  if ($items.Count -ne $Expected.Count) { throw 'CFT_EVIDENCE_FILES' }
  foreach ($item in $items) {
    Assert-CftPlainPath $item.FullName
    if ($item.PSIsContainer -or $item.Name -cnotin @($Expected.Keys)) { throw 'CFT_EVIDENCE_FILES' }
    $limit=if ($item.Name -ceq 'receipt.json') { 16384 } elseif ($item.Name -ceq 'SHA256SUMS') { 1024 } else { 1MB }
    if ($item.Length -gt $limit) { throw 'CFT_EVIDENCE_LIMIT' }
    if ((Get-CftHash $item.FullName) -cne $Expected[$item.Name]) { throw 'CFT_EVIDENCE_HASH' }
  }
}

function Write-CftEvidence([string]$Directory,$Receipt,$Source,$Copy) {
  $payload=[ordered]@{}
  if ($Receipt.status -cin @('CANDIDATE','PASS')) {
    if ($Receipt.cleanup -cne 'PASS') { throw 'CFT_EVIDENCE_CLEANUP' }
    foreach ($tree in @($Source,$Copy)) {
      if ($null -eq $tree -or $tree.canonical -isnot [byte[]] -or
          $tree.canonical.Length -lt 1 -or $tree.canonical.Length -gt 1MB) { throw 'CFT_EVIDENCE_LIMIT' }
      $digest=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($tree.canonical)).ToLowerInvariant()
      if ($digest -cne $tree.digest -or $digest -cne $Receipt.pin['treeSha256']) { throw 'CFT_EVIDENCE_HASH' }
    }
    $payload['source.tsv']=$Source.canonical
    $payload['copy.tsv']=$Copy.canonical
  }
  $payload['receipt.json']=ConvertTo-CftReceipt $Receipt
  $expected=[ordered]@{}
  $sums=[Text.StringBuilder]::new()
  foreach ($name in $payload.Keys) {
    $hash=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([byte[]]$payload[$name])).ToLowerInvariant()
    $expected[$name]=$hash
    [void]$sums.Append("$hash  $name`n")
  }
  $payload['SHA256SUMS']=[Text.Encoding]::ASCII.GetBytes($sums.ToString())
  $expected['SHA256SUMS']=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([byte[]]$payload['SHA256SUMS'])).ToLowerInvariant()
  Assert-CftPlainPath (Split-Path -LiteralPath $Directory)
  if (Test-Path -LiteralPath $Directory) { throw 'CFT_DEST_EXISTS' }
  [void][IO.Directory]::CreateDirectory($Directory)
  Assert-CftPlainPath $Directory
  foreach ($name in $payload.Keys) {
    $data=[byte[]]$payload[$name]
    $file=[IO.File]::Open((Join-Path $Directory $name),'CreateNew','Write','None')
    try { $file.Write($data,0,$data.Length) } finally { $file.Dispose() }
  }
  Assert-CftEvidence $Directory $expected
  return ,$expected
}

function Invoke-CftSource([string]$Mode,[string]$PinText,[string]$LocatorText,[string]$RunnerTemp,[string]$Evidence,
                         [string]$ApprovedSha,[string]$WorkflowSha,[string]$EventSha,[string]$CheckoutSha,[string]$CheckoutTree) {
  $ErrorActionPreference='Stop'
  Assert-CftPlainPath $RunnerTemp
  $root=Join-Path $RunnerTemp ('cft-qual-'+[guid]::NewGuid().ToString('N'))
  $owned=$false
  $sourceAfter=$null
  $copyAfter=$null
  $diagnostics=[ordered]@{imageOS=(Limit-CftDiagnosticText $env:ImageOS)
    imageVersion=(Limit-CftDiagnosticText $env:ImageVersion)
    powerShellVersion=(Limit-CftDiagnosticText ([string]$PSVersionTable.PSVersion))
    requested=$null;package=$null;source=[ordered]@{};copy=[ordered]@{}}
  $receipt=[ordered]@{ schema='C4-CFT-RECEIPT-v2'; mode=$Mode; status='FAIL'; stage='pin'; cleanup='NV'
    run=$env:GITHUB_RUN_ID; approvedSha=$ApprovedSha; workflowSha=$WorkflowSha; eventSha=$EventSha; checkoutSha=$CheckoutSha
    checkoutTree=$CheckoutTree; browserLaunched=$false }
  try {
    Assert-CftDispatch $ApprovedSha $WorkflowSha $EventSha $CheckoutSha
    if ($CheckoutTree -cnotmatch '\A[a-f0-9]{40}\z') { throw 'CFT_PROVENANCE' }
    if ($env:RUNNER_OS -cne 'Windows' -or $env:RUNNER_ENVIRONMENT -cne 'github-hosted') { throw 'CFT_RUNNER_PIN' }
    $receipt.runnerArchitecture=@{ runner=$env:RUNNER_ARCH
      os=[string][Runtime.InteropServices.RuntimeInformation]::OSArchitecture
      process=[string][Runtime.InteropServices.RuntimeInformation]::ProcessArchitecture }
    Assert-CftRunnerArchitecture $receipt.runnerArchitecture.runner $receipt.runnerArchitecture.os $receipt.runnerArchitecture.process
    $collect=$Mode -ceq 'cft-candidate'
    if ($collect -and [string]::IsNullOrEmpty($PinText)) {
      $locator=Read-CftLocator $LocatorText
      $pin=[ordered]@{
        schema='C4-CFT-SOURCE-v2'; architecture='x64'; layout='chrome-win64/chrome.exe|chrome-win64/chrome.dll'
        version=$locator['version']; platform='win64'; generation=$locator['generation']
        imageOS=$env:ImageOS; imageVersion=$env:ImageVersion
      }
      if ($pin.imageOS -cnotmatch '\A[A-Za-z0-9][A-Za-z0-9-]{0,63}\z' -or
          $pin.imageVersion -cnotmatch '\A[0-9]{8}\.[0-9]{1,8}\.[0-9]{1,8}\z') { throw 'CFT_RUNNER_PIN' }
    } elseif ($Mode -ceq 'cft-qualification' -and [string]::IsNullOrEmpty($LocatorText)) {
      $pin=Read-CftPin $PinText
      if ($env:ImageOS -cne $pin['imageOS'] -or $env:ImageVersion -cne $pin['imageVersion']) { throw 'CFT_RUNNER_PIN' }
      $receipt.approvedPinSha256=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData(
        [Text.Encoding]::UTF8.GetBytes($PinText))).ToLowerInvariant()
    } else { throw 'CFT_MODE' }
    $diagnostics.requested=@{version=$pin['version'];generation=$pin['generation']}
    if (Test-Path -LiteralPath $root) { throw 'CFT_DEST_EXISTS' }
    [void][IO.Directory]::CreateDirectory($root)
    $owned=$true
    $receipt.stage='package'
    $package=Join-Path $root 'chrome.zip'
    Save-CftPackage $pin $package $collect
    $diagnostics.package=Get-CftPackageObservation $pin
    $receipt.stage='extraction'
    $stream=[IO.File]::Open($package,'Open','Read','Read')
    try {
      Assert-CftPackage $stream $pin
      Expand-CftPackage $stream (Join-Path $root 'source') $pin $collect
    } finally { $stream.Dispose() }
    $receipt.stage='source-signature'
    $source=Join-Path $root 'source/chrome-win64'
    $copy=Join-Path $root 'copy'
    $tree=Get-CftTree $source
    if ($collect) {
      foreach ($prefix in 'exe','dll') {
        if (-not $tree.records.ContainsKey("chrome.$prefix")) { throw 'CFT_BINARY_HASH' }
        $pin[$prefix+'Sha256']=$tree.records["chrome.$prefix"]
      }
      $pin['treeSha256']=$tree.digest
    }
    Assert-CftTree $tree $pin
    $sourceSignatures=@(Assert-CftBinaries $source $pin $collect $diagnostics.source)
    if ($collect) { $pin=Read-CftPin ($pin | ConvertTo-Json -Compress) }
    $receipt.stage='copy-integrity'
    Copy-CftTree $source $copy $tree
    Assert-CftTree (Get-CftTree $copy) $pin
    $copySignatures=@(Assert-CftBinaries $copy $pin $false $diagnostics.copy)
    $sourceAfter=Get-CftTree $source
    $copyAfter=Get-CftTree $copy
    Assert-CftCopies $sourceAfter $copyAfter $pin
    $receipt.sourceUrl=Get-CftUrl $pin['version']
    $receipt.pin=$pin
    $receipt.sourceTree=@{digest=$sourceAfter.digest;entries=$sourceAfter.records.Count;bytes=$sourceAfter.bytes}
    $receipt.copyTree=@{digest=$copyAfter.digest;entries=$copyAfter.records.Count;bytes=$copyAfter.bytes}
    $receipt.sourceSignatures=$sourceSignatures
    $receipt.copySignatures=$copySignatures
    $receipt.stage=if ($collect) { 'observed' } else { 'qualified' }
    $receipt.status=if ($collect) { 'CANDIDATE' } else { 'PASS' }
  } catch {
    $receipt.error=if ($_.Exception.Message -cmatch '\ACFT_[A-Z_]+\z') { $_.Exception.Message } else { 'CFT_INTERNAL' }
  } finally {
    try {
      if ($owned) {
        Remove-CftOwnedRoot $root
      }
      $receipt.cleanup='PASS'
    } catch { $receipt.cleanup='FAIL'; $receipt.status='FAIL' }
    if ($receipt.status -ceq 'FAIL') { $receipt.failureDiagnostics=$diagnostics }
    $null=Write-CftEvidence $Evidence $receipt $sourceAfter $copyAfter
  }
  if ($receipt.status -cnotin @('PASS','CANDIDATE')) { throw 'CfT source verification failed; see bounded receipt' }
}
