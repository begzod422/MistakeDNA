import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';
import {connectMongoWithDnsFallback, mongoConnectionHint, FALLBACK_DNS_SERVERS} from '../src/mongo-dns.js';

const uri = process.env.MONGO_URI?.trim();
console.log('🩺 MistakeDNA — диагностика MongoDB (без вывода пароля и URI)');
if (!uri) {
  console.log('ℹ️ MONGO_URI пуст: используется локальное хранилище.');
} else if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
  console.error('❌ Неверный формат MONGO_URI: должен начинаться с mongodb:// или mongodb+srv://');
  process.exitCode = 1;
} else {
  if (uri.startsWith('mongodb+srv://')) {
    try {
      const host = new URL(uri).hostname;
      const record = `_mongodb._tcp.${host}`;
      try {
        const entries=await dns.promises.resolveSrv(record);
        console.log(`✅ Системный DNS: найдено серверов ${entries.length}`);
      } catch(error) {
        console.warn(`⚠️ Системный DNS: ${error.code || 'ошибка DNS'}`);
        const resolver = new dns.promises.Resolver();
        resolver.setServers(FALLBACK_DNS_SERVERS);
        try {
          const entries=await resolver.resolveSrv(record);
          console.log(`✅ Резервный DNS: найдено серверов ${entries.length}`);
        } catch (retryError) {
          console.warn(`⚠️ Резервный DNS: ${retryError.code || 'ошибка DNS'}`);
        }
      }
    } catch { console.error('❌ Невозможно разобрать адрес кластера MongoDB.'); }
  }
  try {
    await connectMongoWithDnsFallback(uri, {
      connect: connection => mongoose.connect(connection,{serverSelectionTimeoutMS:7000}),
      disconnect: () => mongoose.disconnect(),
    });
    console.log('✅ MongoDB Atlas: подключение успешно');
  } catch(error) {
    console.error('❌ MongoDB: подключение не удалось.');
    console.error('ℹ️', mongoConnectionHint(error));
    process.exitCode=1;
  } finally {
    await mongoose.disconnect().catch(()=>{});
  }
}
