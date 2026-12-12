# MistakeDNA v1.9.0 — PostgreSQL adapter preparation patch

This is an additive/update-only patch. It does not include `.env*`, database dumps, user uploads, `node_modules`, or existing user data.

## Safety state
- MongoDB remains the default when `STORAGE_DRIVER` is not set and `MONGO_URI` exists.
- Adding `DATABASE_URL` alone does not switch storage.
- Do not set `STORAGE_DRIVER=postgres` yet. The adapter requires all 20 compatibility tables to exist.
- The SQL schema is not run automatically.
- `postgres:inspect`, `postgres:doctor`, and `migration:preflight` are read-only.
- No MongoDB data is copied by this patch.

## Files
- Updated: backend/package.json, backend/src/storage.js, backend/src/runtime-config.js, backend/src/server.js, backend/src/seed.js, backend/test/mongo-dns.test.js
- Added: backend/scripts/postgres-inspect.js, backend/scripts/postgres-doctor.js, backend/scripts/migration-preflight.js, backend/test/postgres-storage.test.js, backend/migrations/postgres/001_legacy_compat_schema.sql, docs/POSTGRESQL_MIGRATION_PLAN.md
- Updated: docs/deployment.md

## Safe order
1. Apply this patch to a separate Git branch and deploy while keeping `STORAGE_DRIVER` unset. Existing `MONGO_URI` remains in place.
2. Add `DATABASE_URL` to the Render backend Environment UI using the Internal Database URL. Do not paste it into source files or chat. The app still uses MongoDB because `STORAGE_DRIVER` remains unset.
3. Run `npm run postgres:inspect` to list current tables and row counts before creating or changing any tables.
4. Only after the database is confirmed to be empty/appropriate, apply `backend/migrations/postgres/001_legacy_compat_schema.sql` to a staging database. Do not assume the existing database is empty.
5. Run `npm run postgres:doctor`.
6. Run `npm run migration:preflight` in an environment that can reach both MongoDB and PostgreSQL. It only compares counts.
7. A separate, explicitly reviewed data-copy migration and full checksum verification must be implemented before production cutover.

## Installing dependencies
The backend package now includes `pg`. Render's normal `npm install` during deployment installs it. The local `npm install` attempt during preparation timed out, so a full install/build/test suite has not been run in this environment.
