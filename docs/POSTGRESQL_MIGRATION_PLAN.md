# MistakeDNA v1.9.0 — подготовка миграции MongoDB → PostgreSQL

**Источник аудита:** `MistakeDNA_v1.9_FULL_NO_ENV.zip`  
**Дата подготовки:** 4 декабря 2026  
**Статус:** подготовка схемы и runbook; production не переключён; никакие базы не изменялись.

## 1. Выбранный провайдер: Render PostgreSQL

Рекомендую Render PostgreSQL для production, потому что в `docs/deployment.md` v1.9.0 уже описан Express backend как Render Web Service. Backend и PostgreSQL смогут общаться по приватной сети, если принадлежат одному Render workspace и находятся в одном регионе. В backend следует использовать Internal Database URL, а не публичный External URL.

**Важное условие:** сначала открыть Render Dashboard и посмотреть регион существующего backend. Новую базу создать в точно таком же регионе. Render указывает, что регион базы нельзя изменить после создания.

### Почему не Free для production

У бесплатного Render Postgres лимит 1 GB, срок жизни 30 дней, нет managed backups/PITR и нет connection pooling. Это не подходит для долговременного хранения аккаунтов и результатов учеников. На странице Render на дату подготовки платные варианты включают 256 MB за $6/мес., 1 GB за $19/мес. и 2 GB за $40/мес. Для первого production-старта ориентир — 1 GB RAM, но окончательный размер выбирается после нагрузочных тестов и проверки бюджета владельцем проекта.

Render обеспечивает PITR для платных баз: recovery window зависит от workspace plan (3 дня для Hobby, 7 дней для Pro или выше). Восстановление создаёт отдельный экземпляр, который можно проверить до переключения приложения. Дополнительно нужен off-site logical backup.

Neon и Supabase остаются альтернативами, но для текущего backend на Render Render Postgres сокращает инфраструктурные настройки. Бесплатные планы этих сервисов также имеют ограничения по ресурсам/backup/паузе и не являются основанием для хранения единственной копии важных production-данных.

## 2. Аудит v1.9.0 — факты из исходников

- Root package и backend package имеют версию `1.9.0`.
- Backend: Node.js ESM + Express 5; используется Mongoose.
- `docs/deployment.md` описывает frontend на Vercel и backend как Render Web Service.
- Хранилище находится в `backend/src/storage.js`.
- Production storage выбирается через `MONGO_URI`; local development storage — `backend/.data/dev.json`.
- Storage API: `all`, `byId`, `insert`, `update`. В ряде маршрутов API данные загружаются через `all()` и фильтруются в JavaScript.
- В v1.9.0 список коллекций расширен по сравнению с v1.8.2: 20 коллекций.
- Архив `v1.9_FULL_NO_ENV.zip` намеренно не включает `.env*`; пользовательские `.env*` остаются в рабочей копии вне этого update-пакета. `backend/.data/dev.json` в архив также не включён.

## 3. 20 legacy-коллекций v1.9.0

Из массива `names` в `backend/src/storage.js`:

1. `users`
2. `questions`
3. `attempts`
4. `classes`
5. `assignments`
6. `teacherNotes`
7. `teacherTests`
8. `reviewSchedules`
9. `telegramLinks`
10. `examSessions`
11. `liveSessions`
12. `chatMessages`
13. `questionReports`
14. `placementAttempts`
15. `detectiveReviews`
16. `languageSubmissions`
17. `lessonPlans`
18. `questionReviews`
19. `courses`
20. `supportTickets`

Для новых коллекций v1.9.0 источники используют поля `userId`, `attemptId`, `classId`, `questionId`, `createdAt`, `source`, `status`, `telegramChatId` и другие вложенные объекты. В частности, `languageSubmissions` хранит метрики/обратную связь, но исходный текст отправленной работы в рассмотренном коде намеренно не сохраняется.

## 4. Стратегия первой миграции

Файл `backend/migrations/postgres/001_legacy_compat_schema.sql` создаёт отдельную таблицу `mdna_<collection>` для каждой из 20 коллекций. В каждой таблице:

- `id TEXT PRIMARY KEY` — сохраняет исходный ID без преобразования;
- `payload JSONB` — сохраняет все исходные поля, массивы и вложенные структуры;
- дополнительные индексы строятся по полям, которые фактически используются в v1.9 API.

Это переходный compatibility layer. Он снижает риск переписать сразу все маршруты и потерять поля, которые появляются динамически. После успешной миграции следующий этап — постепенная нормализация core сущностей (users, schools, memberships, assignments, attempts, subscriptions) в обычные реляционные таблицы с внешними ключами и ограничениями. Это будет отдельными versioned migrations.

В текущем SQL индексы намеренно не уникальные (кроме первичного ключа ID). До создания уникальных ограничений нужно проверить старые данные на дубликаты email, joinCode и других бизнес-ключей, не исправляя их автоматически.

## 5. Политика окружения и секретов

- Ни один `.env*` не открывать для показа, не создавать, не переименовывать, не изменять и не удалять.
- Существующий `MONGO_URI` оставить без изменений на период копирования, сверки и rollback.
- Новый `DATABASE_URL` задать только в Render Dashboard как защищённую переменную, когда target database будет создана.
- Backend в Render должен использовать Internal Database URL при одинаковом workspace и регионе.
- Migration runner будет читать `MONGO_URI` как источник и `DATABASE_URL` как target из runtime environment, не записывая URI в файлы и не печатая credentials в лог.
- `.env*` в архиве `v1.9_FULL_NO_ENV.zip` отсутствуют; данный migration prep package также не содержит `.env*`.

## 6. План миграции

### A. Read-only preflight

1. Подтвердить, что production-источник — ожидаемый MongoDB Atlas cluster.
2. Получить только counts по 20 коллекциям, не печатая документы и персональные значения.
3. Проверить дубликаты email без учёта регистра, повторные join codes, пустые/невалидные IDs.
4. Проверить ссылки между users, classes, assignments, attempts, tests, support tickets и остальными коллекциями.
5. Сформировать контрольные суммы документов; не включать passwordHash, сообщения, email и другие пользовательские значения в отчёт.
6. Проверить отдельную резервную копию MongoDB до начала записи в target.

### B. Создать Render PostgreSQL

1. Проверить регион текущего backend в Render Dashboard.
2. Создать PostgreSQL в том же регионе и workspace.
3. Для production не использовать Free plan.
4. Сначала использовать отдельную staging/test DB.
5. Выполнить `001_legacy_compat_schema.sql` только после ручной проверки SQL.
6. Добавить `DATABASE_URL` через Render Dashboard; существующие `.env*` не трогать.

### C. Data copy

Будущий runner должен:

- читать MongoDB только read-only запросами;
- не вызывать `delete`, `update`, `drop`, `dropDatabase`, `truncate` или удаление коллекций;
- не создавать локальный дамп с персональными данными;
- сохранять исходный `_id` как текстовый `id`;
- сохранять весь остальной документ в JSONB без переименования полей;
- переносить данные порциями и фиксировать прогресс только по именам коллекций и числам;
- при совпадении ID не перезаписывать существующий target payload молча; сравнить checksum и остановиться при несовпадении.

### D. Verification

По каждой из 20 коллекций сравнить:

- source count и target count;
- наборы ID;
- контрольные суммы нормализованных payload;
- целостность ссылок userId/classId/assignmentId/attemptId и других связей;
- результаты preflight для возможных duplicate business keys.

Несовпадение любого критерия блокирует переключение production.

### E. Staging / compatibility test

1. Добавить PostgreSQL storage adapter отдельно от существующего Mongo adapter.
2. Текущие MongoDB маршруты и API-контракты сначала не менять.
3. Запустить staging backend на копии v1.9 данных.
4. Проверить старые student/teacher/admin аккаунты, вход, практику, attempts, groups, assignments, chat, exams, live sessions, v1.9 Detective, language submissions, lesson plans, question reviews, courses и support tickets.
5. Прогнать backend/frontend/unit/integration/E2E tests.
6. Проверить backup и restore PostgreSQL на новой тестовой базе.

### F. Production cutover — отдельное подтверждение

1. Согласовать короткое окно без новых записей.
2. Выполнить финальную read-only delta copy.
3. Сверить counts, IDs и checksums.
4. Переключить backend на PostgreSQL через Render service environment.
5. Проверить health endpoint, старые аккаунты, роли и основные сценарии учеников/учителей.
6. Оставить MongoDB Atlas нетронутой на rollback-период.
7. Не отключать и не удалять MongoDB без отдельного явного подтверждения пользователя.

## 7. Локальный JSON storage

В документации v1.9 указан `backend/.data/dev.json`, но его нет в архиве. Если файл существует на компьютере пользователя, он должен остаться на месте. Его перенос в локальный PostgreSQL будет отдельной задачей/источником; он не должен смешиваться с production Atlas copy и не должен быть удалён после импорта.

## 8. Что сделано сейчас

- Проведена сверка v1.8.2 и v1.9.0; для миграции выбрана более новая v1.9.0.
- Подготовлена SQL compatibility schema для всех 20 коллекций.
- Подготовлен runbook с выбором Render PostgreSQL и шагами безопасной миграции.
- `storage.js`, API, package dependencies и runtime selection не изменялись.
- Ни MongoDB Atlas, ни локальный JSON store не подключались и не изменялись.
- `.env*` не включены в пакет и не изменялись.

**Следующий этап:** написать PostgreSQL adapter и migration runner в dry-run режиме. В этом этапе MongoDB остаётся рабочим default. Production переключение и отключение MongoDB требуют отдельного подтверждения после успешных проверок.


## 8. Подготовка PostgreSQL Storage Adapter (без переключения)

В v1.9 patch добавлены:
- адаптер `pg` для прежнего контракта `store.all/byId/insert/update`;
- выбор драйвера через `STORAGE_DRIVER=postgres`;
- `DATABASE_URL` как URL соединения; для Render backend в том же регионе использовать Internal Database URL;
- `npm run postgres:doctor` для проверки соединения и наличия 20 таблиц;
- `npm run migration:preflight` — read-only подсчёт документов MongoDB и строк PostgreSQL по 20 коллекциям.

По умолчанию приложение продолжает использовать `MONGO_URI` (если он задан). Одного `DATABASE_URL` недостаточно для переключения. Переключатель `STORAGE_DRIVER=postgres` намеренно не включать до применения SQL на отдельной staging-базе и проверки резервной копии.

`migration:preflight` не копирует данные и ничего не изменяет. Совпадение количества строк — только предварительная проверка; перед production cutover потребуется отдельная идемпотентная миграция с проверкой ID и checksum по каждой записи.

### Порядок следующего теста
1. Развернуть adapter patch в отдельной ветке/preview, не меняя production `STORAGE_DRIVER`.
2. Передать `DATABASE_URL` backend через Render Environment UI (не в код и не в `.env*`). Пока `STORAGE_DRIVER` не задан как `postgres`, приложение остаётся на MongoDB.
3. Применить `001_legacy_compat_schema.sql` только к staging PostgreSQL.
4. Запустить `npm run postgres:doctor`.
5. Запустить `npm run migration:preflight` и сверить 20 счётчиков.
6. Только после отдельного согласования выполнять копирование данных и затем отдельный production cutover.

Не удалять MongoDB, старые учётные данные и `.env*`; не переименовывать и не переписывать `MONGO_URI` в ходе подготовительного этапа.
