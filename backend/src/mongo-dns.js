// MongoDB Atlas SRV DNS recovery for networks where Node's default resolver
// refuses SRV queries even though public DNS answers correctly.
// Does not change credentials, MongoDB URIs, Atlas IP allowlists or user data.
import dns from 'node:dns';

export const FALLBACK_DNS_SERVERS = Object.freeze(['1.1.1.1', '8.8.8.8']);

export function isMongoSrvDnsError(error, uri = '') {
  if (!/^mongodb\+srv:\/\//i.test(String(uri))) return false;
  const messages = [];
  let item = error;
  for (let i = 0; i < 4 && item; i++, item = item.cause) {
    messages.push(String(item.code || ''), String(item.message || ''));
  }
  const message = messages.join(' ');
  // Don't retry for authentication, Atlas firewall or invalid-URI errors.
  return /(?:querySrv|_mongodb\._tcp\.|resolveSrv)/i.test(message) &&
    /(?:ECONNREFUSED|ETIMEOUT|ESERVFAIL|EAI_AGAIN|ENOTFOUND|ENODATA|NOTFOUND|EREFUSED)/i.test(message);
}

export function mongoConnectionHint(error) {
  const message = String(error?.message || error || '');
  if (isMongoSrvDnsError(error, 'mongodb+srv://cluster'))
    return 'DNS SRV-запрос Atlas не выполнен. Проверь DNS, VPN, адрес кластера; запусти npm run db:doctor.';
  if (/authentication failed|bad auth/i.test(message))
    return 'MongoDB отклонила пароль. Проверь пользователя Database Access и URL-кодирование пароля.';
  if (/IP.*whitelist|Could not connect to any servers|server selection|MongoServerSelectionError/i.test(message))
    return 'Сервер Atlas недоступен. Проверь Atlas Network Access и доступ сервера к порту 27017.';
  if (/Invalid scheme|Invalid connection string|MONGO_URI/i.test(message))
    return 'Проверь формат MONGO_URI (mongodb:// или mongodb+srv://), не публикуя значение.';
  return 'Проверь MongoDB Atlas, интернет и запусти npm run db:doctor для подробной диагностики.';
}

// Dependency injection is used in tests so actual DNS settings stay untouched.
export async function connectMongoWithDnsFallback(uri, {connect, disconnect, resolver = dns, log = console} = {}) {
  if (typeof connect !== 'function') throw new TypeError('MongoDB connect() is required');
  try {
    return await connect(uri);
  } catch (error) {
    if (!isMongoSrvDnsError(error, uri)) throw error;
    const before = resolver.getServers();
    const alternatives = FALLBACK_DNS_SERVERS.filter(x => !before.includes(x));
    if (!alternatives.length) throw error; // Already using these resolvers.
    log.warn('⚠️ DNS MongoDB Atlas недоступен. Повторяю подключение через резервные DNS.');
    try {
      if (disconnect) await disconnect();
      resolver.setServers(FALLBACK_DNS_SERVERS);
      const result = await connect(uri);
      log.info?.('✅ Подключение MongoDB через резервные DNS успешно.');
      return result;
    } catch (retryError) {
      resolver.setServers(before);
      throw retryError;
    }
  }
}
