# MistakeDNA v1.9.0 — Release and PostgreSQL runbook

This consolidated package contains the v1.9.0 application, the approved interface adjustments, the PostgreSQL compatibility adapter, backup/audit tools, migration preflight/dry-run/test-copy tools, and local PostgreSQL launcher.

## Verified by the project owner on 2026-12-06

- Backend unit/integration tests: 95 passed.
- Frontend tests: 29 passed.
- Next.js production build: completed successfully.
- PostgreSQL schema: 22 tables created.
- MongoDB source audit: 102 documents, zero duplicate normalized emails, zero duplicate class join-code groups, zero dangling references in the four explicitly audited relationship fields.
- MongoDB backup archive: SHA256 verified by the project owner.
- MongoDB -> PostgreSQL staging test-copy: 102 documents committed; collection counts and SHA-256 digests matched; MongoDB source unchanged.
- Staging PostgreSQL subsequently contains 8 users, 90 questions, 6 attempts and 1 class (105 rows total). The two extra users and one extra attempt were created during local application testing.

These are owner-reported results from the command output shared in the conversation. This final consolidation adds five isolated PostgreSQL URL-normalization tests; they passed in the build environment. Re-run `npm test` after applying this final patch to get the updated total. A new full production deployment has not been performed from this package.

## Important separation of environments

- MongoDB Atlas remains the original source/rollback database.
- Render PostgreSQL currently contains the migrated staging/test data plus three test-created rows.
- The application must not be switched in production until a separate production cutover is reviewed and approved.
- Before a future production cutover, decide whether the two test users and one test attempt should be retained in the production dataset. Do not remove them automatically.

## Commands

From the repository root:

```powershell
npm install
npm run check:structure
npm test
npm run build
```

The PostgreSQL connection helper now defaults Render URLs to `sslmode=verify-full` and preserves an explicit `sslmode=disable` for local development databases. The inspection, doctor, preflight, migration, schema-apply and application storage paths use the same helper. The MongoDB backup script also auto-discovers `mongodump.exe` in the common Downloads extraction path.

The one-command release check is:

```powershell
npm run verify:release
```

Read-only PostgreSQL inventory:

```powershell
npm run postgres:inspect
```

MongoDB -> PostgreSQL read-only checks:

```powershell
npm run migration:preflight
npm run migration:dry-run
```

The commands above require their documented environment variables to be supplied securely in the current process. Do not paste connection URLs into chat or commit them to Git.

## PostgreSQL local test mode (Windows PowerShell)

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force
.\backend\scripts\start-postgres-local.ps1
```

In a second PowerShell window:

```powershell
npm run dev -w frontend
```

Check `http://127.0.0.1:4000/api/health`. The response must identify `storage: postgresql`. Do not run ordinary `npm run dev` for this test unless the API process has the PostgreSQL environment variables set; otherwise the backend can start in MongoDB/local mode based on its environment.

## Before production cutover

1. Choose the production PostgreSQL instance and region.
2. Confirm whether staging test-created rows should be retained.
3. Take and verify a fresh MongoDB backup.
4. Take a separate PostgreSQL backup/snapshot.
5. Re-run source and target count/digest checks against the exact cutover dataset.
6. Run the complete browser/API smoke suite against staging using student, teacher and administrative test roles that actually exist.
7. Verify email, Telegram, file uploads and all provider integrations with production-safe credentials.
8. Set `STORAGE_DRIVER=postgres` and `DATABASE_URL` only in the production host environment after approval. Do not alter `.env*` files.
9. Keep MongoDB available and untouched through the agreed rollback window. Do not delete it as part of cutover.

## Database compatibility note

The v1.9 PostgreSQL adapter uses a compatibility layout: each legacy collection is represented as `id TEXT PRIMARY KEY` plus `payload JSONB`. This preserves the existing document shape and IDs during the migration. It is a safe transition layer, not a fully normalized relational redesign. Future schema normalization, foreign keys, and query/index tuning should be performed in separate reviewed migrations.

## Data and secrets

- No `.env*` files are included in this release archive. Existing local `.env*` files must remain untouched.
- Do not commit MongoDB dumps, PostgreSQL dumps, migration reports containing sensitive metadata, or connection strings.
- Do not send database connection URLs, passwords, JWT secrets, Telegram tokens, or backup archives in chat.
