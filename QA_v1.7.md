# Проверка v1.7

- Node `node --test`: тесты прежних функций и дополнительные тесты v1.7.
- TypeScript syntax parser: JS и JSX файлы проверены на ошибки разбора.
- PostCSS: весь CSS разобран.
- Проверка `.env`: реальные `.env` и `.env.local` отсутствуют в обновлении.
- Не проводились: настоящий `npm run build` (нет доступа к registry.npmjs.org), браузерный E2E, подключение к реальным MongoDB / Telegram / Vercel / Render.

Полный `next build` выполняется пользователем локально перед Git push.
