# QA — MistakeDNA v1.9 (30 November 2026)

## Results, two separate verification passes

Both full `npm test` passes returned exit status 0:

| Suite | Pass 1 | Pass 2 |
|---|---:|---:|
| Backend tests | 78 passed, 1 skipped, 0 failed | 78 passed, 1 skipped, 0 failed |
| Frontend tests | 29 passed, 0 skipped, 0 failed | 29 passed, 0 skipped, 0 failed |
| Combined | **107 passed**, 1 skipped | **107 passed**, 1 skipped |

The old skipped integration test requires dependencies unavailable here; the test has NOT been counted as passed.

- All **107** JS/JSX/JS/MJS source files passed TypeScript JSX/JS source parsing and local import resolution.
- `npm run check:structure` checked 36 required paths plus local imports, passed.
- CSS `globals.css`: tinycss2 parsed 908 top-level tokens, 0 parse errors.
- New tests include student/teacher permissions, class ownership, answer-key concealment, error analysis, question revision with historical grades preserved, course visibility, support-ticket isolation, weekly opt-in, translations and UI wiring.

## Not verified in this environment

**`npm run build` did not complete.** `next` is not installed here (`sh: next: not found`). `npm install` could not finish because this environment cannot access the npm registry. Therefore production Next.js bundling, real browser behavior, actual MongoDB Atlas data, Render/Vercel availability, and live Telegram delivery **were not tested here**. Do not describe this release as fully browser-verified until the maintainer runs it locally.

## Local/manual test before pushing

1. `npm install`, `npm run check:structure`, `npm test`, `npm run build`, `npm run dev`.
2. Test an existing account AND a newly registered learner; verify cookies, session and persistent results after refresh.
3. Teacher: own class and stranger class access denied; build and revise question; old quiz grades still accessible; create group assignment and course.
4. Student: 12-question test, confidence levels, Error Passport and Detective; Speaking/Writing; course visibility from group; Telegram opt-in/off; Support ticket and status.
5. Switch RU/UZ/EN on every new panel. Check mobile 375 px and 768 px, keyboard-only focus, contrast and reduced motion.
6. With your running Telegram bot and DB, test `/weekly on`, `/weekly off`, `/webtickets`, `/replyweb <UUID> ...` and recovery of a Telegram ticket after bot restart.
7. Once local tests pass, push to GitHub. Verify Render logs, Vercel deployment and API health, then test registration and responses on the PUBLIC site. Back up first.

No existing account, MongoDB document, token, or `.env*` file was read from the owner's deployment, overwritten, or included in the ZIP packages. The source archive was built solely from earlier shared source versions.
