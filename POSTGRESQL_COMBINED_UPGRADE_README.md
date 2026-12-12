# MistakeDNA v1.8.2 -> v1.9.0 + PostgreSQL preparation patch

This combined patch is designed for the v1.8.2 UI-change3 project version detected in your local `backend/package.json`.

It applies, in order:
1. v1.8.3 UI polish update (the v1.9 feature update expects v1.8.3 as its base);
2. v1.9.0 feature update;
3. PostgreSQL adapter preparation patch.

It also preserves the three UI refinements already approved:
- Telegram and Support stay in the sidebar; duplicated top-bar links are removed;
- student dashboard secondary analytics remain collapsed under "More about progress";
- teacher workspace keeps the four tabs (Groups, Assignments, Calendar & Live, Reports), with v1.9 Teacher Pro in a collapsed section under Assignments.

## Before applying
- Close running Next.js / Node processes.
- Make a full copy of your current `MistakeDNA` folder.
- Keep the backup untouched.
- This archive does NOT contain `.env*`, `backend/.data`, user uploads, database dumps, or `node_modules`.
- Do not replace or delete your existing `.env*` files or `backend/.data/dev.json`.

## Apply
1. Extract the archive into the EXISTING project root, merging the `MistakeDNA/` folder contents into your current `MistakeDNA/` directory. Do not create `MistakeDNA/MistakeDNA`.
2. Allow replacement only for files included in this archive. No `.env*` file is present in it.
3. In PowerShell at the project root run:

```powershell
npm install
npm run check:structure
npm test
npm run build
```

4. Confirm the version:

```powershell
(Get-Content .\backend\package.json -Raw | ConvertFrom-Json).version
```
Expected: `1.9.0`.

## PostgreSQL inspection (read-only)
Only after the local tests/build pass, use the PostgreSQL External Database URL temporarily from your computer. Do not paste it into chat or source files. From the project root:

```powershell
$secure = Read-Host "Paste PostgreSQL External Database URL" -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
    $env:DATABASE_URL = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    npm run postgres:inspect -w backend
}
finally {
    Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    $secure.Dispose()
}
```

This command only lists table names and row counts. It does not create tables or copy data. Do NOT set `STORAGE_DRIVER=postgres` yet. Do NOT run the SQL schema or migration runner until the inspection is reviewed.

## Important
- MongoDB remains the default source of truth.
- Do not remove `MONGO_URI`.
- Adding `DATABASE_URL` alone does not switch storage.
- No production data is migrated by this patch.
- Production cutover requires a separately reviewed copy job and row-by-row verification.
