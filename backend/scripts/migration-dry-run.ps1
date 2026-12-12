$ErrorActionPreference = 'Stop'

$mongoSecure = $null
$pgSecure = $null
$previousMongo = $env:MONGO_URI
$previousPostgres = $env:DATABASE_URL

try {
    $mongoSecure = Read-Host 'Paste current MONGO_URI (input is hidden)' -AsSecureString
    $pgSecure = Read-Host 'Paste NEW External PostgreSQL URL (input is hidden)' -AsSecureString

    $mongoUri = [System.Net.NetworkCredential]::new('', $mongoSecure).Password.Trim()
    $postgresUrl = [System.Net.NetworkCredential]::new('', $pgSecure).Password.Trim()

    if ($mongoUri -notmatch '^mongodb(\+srv)?://') {
        throw 'MONGO_URI format is invalid. Nothing was changed.'
    }
    if ($postgresUrl -notmatch '^postgres(ql)?://') {
        throw 'DATABASE_URL format is invalid. Nothing was changed.'
    }

    if ($postgresUrl -match '[?&]sslmode=') {
        $postgresUrl = [regex]::Replace($postgresUrl, '([?&])sslmode=[^&]*', '$1sslmode=verify-full')
    } else {
        $separator = if ($postgresUrl.Contains('?')) { '&' } else { '?' }
        $postgresUrl += "${separator}sslmode=verify-full"
    }

    $env:MONGO_URI = $mongoUri
    $env:DATABASE_URL = $postgresUrl

    $projectRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
    Push-Location $projectRoot
    try {
        npm run migration:dry-run -w backend
        if ($LASTEXITCODE -ne 0) {
            throw "Migration dry-run exited with code $LASTEXITCODE. Read the report; no database rows were modified."
        }
    }
    finally {
        Pop-Location
    }
}
finally {
    if ($null -ne $previousMongo) { $env:MONGO_URI = $previousMongo } else { Remove-Item Env:MONGO_URI -ErrorAction SilentlyContinue }
    if ($null -ne $previousPostgres) { $env:DATABASE_URL = $previousPostgres } else { Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue }
    $mongoUri = $null
    $postgresUrl = $null
    if ($mongoSecure) { $mongoSecure.Dispose() }
    if ($pgSecure) { $pgSecure.Dispose() }
    Remove-Variable mongoSecure,pgSecure,mongoUri,postgresUrl -ErrorAction SilentlyContinue
}
