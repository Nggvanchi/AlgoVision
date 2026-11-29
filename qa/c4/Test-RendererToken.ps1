param(
  [int]$BrokerId,
  [string]$RendererIds
)
$ErrorActionPreference = 'Stop'
$exe = $env:C4_BROWSER_EXE
$root = Split-Path (Split-Path $exe -Parent) -Parent
$processes = @(Get-CimInstance Win32_Process)
$byId = @{}
foreach ($item in $processes) { $byId[[int]$item.ProcessId] = $item }

function Read-Identity($item) {
  return @{
    pid = [int]$item.ProcessId; parent = [int]$item.ParentProcessId
    created = $item.CreationDate.ToUniversalTime().ToString('o')
    executable = $item.ExecutablePath; name = $item.Name
  }
}
$inventory = @($processes | Where-Object {
  $_.Name -match '^(chrome|chrome_crashpad_handler)\.exe$' -or
  ($_.ExecutablePath -and $_.ExecutablePath.StartsWith("$root\", [StringComparison]::OrdinalIgnoreCase))
} | ForEach-Object { Read-Identity $_ })
if ($inventory.Count -gt 128) { throw 'Inventory limit exceeded' }
if (-not $BrokerId) {
  ConvertTo-Json -InputObject $inventory -Depth 4 -Compress
  exit
}

Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
public static class C4Token {
    [DllImport("kernel32.dll", SetLastError=true)]
    static extern IntPtr OpenProcess(uint access, bool inherit, int pid);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
    [DllImport("advapi32.dll", SetLastError=true)]
    static extern bool OpenProcessToken(IntPtr process, uint access, out IntPtr token);
    [DllImport("advapi32.dll", SetLastError=true)]
    static extern bool GetTokenInformation(IntPtr token, int kind, IntPtr buffer, int length, out int required);
    [DllImport("advapi32.dll")] static extern bool IsTokenRestricted(IntPtr token);
    [DllImport("advapi32.dll")] static extern IntPtr GetSidSubAuthorityCount(IntPtr sid);
    [DllImport("advapi32.dll")] static extern IntPtr GetSidSubAuthority(IntPtr sid, uint index);
    static int Query(IntPtr token, int kind) {
        GetTokenInformation(token, kind, IntPtr.Zero, 0, out int size);
        if (size <= 0) throw new Win32Exception();
        IntPtr buffer = Marshal.AllocHGlobal(size);
        try {
            if (!GetTokenInformation(token, kind, buffer, size, out _)) throw new Win32Exception();
            if (kind != 25) return Marshal.ReadInt32(buffer);
            IntPtr sid = Marshal.ReadIntPtr(buffer);
            byte count = Marshal.ReadByte(GetSidSubAuthorityCount(sid));
            if (count == 0) throw new InvalidOperationException("Invalid integrity SID");
            return Marshal.ReadInt32(GetSidSubAuthority(sid, (uint)(count - 1)));
        } finally { Marshal.FreeHGlobal(buffer); }
    }
    public static int[] Read(int pid) {
        IntPtr process = OpenProcess(0x1000, false, pid);
        if (process == IntPtr.Zero) throw new Win32Exception();
        try {
            if (!OpenProcessToken(process, 8, out IntPtr token)) throw new Win32Exception();
            try {
                return new[] { Query(token,25), Query(token,20), IsTokenRestricted(token) ? 1 : 0, Query(token,29) };
            } finally { CloseHandle(token); }
        } finally { CloseHandle(process); }
    }
}
'@

function Read-Token([int]$processId) {
  $item = $byId[$processId]
  if (-not $item -or $item.ExecutablePath -ine $exe -or -not $item.CommandLine -or
      $item.CommandLine -match '(?i)--(?:no-sandbox|disable-sandbox|disable-seccomp-filter-sandbox)(?=[\s="]|$)') {
    throw 'Browser process identity or sandbox flag rejected'
  }
  $token = [C4Token]::Read($processId)
  $current = Get-CimInstance Win32_Process -Filter "ProcessId=$processId"
  if (-not $current -or $current.CreationDate -ne $item.CreationDate -or $current.ExecutablePath -ine $exe) {
    throw 'Process identity changed during token read'
  }
  $entry = Read-Identity $item
  $entry.integrity = $token[0]
  $entry.elevated = [bool]$token[1]
  $entry.restricted = [bool]$token[2]
  $entry.appContainer = [bool]$token[3]
  return $entry
}

$profile = [regex]::Escape($env:C4_PROFILE)
$pattern = '(?:^|\s)(?:"--user-data-dir=' + $profile + '"|--user-data-dir="' + $profile +
  '"|--user-data-dir=' + $profile + ')(?:\s|$)'
$broker = Read-Token $BrokerId
if ($byId[$BrokerId].CommandLine -notmatch $pattern) {
  throw 'Broker profile rejected'
}
$renderers = @(
  foreach ($rendererId in ($RendererIds -split ',')) {
    $entry = Read-Token $rendererId
    $current = $byId[[int]$rendererId]
    if ($current.CommandLine -notmatch '(?:^|\s)--type=renderer(?:\s|$)') {
      throw 'Renderer flag missing'
    }
    $ancestry = @()
    for ($i = 0; $i -lt 8 -and $current.ProcessId -ne $BrokerId; $i++) {
      $parentItem = $byId[[int]$current.ParentProcessId]
      if (-not $parentItem -or $parentItem.CreationDate -gt $current.CreationDate -or
          $parentItem.ExecutablePath -ine $exe) { throw 'Renderer ancestry rejected' }
      $ancestry += Read-Identity $parentItem
      $current = $parentItem
    }
    if ($current.ProcessId -ne $BrokerId) { throw 'Renderer broker mismatch' }
    $entry.ancestry = $ancestry
    $entry
  }
)
@{ broker = $broker; renderers = $renderers; inventory = $inventory } |
  ConvertTo-Json -Depth 8 -Compress
