# Развёртывание

Frontend: Vercel, корневая директория `frontend`, Framework Next.js. Переменная `MISTAKEDNA_API_URL` указывает на Render backend (без `/api`).

Backend: Render Web Service, корневая директория `backend`, команда сборки `npm install`, команда запуска `npm start`. Уже существующие переменные `MONGO_URI`, `JWT_SECRET`, `FRONTEND_URL` остаются неизменными. `FRONTEND_URL` должен совпадать с реальным origin сайта.

Telegram-бот поддержки — отдельный проект `MistakeDNA-telegram-bot` (деплой описан в его README). Он должен использовать ту же базу, что и backend.

После деплоя проверьте: `/api/health` на Render, `/api/health` через Vercel proxy, регистрацию нового тестового аккаунта, вход, прохождение теста и сохранение результата. Не публикуйте секреты, адрес базы с паролем и приватные данные пользователей.


## PostgreSQL preparation (opt-in, not production cutover)

The v1.9 PostgreSQL adapter is opt-in. Keep the existing `MONGO_URI` and do not set `STORAGE_DRIVER=postgres` until a staging schema and a verified data migration are ready. Add `DATABASE_URL` only in the Render backend Environment UI, using the Internal Database URL when the service and database are in the same region. Adding `DATABASE_URL` alone does not change the selected store. Run `npm run postgres:doctor` and `npm run migration:preflight` only in a controlled environment. The preflight is read-only.
