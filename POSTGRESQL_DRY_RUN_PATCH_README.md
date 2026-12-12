# MistakeDNA v1.9.0 — Migration Runner DRY RUN patch

This patch adds a read-only migration planning pass for the existing v1.9.0 MongoDB database and the Render PostgreSQL compatibility schema.

## Files included

- `backend/scripts/migration-dry-run.js` — reads MongoDB documents and PostgreSQL target rows, checks mappings, IDs, known relationships, and per-collection SHA-256 baselines.
- `backend/scripts/migration-dry-run.ps1` — Windows PowerShell 5.1 wrapper that asks for both connection URLs using hidden prompts, uses PostgreSQL `sslmode=verify-full`, then restores/clears process environment variables.
- `backend/src/migration-utils.js` — shared, tested ID/JSONB mapping and digest helpers.
- `backend/test/migration-utils.test.js` — isolated tests for the mapping helpers.
- `backend/package.json` — adds `migration:dry-run` command.
- `docs/POSTGRESQL_DRY_RUN.md` — run instructions and safety description.

## Install

Unzip the patch into the root of the existing `MistakeDNA` project and merge the `MistakeDNA` folder into your project folder. It only adds the new script/helper/test/docs files and adds one npm script in `backend/package.json`.

Do not replace or edit any `.env*` file. Do not enable `STORAGE_DRIVER=postgres`.

## Run

From project root in PowerShell:

```powershell
.\backend\scripts\migration-dry-run.ps1
```

Enter the current `MONGO_URI` and the new Render External PostgreSQL URL only at the hidden prompts. Do not paste either URL into chat.

Alternatively, if both variables are already set in the current process:

```powershell
npm run migration:dry-run -w backend
```

## Expected result for the current audited state

- MongoDB source database: `test`
- PostgreSQL target database: `mistakedna_postgres`
- 20 source collections
- 22 expected public tables (20 collection tables + 2 metadata tables)
- Current target is expected to be empty
- If source shape, references, IDs, table inventory, and target emptiness all pass, decision is `DRY_RUN_READY_FOR_SEPARATE_COPY_APPROVAL`.

## Safety properties

The runner issues read-only operations only: MongoDB `find` and PostgreSQL `SELECT`. It does not issue SQL DDL/DML, MongoDB writes, copies, deletes, or application storage cutover. It reads complete source documents to validate JSONB compatibility and calculate source digests, and reads target `id/payload` rows for collision/digest checks. Output logs and the JSON report contain counts, role counts, statuses, and SHA-256 digests; they do not contain raw document values, IDs, email addresses, password hashes, message text, or database URLs.

A dry-run pass does not perform migration and does not authorize production cutover. Keep MongoDB as the active source until a later migration is separately approved and verified.
