# MistakeDNA v1.9.0 — controlled MongoDB → PostgreSQL test copy

This is a one-time test copy for the audited source database `test` into the blank Render PostgreSQL database `mistakedna_postgres`.

## Safety constraints

- MongoDB is read-only. The runner only calls MongoDB `find()` and reads metadata.
- It writes only to PostgreSQL after checking the exact target database and `public` schema.
- The target must contain exactly the 22 reviewed tables and no unexpected base tables.
- All 20 data tables and both metadata tables must be empty. Existing target data causes an abort; there is no overwrite/upsert/truncate path.
- The source counts must still match the approved audit baseline: users 6, questions 90, attempts 5, classes 1, all other 16 collections 0 (total 102), with role counts student 5 and teacher 1.
- IDs must be strings and every document must be JSONB-compatible according to `mapLegacyDocument`.
- Duplicate email groups, duplicate class codes, duplicate IDs, and dangling explicit references block the copy.
- A PostgreSQL transaction wraps all inserts. Verification checks per-collection row counts, SHA-256 digests, target relationships, and that the source digest has not changed during the run. Any verification failure rolls back the transaction.
- This tool does not update runtime storage configuration, environment files, MongoDB, GitHub, Render service environment, or production routing.

## Install

Copy these new files into the matching paths in the project:

- `backend/src/migration-copy-utils.js`
- `backend/scripts/migration-copy.js`
- `backend/scripts/migration-copy-staging.ps1`
- `backend/test/migration-copy-utils.test.js`
- `docs/POSTGRESQL_TEST_COPY.md`

No existing files need to be replaced.

## Run tests

From the project root:

```powershell
node --test .\backend\test\migration-copy-utils.test.js
```

## Run the approved test copy

If PowerShell blocks unsigned scripts, set the policy for this PowerShell process only:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force
```

Then run:

```powershell
.\backend\scripts\migration-copy-staging.ps1
```

Enter the current MONGO_URI and NEW PostgreSQL External Database URL only in the hidden prompts. Do not paste either credential into chat or into a command line.

## After a successful copy

A privacy-safe report is written under `Documents\MistakeDNA-Migration`. Re-run the existing read-only `migration:dry-run` after the copy; it should show 102 source and 102 target rows with per-collection digest matches. Do not enable `STORAGE_DRIVER=postgres` yet. Production cutover is a separate step requiring its own checks and approval.

## Commit uncertainty

If the terminal reports a connection failure during COMMIT, the server-side outcome can be uncertain. Do not rerun the writer. First run the read-only dry-run/inventory to inspect target counts and digests.
