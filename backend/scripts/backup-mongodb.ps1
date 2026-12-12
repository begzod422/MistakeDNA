[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'

Write-Host 'MistakeDNA MongoDB logical backup' -ForegroundColor Cyan
Write-Host 'This creates a local compressed archive. It does not modify MongoDB.'

$mongodumpCommand = Get-Command mongodump -ErrorAction SilentlyContinue
$mongodumpPath = if ($mongodumpCommand) { $mongodumpCommand.Source } else { $null }

if (-not $mongodumpPath) {
    # Also find the common per-user ZIP extraction used by the setup guide.
    $searchRoots = @(
        (Join-Path $env:USERPROFILE 'Downloads\mongodb-tools'),
        (Join-Path $env:ProgramFiles 'MongoDB\Tools')
    ) | Where-Object { $_ -and (Test-Path -LiteralPath $_) }

    foreach ($root in $searchRoots) {
        $candidate = Get-ChildItem -LiteralPath $root -Filter 'mongodump.exe' -File -Recurse -ErrorAction SilentlyContinue |
            Sort-Object FullName -Descending |
            Select-Object -First 1
        if ($candidate) { $mongodumpPath = $candidate.FullName; break }
    }
}

if (-not $mongodumpPath) {
    throw 'mongodump was not found. Install MongoDB Database Tools or add its bin folder to PATH.'
}

$databaseName = Read-Host 'Database name shown in MongoDB Atlas (not username/password)'
if ([string]::IsNullOrWhiteSpace($databaseName) -or $databaseName -notmatch '^[A-Za-z0-9_.-]+$') {
    throw 'Database name is empty or contains unsupported characters.'
}

$mongoSecure = Read-Host 'Paste the current MONGO_URI (input is hidden)' -AsSecureString
if (-not $mongoSecure) { throw 'MONGO_URI was not provided.' }

$mongoUri = $null
$tempDir = $null
$configPath = $null
try {
    $mongoUri = [System.Net.NetworkCredential]::new('', $mongoSecure).Password.Trim()
    if ($mongoUri -notmatch '^mongodb(\+srv)?://') {
        throw 'The supplied value is not a MongoDB URI.'
    }

    $backupRoot = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'MistakeDNA-Backups'
    New-Item -ItemType Directory -Force -Path $backupRoot | Out-Null
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
    $archivePath = Join-Path $backupRoot "MistakeDNA-$databaseName-$stamp.archive.gz"
    $manifestPath = Join-Path $backupRoot "MistakeDNA-$databaseName-$stamp.manifest.json"

    # Keep the URI out of the mongodump process command line. mongodump supports
    # a YAML config file for sensitive URI values. Restrict the temporary folder
    # to the current Windows user and SYSTEM, then remove it in finally.
    $tempDir = Join-Path ([IO.Path]::GetTempPath()) ('mdna-mongodump-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $tempDir | Out-Null

    $currentSid = [Security.Principal.WindowsIdentity]::GetCurrent().User
    $systemSid = New-Object Security.Principal.SecurityIdentifier('S-1-5-18')
    $directoryAcl = New-Object Security.AccessControl.DirectorySecurity
    $directoryAcl.SetAccessRuleProtection($true, $false)
    $directoryAcl.SetOwner($currentSid)
    $inheritance = [System.Security.AccessControl.InheritanceFlags]::ContainerInherit -bor [System.Security.AccessControl.InheritanceFlags]::ObjectInherit
    $directoryAcl.AddAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new($currentSid, [System.Security.AccessControl.FileSystemRights]::FullControl, $inheritance, [System.Security.AccessControl.PropagationFlags]::None, [System.Security.AccessControl.AccessControlType]::Allow))
    $directoryAcl.AddAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new($systemSid, [System.Security.AccessControl.FileSystemRights]::FullControl, $inheritance, [System.Security.AccessControl.PropagationFlags]::None, [System.Security.AccessControl.AccessControlType]::Allow))
    Set-Acl -LiteralPath $tempDir -AclObject $directoryAcl

    $configPath = Join-Path $tempDir 'mongodump-config.yaml'
    $quotedUri = ConvertTo-Json -InputObject $mongoUri -Compress
    [IO.File]::WriteAllText($configPath, "uri: $quotedUri`n", (New-Object Text.UTF8Encoding($false)))

    $fileAcl = New-Object Security.AccessControl.FileSecurity
    $fileAcl.SetAccessRuleProtection($true, $false)
    $fileAcl.SetOwner($currentSid)
    $fileAcl.AddAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new($currentSid, [System.Security.AccessControl.FileSystemRights]::FullControl, [System.Security.AccessControl.AccessControlType]::Allow))
    $fileAcl.AddAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new($systemSid, [System.Security.AccessControl.FileSystemRights]::FullControl, [System.Security.AccessControl.AccessControlType]::Allow))
    Set-Acl -LiteralPath $configPath -AclObject $fileAcl

    Write-Host "Starting read-only dump for database '$databaseName'..."
    $dumpOutput = & $mongodumpPath --config=$configPath --db=$databaseName --archive=$archivePath --gzip --quiet 2>&1
    $exitCode = $LASTEXITCODE
    foreach ($line in $dumpOutput) {
        $safeLine = [string]$line -replace '(?i)mongodb(\+srv)?://[^\s]+', '[redacted]'
        if ($safeLine) { Write-Host $safeLine }
    }
    if ($exitCode -ne 0) {
        throw "mongodump failed with exit code $exitCode. No MongoDB records were modified."
    }
    if (-not (Test-Path -LiteralPath $archivePath) -or (Get-Item -LiteralPath $archivePath).Length -le 0) {
        throw 'Backup archive was not created or is empty.'
    }

    $hash = (Get-FileHash -LiteralPath $archivePath -Algorithm SHA256).Hash
    $info = Get-Item -LiteralPath $archivePath
    $manifest = [ordered]@{
        product = 'MistakeDNA'
        backupType = 'MongoDB mongodump archive (gzip)'
        database = $databaseName
        createdAt = (Get-Date).ToUniversalTime().ToString('o')
        archiveFile = $info.Name
        sizeBytes = $info.Length
        sha256 = $hash
        note = 'Contains database records. Keep private. Do not commit to Git or upload to public storage.'
    }
    $manifest | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $manifestPath -Encoding UTF8

    Write-Host ''
    Write-Host '✅ MongoDB backup created.' -ForegroundColor Green
    Write-Host "Archive: $archivePath"
    Write-Host "Manifest: $manifestPath"
    Write-Host "Size: $($info.Length) bytes"
    Write-Host "SHA256: $hash"
    Write-Host 'The archive contains private user data. Do not send it in chat or commit it to Git.' -ForegroundColor Yellow
}
finally {
    if ($configPath -and (Test-Path -LiteralPath $configPath)) {
        Remove-Item -LiteralPath $configPath -Force -ErrorAction SilentlyContinue
    }
    if ($tempDir -and (Test-Path -LiteralPath $tempDir)) {
        Remove-Item -LiteralPath $tempDir -Recurse -Force -ErrorAction SilentlyContinue
    }
    $mongoUri = $null
    if ($mongoSecure) { $mongoSecure.Dispose() }
}
