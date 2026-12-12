[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$backendDir = Split-Path -Parent $PSScriptRoot
$projectRoot = Split-Path -Parent $backendDir
$mongoSecure = $null
$pgSecure = $null
$oldMongo = $env:MONGO_URI
$oldPostgres = $env:DATABASE_URL

try {
    Push-Location $projectRoot
    Write-Host 'MistakeDNA v1.9.0 — controlled test copy to PostgreSQL' -ForegroundColor Cyan
    Write-Host 'MongoDB is read-only. Only the empty PostgreSQL target can receive rows.' -ForegroundColor Yellow

    $mongoSecure = Read-Host 'Enter MONGO_URI (hidden)' -AsSecureString
    $pgSecure = Read-Host 'Enter NEW PostgreSQL External Database URL (hidden)' -AsSecureString

    $env:MONGO_URI = [System.Net.NetworkCredential]::new('', $mongoSecure).Password.Trim()
    $env:DATABASE_URL = [System.Net.NetworkCredential]::new('', $pgSecure).Password.Trim()

    if ($env:MONGO_URI -notmatch '^mongodb(\+srv)?://') { throw 'MONGO_URI format is invalid.' }
    if ($env:DATABASE_URL -notmatch '^postgres(ql)?://') { throw 'DATABASE_URL format is invalid.' }

    Write-Host ''
    Write-Host 'The runner will only write to database mistakedna_postgres.' -ForegroundColor Yellow
    Write-Host 'It aborts unless all expected PostgreSQL tables are empty and MongoDB counts still match the approved audit.' -ForegroundColor Yellow
    Write-Host 'No production cutover will be performed.' -ForegroundColor Yellow
    Write-Host ''

    & node '.\backend\scripts\migration-copy.js'
    $nodeExit = $LASTEXITCODE
    if ($nodeExit -ne 0) { throw "Migration runner exited with code $nodeExit." }
}
finally {
    if ($null -ne $oldMongo) { $env:MONGO_URI = $oldMongo } else { Remove-Item Env:MONGO_URI -ErrorAction SilentlyContinue }
    if ($null -ne $oldPostgres) { $env:DATABASE_URL = $oldPostgres } else { Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue }
    if ($mongoSecure) { $mongoSecure.Dispose() }
    if ($pgSecure) { $pgSecure.Dispose() }
    if ((Get-Location).Path -eq $projectRoot) { Pop-Location }
}
