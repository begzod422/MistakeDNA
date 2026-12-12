# Архитектура MistakeDNA

```
MistakeDNA/
├── backend/
│   ├── src/
│   │   ├── server.js             # Express API, маршруты и серверные проверки
│   │   ├── storage.js            # MongoDB или JSON в режиме разработки
│   │   ├── analytics.js, questions.js, ...
│   └── test/                     # Автоматические тесты backend
├── frontend/
│   ├── app/                      # Маршруты Next.js, API proxy, layout, CSS
│   ├── components/               # React-компоненты
│   ├── lib/                      # API-клиент, переводы, утилиты
│   ├── public/                   # Общедоступная статика
│   └── test/                     # Проверки frontend
├── scripts/check-structure.mjs   # Проверка структуры и локальных импортов
├── docs/                          # Разработка, публикация, Telegram
└── package.json                   # npm workspaces
```

## Запуск

В корне: `npm install`, `npm run dev`. UI: `http://localhost:3000`, API: `http://localhost:4000/api/health`.

## Хранение

В production используется MongoDB Atlas, задаётся существующей переменной `MONGO_URI`. Локальная база: `backend/.data/dev.json`; не удаляйте этот файл при обновлениях.

## Авторизация

Express выдаёт HttpOnly-cookie `md_session`. В Next.js запросы на `/api/*` проксируются на `MISTAKEDNA_API_URL` (в локальной разработке — порт 4000). Учебные роли и права проверяются на backend.

## Telegram

Телеграм-бот поддержки вынесен в отдельный проект `MistakeDNA-telegram-bot`. Он использует ту же базу (`MONGO_URI` или `DATABASE_URL`). В этом проекте остались только исходящие уведомления (`telegram-student.js`, `admin-alerts.js`).

## Backend layers (v1.9.2)

```
backend/src/
  server.js            start: DB, seed, listen, background jobs
  app.js               createApp(): helmet, CORS, JSON, cookies, routes, error handlers
  config/env.js        environment, secrets, token lifetimes
  routes/              URL -> middleware -> controller (auth, system, learning, student, teacher, classroom, ai)
  controllers/         HTTP handlers: read the request, call services/storage, send the response
  services/            token.service, auth.service, review.service, notification.service, quota.service, topic.service
  middleware/          auth (requireUser, roles), rateLimit, security (origin guard), error, chatAccess
  utils/http.js        asyncRoute, bad, safeUser
```

Request flow: `route -> middleware (rate limit, auth, role) -> controller -> service / storage -> JSON`.

## Authentication: access + refresh tokens

| Token | Lifetime | Cookie | Path | Contents |
|---|---|---|---|---|
| Access (JWT) | 15 minutes | `md_access`, httpOnly | `/` | `sub`, `type=access` |
| Refresh (JWT) | 7 days | `md_refresh`, httpOnly | `/api/auth` | `sub`, `jti`, `type=refresh` |

- Refresh tokens are signed with a separate secret and rotate on every use. Only a SHA-256 hash is stored, at most 5 devices per user.
- `POST /api/auth/refresh` returns a new pair. Reusing an old refresh token or one after logout gives 401.
- `POST /api/auth/logout` revokes the refresh token and clears both cookies.
- The frontend (`frontend/lib/api.js`) renews the session automatically once when a request answers 401, then repeats the request.

## Email codes (v1.9.4)

| Endpoint | What it does |
|---|---|
| `POST /api/auth/register` | Creates the account (`emailVerified:false`), emails a 6-digit code, answers 202. No session yet. |
| `POST /api/auth/verify-email` | Checks the code, marks the email verified, signs the person in. |
| `POST /api/auth/resend-code` | New sign-up code (60 second cooldown). Always answers `{ok:true}`. |
| `POST /api/auth/forgot-password` | Emails a reset code if the address exists. Always answers `{ok:true}`. |
| `POST /api/auth/reset-password` | Code + new password. Signs out every device. |

Rules: codes live 10 minutes, five wrong guesses lock a code, only an HMAC hash is stored (inside the user record), the resend cooldown is 60 seconds. Sign-in with a correct password but an unconfirmed email sends a fresh code and opens the code screen. Accounts created before this version have no flag and count as verified.

Email delivery: set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` in `backend/.env` (for Gmail use an App Password). Without SMTP settings the message is printed in the server console (development only), and the server refuses to start in production. `EMAIL_VERIFICATION=off` skips the sign-up code; password reset stays on.
