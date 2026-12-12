> **v1.9.4:** код подтверждения на email при регистрации и восстановление пароля по коду (страницы `/verify` и `/forgot-password`). Настройка SMTP: см. `backend/.env.example` и `docs/architecture.md`.
>
> **v1.9.3:** новая форма регистрации (проверка на лету, индикатор надёжности пароля, подсказка при опечатке в email, согласие с условиями, понятная ошибка «email уже зарегистрирован»).
>
> **v1.9.2:** backend разделён на `routes / controllers / services / middleware`, вход теперь использует Access (15 мин) и Refresh (7 дней, с ротацией) токены, исправлена регистрация при открытии сайта через `127.0.0.1`. См. [docs/architecture.md](docs/architecture.md).

> **v1.9:** 12 new Mistake Intelligence, Teacher Pro, language, Telegram and accessibility features. See [UPGRADE_v1.9.md](UPGRADE_v1.9.md) and [docs/v19-features.md](docs/v19-features.md). The update archive contains NO `.env*` files.

> **v1.8.2:** Исправление DNS SRV-подключения MongoDB Atlas, проверка `npm run db:doctor`, состояние API и проверка доступности сервиса на странице поддержки. См. [UPGRADE_v1.8.2.md](UPGRADE_v1.8.2.md) и [docs/mongodb-diagnostics.md](docs/mongodb-diagnostics.md). Файлы `.env` не изменены.

# MistakeDNA v1.8.1 — исправление Telegram и структура проекта

**Обновление без изменения настроек:** сохраняйте свои `backend/.env`, `backend/.env.example`, `frontend/.env.local`, `frontend/.env.local.example` и все коллекции MongoDB. Для установки поверх работающей версии используйте архив **UPDATE_ONLY**: он не содержит файлов `.env*`.

**Начните здесь:**

```powershell
npm install
npm run check:structure
npm test
npm run build
```

Telegram-бот поддержки вынесен в **отдельный проект** (`MistakeDNA-telegram-bot`). Здесь остались только сайт и API; они по-прежнему могут отправлять уведомления через Telegram, если заданы `TELEGRAM_BOT_TOKEN` и `TELEGRAM_SUPPORT_ADMIN_CHAT_ID`. Бот и этот проект должны использовать **одну и ту же базу** (`MONGO_URI` или `DATABASE_URL`).

Полная структура: [`docs/architecture.md`](docs/architecture.md), развертывание: [`docs/deployment.md`](docs/deployment.md), изменения: [`UPGRADE_v1.8.1.md`](UPGRADE_v1.8.1.md).

---

# MistakeDNA v1.8

Обновление: исправлена публичная поддержка и форма регистрации; добавлены Privacy/Terms, мини-тест без регистрации, Open Graph, ориентировочное A1–C2 тестирование, ежедневные цели и серия дней, приглашения по ссылке и добровольные Telegram-напоминания. Все изменения описаны в **UPGRADE_v1.8.md**, результаты проверок — в **QA_v1.8.md**. `.env`, `.env.local` и пользовательские данные не включены в новые архивы.

---

> **Обновление v1.5:** индивидуальные задания и комментарии преподавателя, обновлённая панель ученика, достижения на основе реальных результатов и переводы RU / UZ / EN. См. `UPGRADE_v1.5.md`.

> **Обновление v1.4:** кабинет учителя теперь открывает подробный профиль каждого ученика своей группы. Добавлены защищённый доступ, выход ученика из группы и Telegram-уведомления администратору о **новой регистрации** (без личных данных). См. `UPGRADE_v1.4.md`.

> **Обновление v1.3:** исправлено проксирование API 500 и оформление переключения RU/UZ/EN. Если раньше вход выдавал ошибку 500, открой `FIX_v1.3.md`, сохрани старый `backend/.env` и `backend/.data/dev.json` и выполни проверку трёх URL.

# MistakeDNA · Full Stack MVP

**MistakeDNA v1.8.1** — образовательная платформа: тесты по английской грамматике, анализ повторяющихся ошибок, WhyChain (проверка нового примера), карта знаний, рекомендации, сравнение попыток, аналитика учителя и необязательный AI Tutor.

Стек: **Next.js 16 + React 19 + CSS + Recharts**, **Node.js + Express 5**, **MongoDB/Mongoose** или встроенный режим разработки с локальным JSON, **JWT в HTTP-only cookie**. Интерфейс: русский, узбекский и английский, светлая/тёмная тема. Для базовой работы не нужен OpenAI API и MongoDB Atlas.

> Статус: учебный MVP. Не является готовым коммерческим сервисом, нет платёжной системы, email-подтверждения и надёжного механизма восстановления пароля. Для публичного запуска нужны внешнее тестирование, аудит безопасности и проверка материалов преподавателем.


## Что нового в v1.2

Исправлена регистрация новых учеников и подсказки по регистрации преподавателя, добавлено подтверждение пароля и понятные локализованные сообщения об ошибках. На главной, при входе и в личном кабинете есть прямые ссылки на `@MistakeDNA_SupportBot`. Бот принимает вопросы, баг-репорты и идеи, поддерживает RU/UZ/EN, список своих заявок и ответы администратора. Доработаны CSS-стили и адаптивная вёрстка.

**См. `UPGRADE_v1.2.md` для безопасного обновления без потери данных.**

## Обновление v1.1 — переводы, WhyChain и поддержка Telegram

- Теперь интерфейс полностью локализован для RU / UZ / EN: главная, вход, меню, ошибки, статистика и настройки. Задания по английскому языку специально оставлены на английском.
- Страница `/support` содержит FAQ и Telegram-контакт. Личный телефон не публикуется по умолчанию.
- Telegram-бот с FAQ, заявками, предложениями идей и ответами администратора теперь находится в отдельном проекте `MistakeDNA-telegram-bot`. Инструкция: `TELEGRAM_SETUP.md`.
- Убрана проблема, из-за которой на отдельных темах не оставалось вопросов для WhyChain: новые вопросы автоматически дополняются при обновлении проекта.
- Список исправлений и ограничения: **`UPGRADE_NOTES.md`**. Результаты проверки: **`QA_REPORT.md`**. Не перезаписывай свою старую базу, если в ней важные результаты.

## 1. Самый простой запуск на Windows

Установи **Node.js 20.9+** (подойдёт Node 22/24). Открой папку `MistakeDNA` в VS Code, запусти PowerShell/терминал именно из корня проекта, где находится первый `package.json`.

```powershell
npm install
Copy-Item backend\.env.example backend\.env
npm run dev
```

Открой **http://localhost:3000**. Backend работает на **http://localhost:4000/api/health**.

Если команда `Copy-Item` сообщает, что файл уже существует, пропусти её (не перезаписывай свой `.env`).

### Демо-аккаунты в локальном режиме

При пустом `MONGO_URI` и `SEED_DEMO=true` демоданные загружаются автоматически:

| Роль | Email | Пароль |
|---|---|---|
| Ученик | `student@demo.test` | `Demo12345!` |
| Учитель | `teacher@demo.test` | `Demo12345!` |

Код учебной группы: `DEMO2026`. Можно зарегистрировать и свой аккаунт ученика. Демопароли **только для локального тестирования**, не используй их в реальном сервисе. Локальные данные сохраняются в `backend/.data/dev.json`; удаление этого файла сбросит данные и повторно создаст примеры при запуске.

## 2. Подключение MongoDB

1. Запусти локальный MongoDB или создай кластер MongoDB Atlas.
2. Открой `backend/.env` и вставь валидный URI:

```env
MONGO_URI=mongodb://127.0.0.1:27017/mistakedna
```

3. Перезапусти `npm run dev`. В консоли backend появится `✅ MongoDB connected`.

Для MongoDB Atlas URI начинается с `mongodb+srv://`. Укажи свой логин/пароль, разреши доступ к кластеру в Atlas Network Access. Пароль с символами `@`, `#`, `/` и т. п. должен быть URL-кодирован. **Никогда не выкладывай строку подключения и `.env` на GitHub.**

**Важно:** локальный JSON и MongoDB — два разных хранилища. При переключении данные автоматически не переносятся. Когда установлен `MONGO_URI`, сервер требует успешного подключения к MongoDB и не переключается незаметно обратно в файл. Если получаешь `bad auth`, проверь пользователя БД; `ECONNREFUSED`/`querySrv` — подключение, DNS и сеть. Чтобы снова войти в локальный режим, очисти `MONGO_URI`.

## 3. Необязательный OpenAI API

В `backend/.env`:

```env
OPENAI_API_KEY=sk-...ваш_ключ
OPENAI_MODEL=gpt-4.1-mini
```

После перезапуска на странице результатов теста кнопка **«Объясни проще»** отправит в OpenAI только текст задания, выбранный и верный варианты и базовое правило. Если ключ отсутствует, недоступен или кредитов нет — приложение вернёт проверенное объяснение из базы. OpenAI API может быть платным; проверь условия и баланс на платформе OpenAI. Не вставляй ключ во frontend и не присылай никому.

## 4. Регистрация преподавателя

В учебной демонстрации уже есть аккаунт преподавателя. Чтобы регистрировать новых преподавателей, задай **секретный** код в `backend/.env`:

```env
TEACHER_INVITE_CODE=длинный-приватный-код
```

На странице регистрации выбери роль «Преподаватель», введи этот код. Без него зарегистрироваться преподавателем нельзя. Код не должен быть публичным.

После входа преподаватель может создать группу, получить код приглашения, назначить тест по теме и посмотреть статистику своих учеников. Ученик присоединяется к группе в разделе «План обучения» по коду.

## 5. Основной сценарий демонстрации

1. Зайди как ученик `student@demo.test`.
2. Посмотри **Dashboard**: результаты, график и рекомендации.
3. Перейди в **Practice**, пройди тест по отдельной теме или по всем темам.
4. На результатах увидишь корректные ответы и объяснения. После ошибки нажми **WhyChain**, чтобы ответить на дополнительный вопрос. Можешь также использовать **AI Tutor**.
5. Открой **My DNA**: уровни по шести темам, частотные ошибки и сравнение попыток на одной теме.
6. В **Study Plan** выбери рекомендованную тему. Для повторений показываются предлагаемые даты.
7. Перейди в другой браузер/инкогнито и войди как учитель `teacher@demo.test` — открой **Teacher Panel**, посмотри класс, карту тем и назначь упражнение.
8. Вернись учеником: в Study Plan появится задание преподавателя, его можно выполнить.

## 6. Структура проекта

```text
MistakeDNA/
├─ package.json                 # npm workspace, общий запуск
├─ .gitignore
├─ README.md
├─ backend/
│  ├─ .env.example              # пример конфигурации
│  ├─ package.json
│  ├─ src/
│  │  ├─ server.js              # Express API + авторизация + AI Tutor
│  │  ├─ storage.js             # MongoDB/локальный JSON
│  │  ├─ seed.js                # загрузка заданий и демоданных
│  │  ├─ questions.js           # 72 отобранных упражнений
│  │  └─ analytics.js           # ErrorDNA + прогресс + учитель
│  ├─ scripts/seed.js
│  └─ test/analytics.test.js
└─ frontend/
   ├─ package.json
   ├─ next.config.mjs            # proxy /api → backend:4000
   ├─ app/
   │  ├─ globals.css
   │  ├─ layout.jsx
   │  ├─ page.jsx                # главная
   │  ├─ login/page.jsx
   │  ├─ register/page.jsx
   │  └─ app/[section]/page.jsx
   ├─ components/
   │  ├─ Home.jsx
   │  ├─ Brand.jsx
   │  ├─ AuthForm.jsx
   │  ├─ Workspace.jsx
   │  └─ WhyFollowup.jsx
   └─ lib/
      ├─ api.js
      └─ i18n.js
```

## 7. Проверка

```powershell
npm run test
npm run build
```

На HTTP API можно открыть `http://localhost:4000/api/health`, результат `{"ok":true,"storage":"local"}` либо `mongodb`. **Тесты аналитики проверяют** структуру вопросов, отсутствие выдуманного процента без данных, повторные ошибки и ограничение отчёта класса. Полную корректность продукта следует проверить с преподавателем и реальными пользователями.

## 8. Частые ошибки

- `Port 3000 is in use` — закрой другой Next.js, использующий порт 3000; аналогично для порта 4000.
- `Cannot find module` — выполни `npm install` из корневой папки, не из `frontend` или `backend` по отдельности.
- `API unreachable` — убедись, что backend запущен на порту 4000; открой `/api/health`.
- `Unauthorized` — войди или зарегистрируй аккаунт. Демо-аккаунты создаются только в локальном демо-режиме.
- `Origin not allowed` — открой сайт через `http://localhost:3000`, а не другой IP/домен, либо настрой `FRONTEND_URL` в backend.
- `bad auth : authentication failed` — MongoDB URI содержит неправильные credentials или auth database.
- `OPENAI_API_KEY` пуст — это нормально. AI Tutor вернёт объяснение из заранее подготовленного набора.
- `npm.ps1 cannot be loaded` — в PowerShell можно использовать `npm.cmd install` и `npm.cmd run dev`, без изменения политики безопасности.

## 9. Продакшен перед публикацией

- Настрой реальную MongoDB, надёжный `JWT_SECRET`, HTTPS и домен/прокси через один origin (`/api`).
- Сохраняй конфиденциальность ответов и соблюдай требования к персональным данным детей.
- Не включай демоданные в production (`NODE_ENV=production`, `SEED_DEMO=false`).
- Добавь подтверждение почты, восстановление доступа, политику хранения/удаления данных, ограничения на объём ответов, аудит безопасности.
- Проверь задания с преподавателем; «выявленная причина ошибки» — предположение, подтверждаемое повторными заданиями, а не медицинская оценка.
- Оплату, рейтинги учеников, пуш-уведомления и генерацию новых тестов **пока не реализовывали**, чтобы не делать пустые обещания.

### Полезные официальные ссылки

- [Next.js](https://nextjs.org/docs/app/getting-started/installation)
- [MongoDB Mongoose](https://mongoosejs.com/docs/connections.html)
- [OpenAI API](https://platform.openai.com/docs/api-reference/responses)

---

## MistakeDNA v1.6

Добавлены рабочие разделы внутри существующих страниц: **Test Builder** (в кабинете учителя), **AI Tutor 2.0** (после ошибок), **Smart Revision** (в панели ученика и учебном плане), **Telegram Student Bot** (в настройках ученика) и **Class Heatmap** (в кабинете учителя). Структуру и права доступа существующих аккаунтов сохраняем; отдельные пустые вкладки не создаём.

Полная инструкция по обновлению и проверке находится в [UPGRADE_v1.6.md](UPGRADE_v1.6.md). Файлы окружения `.env` не изменялись.

## v1.9.1 — Billing, Premium Zone and Admin Control Center

The v1.9.1 implementation adds Free, Premium, Pro and Elite plans, manual receipt checkout, a non-production demo settlement path, a Premium Zone, subscription history/cancellation, backend-enforced monthly answer and AI quotas, notifications, user moderation and an admin audit trail. See `UPGRADE_v1.9.1_BILLING_ADMIN.md` for exact setup and verification steps.

**Important:** the PostgreSQL change is additive and must be reviewed/applied as `backend/migrations/postgres/002_billing_admin_additive.sql` in staging before a PostgreSQL deployment. Do not run production migrations or deploy without separate owner approval. Admin accounts are never created by public registration; `backend/scripts/promote-admin.js` is a manual, approval-gated operator command. Receipt checkout is manual review, not a live payment gateway; Demo settlement is disabled in production.

## Деплой за прокси: TRUST_PROXY

Если фронтенд на Vercel, а API на Render (или за любым другим обратным прокси), задай в окружении бэкенда `TRUST_PROXY` равным числу прокси перед API (обычно `2`). Без этого все посетители выглядят для API как один IP-адрес, и лимиты входа и кодов (25 попыток за 15 минут) становятся общими для всего сайта. Значение `true` намеренно запрещено: оно позволяет подделать IP. Локально переменную оставь пустой.
