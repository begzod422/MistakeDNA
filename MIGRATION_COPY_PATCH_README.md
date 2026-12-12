# PostgreSQL test-copy patch

This patch adds a controlled one-time migration writer for the already-approved 102-document baseline.

Copy the contents of this `MistakeDNA` folder into the matching paths of your local project. All files are new; no `.env*`, source data, runtime configuration, or existing files are replaced.

1. Run the focused tests: `node --test .\backend\test\migration-copy-utils.test.js`.
2. Run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force` if required.
3. Run `.\backend\scripts\migration-copy-staging.ps1`.
4. Enter MONGO_URI and the new PostgreSQL External Database URL in the hidden prompts.

The writer revalidates the approved source baseline and empty target, copies inside a PostgreSQL transaction, verifies counts and hashes, and rolls back if checks fail. MongoDB remains read-only. It does not perform production cutover.

Never share connection strings, passwords, database backups, raw audit exports, or user data.
