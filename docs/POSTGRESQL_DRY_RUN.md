# MistakeDNA v1.9.0 — PostgreSQL migration DRY RUN

This patch adds a strictly read-only planning pass for the 20 legacy v1.9.0 collections.

## What it reads

- MongoDB source database `test` by default (`MIGRATION_EXPECTED_SOURCE_DB` can override this deliberately).
- PostgreSQL database `mistakedna_postgres`, schema `public` by default (`MIGRATION_EXPECTED_TARGET_DB` can override this deliberately).
- The 20 compatibility tables and the two metadata tables created by the reviewed SQL schema.

## What it never does

The DRY RUN issues no `INSERT`, `UPDATE`, `DELETE`, `CREATE`, `ALTER`, `DROP`, `TRUNCATE`, `COPY`, or MongoDB write operation. It does not alter `.env*`, switch `STORAGE_DRIVER`, or modify the production app configuration. It reads source documents and target `id/payload` columns, validates their mapping to the JSONB compatibility shape, checks known v1.9 reference fields, and calculates SHA-256 baseline digests per collection. Reports contain counts, role counts, status flags, and digests only; no document values, IDs, emails, password hashes, message text, or connection URLs are written.

## Run on Windows PowerShell 5.1

From the project root, run:

```powershell
.\backend\scripts\migration-dry-run.ps1
```

Enter the current MongoDB URI and the new Render External PostgreSQL URL only at the hidden prompts. The wrapper temporarily sets environment variables for the child process, enforces `sslmode=verify-full` for PostgreSQL, and restores/clears the environment variables on exit. It does not write them to any file.

Alternatively, set `MONGO_URI` and `DATABASE_URL` in the current process and run:

```powershell
npm run migration:dry-run -w backend
```

## Report

A metadata-only JSON report is written under:

`%USERPROFILE%\Documents\MistakeDNA-Migration\`

## Expected successful decision

`DRY_RUN_READY_FOR_SEPARATE_COPY_APPROVAL`

A successful result is not approval to copy data or switch production. A separate migration approval, restore verification, and post-copy row-by-row verification are still required.

## Safety notes

- Keep the validated MongoDB backup archive and its SHA-256 manifest private.
- Do not upload the backup archive to chat or GitHub.
- Keep all `.env*` files unchanged.
- Keep MongoDB as the active application storage until a separate cutover is approved.
