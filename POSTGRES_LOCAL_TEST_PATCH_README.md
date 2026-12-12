# MistakeDNA v1.9.0 — Local PostgreSQL test mode

This small patch adds an explicit opt-in `SKIP_STARTUP_SEED=true` guard to the API startup and a PowerShell launcher.

Why: `server.js` calls `seed()` after store initialization. The v1.9 seed checks the question bank and may insert missing seed questions. During the first local PostgreSQL read-only integration check, we do not want startup code to mutate the copied target data. The new flag skips all startup seeding only when explicitly set; default behavior is unchanged.

## Install

Copy the `MistakeDNA` folder contents into the matching folders of the existing v1.9 project. Replace only `backend/src/server.js`; add `backend/scripts/start-postgres-local.ps1` and this README. Do not replace or modify `.env*`.

## Run backend against copied PostgreSQL

From the project root in PowerShell:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force
.\backend\scripts\start-postgres-local.ps1
```

The script requests the new Render PostgreSQL External Database URL using hidden input, sets temporary process environment variables, forces `STORAGE_DRIVER=postgres`, blanks MongoDB and Telegram variables for this process, disables startup seed and demo seed, and starts the backend on port 4000. It does not write to `.env*`.

Stop with Ctrl+C. The script restores the previous PowerShell environment values in `finally`.

## Frontend

Open a second PowerShell window in the project root and run:

```powershell
npm run dev -w frontend
```

The frontend API proxy defaults to `http://127.0.0.1:4000`.

## Initial read-only checks

1. Open `http://localhost:4000/api/health`. Expected JSON: `{"ok":true,"storage":"postgresql"}`.
2. Open `http://localhost:3000/login` and sign in with an existing account whose credentials you already know. Do not share credentials in chat.
3. Inspect the student or teacher dashboard, questions, attempts, and class lists.
4. During this initial check, avoid actions that submit answers, update settings, create classes, assign tasks, upload files, or otherwise write records. The copied PostgreSQL database is the target and such actions would change it.

No production cutover occurs. MongoDB remains the source of truth. This launcher only targets the already-copied PostgreSQL database. Keep the MongoDB backup safe.
