# MistakeDNA v1.9.0 — MongoDB Backup and Read-only Data Audit

This package is preparation tooling only. It does not migrate records and does not change the live storage driver.

## Safety rules

- Keep MongoDB as the source of truth until a separate production cutover is approved.
- Do not edit, rename, replace, or delete any `.env*` file.
- Do not share `MONGO_URI`, `DATABASE_URL`, backup archives, or audit reports containing local database metadata.
- The backup archive contains private user data. Keep it outside the project directory and outside Git.
- Do not run a restore command against the live Atlas cluster.

## A. Create a local MongoDB backup

The backup uses the official MongoDB Database Tools `mongodump` utility. On Windows, install the Windows x86_64 ZIP package and make its `bin` directory available in PATH. Official guide:

https://www.mongodb.com/docs/database-tools/installation/?operating-system=windows&package-type=zip

Check that the tool is available:

```powershell
mongodump --version
```

Run the script from the repository root:

```powershell
.\backend\scripts\backup-mongodb.ps1
```

The script asks for the database name and the current `MONGO_URI` through hidden input. It writes a compressed archive and SHA-256 manifest to:

`Documents\MistakeDNA-Backups\`

The URI is written only to a short-lived ACL-restricted temporary config file because MongoDB Database Tools supports `--config` for sensitive URI values. The temporary file and folder are removed in `finally`. The URI is not intentionally printed or placed on the mongodump command line.

Check the archive exists, its size is greater than zero, and the manifest SHA-256 is present. Do not upload the archive to chat or commit it to Git. This is a logical dump; coordinate a low-write window if a point-in-time consistent cross-collection snapshot is required.

## B. Run the read-only structural audit

Pass the same source URI through the process environment without modifying `.env*`:

```powershell
$mongoSecure = Read-Host "MONGO_URI" -AsSecureString
try {
    $env:MONGO_URI = [System.Net.NetworkCredential]::new("", $mongoSecure).Password.Trim()
    node .\backend\scripts\migration-audit.js
}
finally {
    Remove-Item Env:MONGO_URI -ErrorAction SilentlyContinue
    if ($mongoSecure) { $mongoSecure.Dispose() }
}
```

The audit:

- reads the 20 collections used by v1.9.0;
- reports counts, top-level field names, and BSON value-type distributions;
- checks duplicate normalized user emails and duplicate class join codes (counts only, no values);
- checks explicit relationships used by v1.9.0, such as `userId`, `classId`, `assignmentId`, `attemptId`, `questionId`, `examSessionId`, and `liveSessionId`;
- checks `_id` string consistency and reports aggregate ID issues;
- writes a JSON report under `Documents\MistakeDNA-Audit\`.

The audit does NOT output document values, emails, password hashes, chat text, connection strings, or raw IDs. It performs no insert, update, delete, copy, or schema change.

## C. What this audit cannot prove

- It is not a row-by-row migration verification.
- It does not prove the backup can be restored; a restore test must be done against a separate, disposable test database.
- Relationship checks are limited to the explicit field mappings in the script. Any newly added or custom fields must be reviewed separately.
- The JSONB compatibility schema retains source document fields; later normalization and strict foreign keys are a separate migration project.

## D. After running

Share only the console summary or redact the report before sharing. Never share the backup archive, `MONGO_URI`, `DATABASE_URL`, raw user records, emails, password hashes, Telegram identifiers, or message bodies.

Do not enable `STORAGE_DRIVER=postgres` yet. Do not disable MongoDB. Production cutover requires a separate backup/restore rehearsal, full ID and checksum verification, regression tests, and a separate explicit approval.
