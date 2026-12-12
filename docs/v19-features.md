# Feature architecture — MistakeDNA v1.9

## Boundaries
- Student content APIs use existing cookie session and `studentOnly` guard.
- Teacher APIs check class ownership and, for assignments, active class membership.
- Non-public questions: `GET detective` returns only id/topic/text/options; `POST detective` checks correct choices on the server.
- New courses are filtered to published courses in groups the student currently belongs to. Hiding a course does not delete previously completed quiz results.
- Custom-test revision creates a **new** test ID and question IDs; it archives the old test/assignments and reissues unfinished assignments. Old attempts retain their original questions and grading.
- Language Lab does not retain text or audio in new `languageSubmissions`, only feedback tags, prompt ID, word count, time and source. Optional AI is off until the student checks it.
- Telegram bot is a separate process; the API's weekly scheduler uses the existing Telegram token and runs best-effort. Web tickets remain accessible when the bot is temporarily offline; Telegram delivery/replies require it running.

## New collections
`detectiveReviews`, `languageSubmissions`, `lessonPlans`, `questionReviews`, `courses`, `supportTickets`.

## API groups
- `/api/v19/passport`
- `/api/v19/detective/:attemptId/:questionId` (GET/POST)
- `/api/v19/language/prompts`, `/api/v19/language/history`, `/api/v19/language/:kind` (POST)
- `/api/v19/weekly` (GET/PATCH)
- `/api/v19/support/tickets` (GET/POST)
- `/api/v19/courses` (student GET)
- `/api/v19/teacher/classes/:classId/overview`
- `/api/v19/teacher/classes/:classId/lesson-plan`
- `/api/v19/teacher/classes/:classId/quality/:questionId` (PATCH)
- `/api/v19/teacher/classes/:classId/quality/:questionId/revise` (POST)
- `/api/v19/teacher/classes/:classId/smart-assign` (POST)
- `/api/v19/teacher/classes/:classId/courses` (POST)
- `/api/v19/teacher/classes/:classId/courses/:courseId` (PATCH)

No deployment environment configuration changes are required. React features use existing `/api/...` proxy, existing `api()` wrapper and existing RU/UZ/EN locale state.
