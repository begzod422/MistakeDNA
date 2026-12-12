# Разработка без потери данных

- Для обычной разработки достаточно Node.js 20.9+ и `npm install`, затем `npm run dev`.
- Проверьте сервер: `http://localhost:4000/api/health` и сайт: `http://localhost:3000`.
- Перед публикацией: `npm test`, `npm run build`, `npm run check:structure`.
- В `.env`, `.env.local`, `.env.example` и `.env.local.example` не нужно ничего заменять при установке этого обновления. **Обновление не содержит этих файлов**.
- Не удаляйте `backend/.data` и не сбрасывайте коллекции MongoDB.
