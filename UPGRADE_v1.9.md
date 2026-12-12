# MistakeDNA v1.9 — 12 useful features, no `.env*` files

**Important:** this is an update on top of v1.8.3 (which itself updates v1.8.2). Do not replace your project folder wholesale: unpack the update by merging the included `MistakeDNA/` contents into the EXISTING root. Make a backup first.

## What changes where

| # | Feature | Where to find it | Data / behavior |
|---|---|---|---|
| 1 | Error Passport | Student → My DNA | Error history grouped by topic, observed repeats and later correct answers. Does not diagnose the learner. |
| 2 | Mistake Detective | Practice → result → under a wrong answer | Two or three unseen follow-up questions. No answer keys in GET responses. Possible explanations, not certainty. |
| 4 | Confidence Check | Practice → every question | Sure / unsure / guessing; stored with each submitted answer and reflected in Error Passport. |
| 6 | Speaking Lab | Student → Practice | Browser speech recognition (when available) or type manually. Feedback concerns transcript/grammar, **not pronunciation**. |
| 7 | Writing Coach | Student → Practice | Type an English text and receive rule-based feedback, optional AI only with explicit checkbox. Raw text is not stored in MistakeDNA. |
| 11 | AI Lesson Planner | Teacher → Teacher Pro → Lesson Planner | Lesson plan based on real class statistics. Without OpenAI: 30-minute template. With existing API key: AI expansion. |
| 12 | Question Quality | Teacher → Teacher Pro → Quality | Incorrect-answer rates, complaints, review flags, edit/reissue. Old test/grades are preserved and new assignments issued. |
| 13 | Smart Groups | Teacher → Teacher Pro → Groups | Students with >=3 observed responses and <65% topic accuracy; only current class members can receive assignments. |
| 15 | Course Builder | Teacher Pro + Student → Study Plan | Publish topic-based modules; learners see courses from their own groups and progress from new test attempts. |
| 17 | Accessibility Mode | Settings | Large text, high contrast, reduced motion saved in the current browser. |
| 18 | Telegram Weekly Digest | Settings + `/weekly` bot command | Opt in after account linking; weekly summary Mon >=9am Asia/Tashkent when backend and Telegram available. Disable in settings or `/weekly off`. |
| 19 | Support Center 2.0 | Settings + Telegram bot | Website tickets saved in MongoDB, status tracking and reply via admin `/replyweb UUID text`. Telegram tickets mirrored to DB when available, restored after restart; `/forget` clears own stored Telegram tickets, but not copies delivered to the admin. |

No extra empty navigation tabs are created. Everything is embedded in existing pages.

## Files and persistence

New source code: `backend/src/v19-core.js`, `backend/src/v19-routes.js`, `backend/src/v19-weekly.js`, `frontend/components/V19Student.jsx`, `V19Teacher.jsx`, `V19Settings.jsx`, `frontend/lib/v19.js`.

`backend/src/storage.js` **adds only new collections**: `detectiveReviews`, `languageSubmissions`, `lessonPlans`, `questionReviews`, `courses`, `supportTickets`. Old users/attempts are not rewritten. Existing `server.js` now registers these routes; existing `support-bot.js` knows `/weekly`, `/webtickets`, `/replyweb`, and restores tickets from DB.

**No `.env`, `.env.example`, `.env.local`, `.env.local.example` or any other `.env*` is part of the update archive.** Do not delete yours. No migrations, resets or user data files are included.

## Installation on Windows

1. Back up your working MistakeDNA folder and keep the original `.env*` files in place.
2. Extract the archive so that its `MistakeDNA/backend`, `frontend`, `docs` etc merge into your existing root, **without** an extra nested `MistakeDNA/MistakeDNA` directory.
3. Open VS Code in the project root and run:

```powershell
npm install
npm run check:structure
npm test
npm run build
npm run dev
```

4. Open `http://localhost:3000`, verify a student flow and teacher flow. Start the bot in a **separate** terminal: `npm run bot:doctor` then `npm run bot`. Only one polling instance may use the same Telegram token (409 otherwise).
5. After local validation, commit to GitHub and let Vercel/Render redeploy. Always retain your current `MISTAKEDNA_API_URL` (Vercel), `FRONTEND_URL` and `MONGO_URI` (Render); this patch does not alter any of them.

## Manual acceptance test (two accounts)

- Student: create test, mark confident/guessing, submit incorrect answer, open Mistake Detective and answer its fresh questions, check passport.
- Student: dictate text if speech recognition supported, then type alternative. Check Writing Coach with and without optional AI. The UI must not claim pronunciation scores.
- Teacher: open own class, create a lesson plan; create a quiz with Test Builder; inspect Question Quality, revise one question and ensure old results are unchanged; assign via Smart Groups.
- Teacher: publish a course with two modules. Student from that class sees course in Study Plan; unrelated learner does not.
- Student: in Settings change accessibility and reload, confirm preferences persist. Connect Telegram, enable weekly digest, then turn it off.
- Student: create a support ticket, check status; admin replies via `/replyweb <id> message` using the same bot and MongoDB, student sees the response.
- Reload, logout/login, test phone/mobile width, RU/UZ/EN, no missing labels or empty sections.

## Known limitations / honest behavior

- The app is **not** an official CEFR exam. Speaking speech recognition depends on browser support; some browsers use their own online speech service. We do not grade pronunciation.
- Rule-based Writing Coach detects only a narrow set of common mistakes. It may miss errors or make imperfect suggestions; AI is opt-in and may incur API costs.
- AI Lesson Planner produces curated 30-minute templates when no OpenAI API key is configured; these are not labeled as AI generated.
- Weekly digest depends on the backend continuing to run and reaching Telegram. On sleeping/free services delivery may be delayed; no promises of exact timing.
- `npm run build` and external API/Telegram end-to-end verification must be run on your machine; the packaging environment cannot access npm dependencies or your private deployments.
- A thorough security audit, real-device browser testing and legal review remain necessary before a commercial launch.
