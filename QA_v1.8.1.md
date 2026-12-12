# Проверки v1.8.1

- Исходник: MistakeDNA v1.8 FULL.
- Автотесты: **73 всего — 72 успешно, 1 пропущен** (интеграционный тест требует Express и MongoDB из npm).
- В том числе новые 7 тестов: конфигурация Telegram, 401, 409, 429, диагностика MongoDB и mock HTTP API.
- Проверка структуры `node scripts/check-structure.mjs`: успешно, обязательные файлы на месте, локальные импорты найдены.
- Node `--check` для стандартных JS/mjs-файлов: успешно.
- Статический разбор JSX/JS через TypeScript parser: **86 файлов**, без parse errors.
- Файлы `backend/.env.example` и `frontend/.env.local.example` в исходнике не изменены; UPDATE_ONLY не содержит `.env*`.
- **Не проверено здесь:** `npm run build` (npm registry недоступен в этой среде), Telegram c реальным токеном, подключение к пользовательской MongoDB и browser E2E.
- Ошибка npm `Lifecycle script bot failed` является лишь итоговой строкой — точная причина находится выше в консоли. `npm run bot:doctor` помогает выявить недоступность Telegram или неверный токен. Конфликт 409 возникает при двух запущенных экземплярах одного бота.
