# MistakeDNA PostgreSQL schema setup (v1.9.0)

This patch adds one guarded script. It applies the already-reviewed compatibility SQL schema to the NEW, empty Render PostgreSQL database named `mistakedna_postgres`.

## What it does

- Connects using `DATABASE_URL`.
- Requires database name `mistakedna_postgres` and schema `public`.
- Refuses to proceed if any base table already exists in `public`.
- Applies `backend/migrations/postgres/001_legacy_compat_schema.sql` in a transaction.
- Verifies that exactly 22 expected tables exist and all contain zero rows.

It does not migrate MongoDB records, change MongoDB, alter `.env*`, or switch the application storage driver.

## Install

Copy `backend/scripts/postgres-schema-apply.js` into the same path in the project's v1.9.0 working tree. Keep the existing SQL file at `backend/migrations/postgres/001_legacy_compat_schema.sql`.

## Run from the project root (PowerShell)

```powershell
$secure = Read-Host "Paste NEW External Database URL" -AsSecureString
try {
    $env:DATABASE_URL = [System.Net.NetworkCredential]::new("", $secure).Password.Trim()
    node .\backend\scripts\postgres-schema-apply.js
}
finally {
    Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
    if ($secure) { $secure.Dispose() }
}
```

Do not paste the URL into chat or include it in shell history. Use only newly rotated credentials. This script requires the `pg` dependency already installed by the v1.9.0 backend workspace.
