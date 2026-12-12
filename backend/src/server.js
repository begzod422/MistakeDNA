import 'dotenv/config';
import {initializeStore,store,postgresMode} from './storage.js';
import {seed} from './seed.js';
import {mongoConnectionHint} from './mongo-dns.js';
import {runWeeklyDigests} from './v19-weekly.js';
import {createApp} from './app.js';
import {processReminders} from './services/notification.service.js';

export {processReminders};

try {
  await initializeStore();
  if (process.env.SKIP_STARTUP_SEED === 'true') {
    console.log('ℹ️ Startup seed skipped (SKIP_STARTUP_SEED=true); PostgreSQL data remains unchanged.');
  } else {
    await seed();
  }
  const app = createApp();
  const port = Number(process.env.PORT || 4000);
  app.listen(port, () => {
    console.log(`🚀 MistakeDNA API http://localhost:${port}/api/health`);
    if (process.env.TELEGRAM_BOT_TOKEN) {
      const tick = () => processReminders().catch(e => console.warn('Reminder scheduler:', e.message));
      // Run at most once per learner per Tashkent day, avoid flooding on restarts.
      tick(); setInterval(tick, 60 * 60 * 1000).unref();
      // Weekly digest: opt-in, once per calendar week (Asia/Tashkent).
      const weekly = () => runWeeklyDigests(store).catch(e => console.warn('Weekly digest:', e.message));
      weekly(); setInterval(weekly, 6 * 60 * 60 * 1000).unref();
    }
  });
} catch (error) {
  console.error('❌ Startup error:', error.message);
  console.error('ℹ️', postgresMode ? 'Проверь DATABASE_URL, доступность PostgreSQL и наличие таблиц миграции. Не публикуй строку подключения.' : mongoConnectionHint(error));
  process.exit(1);
}
