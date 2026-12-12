// Public contact is Telegram. Publish a telephone only when it is a dedicated support line.
const supplied=process.env.NEXT_PUBLIC_SUPPORT_BOT_URL||'';
export const TELEGRAM_BOT_URL=/^https:\/\/t\.me\/[A-Za-z0-9_]{5,32}\/?$/.test(supplied)
 ? supplied : 'https://t.me/MistakeDNA_SupportBot';
export const SUPPORT_NUMBER=(process.env.NEXT_PUBLIC_SUPPORT_PHONE||'').trim();
export const SUPPORT_TEL=SUPPORT_NUMBER?`tel:${SUPPORT_NUMBER.replace(/[^+\d]/g,'')}`:null;
