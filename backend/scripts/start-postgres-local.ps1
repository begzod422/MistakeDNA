$ErrorActionPreference = 'Stop'

Write-Host 'MistakeDNA local PostgreSQL test launcher' -ForegroundColor Cyan
Write-Host 'Uses the copied Render PostgreSQL dataset. MongoDB remains untouched.'
Write-Host 'Startup seeding and Telegram background jobs will be disabled for this session.'

$requiredScript = Join-Path $PSScriptRoot '..\src\server.js'
if (-not (Test-Path $requiredScript)) {
    throw 'Backend source not found. Run this script from the installed MistakeDNA project.'
}

$secure = $null
$plain = $null
$keys = @(
    'STORAGE_DRIVER', 'DATABASE_URL', 'MONGO_URI', 'SKIP_STARTUP_SEED',
    'SEED_DEMO', 'TELEGRAM_BOT_TOKEN', 'TELEGRAM_SUPPORT_ADMIN_CHAT_ID',
    'PORT', 'NODE_ENV', 'FRONTEND_URL'
)
$previous = @{}
foreach ($key in $keys) {
    $item = Get-Item -Path "Env:$key" -ErrorAction SilentlyContinue
    $previous[$key] = if ($null -eq $item) { $null } else { $item.Value }
}

try {
    $secure = Read-Host 'Paste the NEW Render PostgreSQL External Database URL (hidden)' -AsSecureString
    $plain = [System.Net.NetworkCredential]::new('', $secure).Password.Trim()

    if ($plain -notmatch '^postgres(ql)?://') {
        throw 'The supplied value is not a PostgreSQL connection URL.'
    }

    # Match the current pg-connection-string TLS behavior explicitly and avoid ambiguity.
    $parsed = [System.UriBuilder]::new($plain)
    if ([string]::IsNullOrWhiteSpace($parsed.Query)) {
        $parsed.Query = 'sslmode=verify-full'
    } else {
        $query = $parsed.Query.TrimStart('?')
        if ($query -match '(?i)(^|&)sslmode=') {
            $query = [regex]::Replace($query, '(?i)(^|&)sslmode=[^&]*', '$1sslmode=verify-full')
        } else {
            $query += '&sslmode=verify-full'
        }
        $parsed.Query = $query
    }

    $env:STORAGE_DRIVER = 'postgres'
    $env:DATABASE_URL = $parsed.Uri.AbsoluteUri
    $env:MONGO_URI = ''
    $env:SKIP_STARTUP_SEED = 'true'
    $env:SEED_DEMO = 'false'
    $env:TELEGRAM_BOT_TOKEN = ''
    $env:TELEGRAM_SUPPORT_ADMIN_CHAT_ID = ''
    $env:PORT = '4000'
    $env:NODE_ENV = 'development'
    $env:FRONTEND_URL = 'http://localhost:3000'

    Write-Host ''
    Write-Host 'Starting backend in PostgreSQL mode.' -ForegroundColor Green
    Write-Host 'Expected health response: {"ok":true,"storage":"postgresql"}'
    Write-Host 'Do not run POST/PUT/PATCH/DELETE actions during this initial read-only UI check.' -ForegroundColor Yellow
    Write-Host 'Press Ctrl+C to stop; temporary environment values will then be restored.'
    npm run dev -w backend
}
finally {
    foreach ($key in $keys) {
        if ($null -eq $previous[$key]) {
            Remove-Item -Path "Env:$key" -ErrorAction SilentlyContinue
        } else {
            Set-Item -Path "Env:$key" -Value $previous[$key]
        }
    }
    if ($secure) { $secure.Dispose() }
    $plain = $null
}
