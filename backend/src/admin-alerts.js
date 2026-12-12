// Registration alerts intentionally exclude names, emails, and other student PII.
export function registrationAlertText(role, at = new Date()) {
  const label = role === 'teacher' ? 'Преподаватель' : 'Ученик';
  const timestamp = new Date(at);
  return `🆕 MistakeDNA — новая регистрация\nРоль: ${label}\nВремя (UTC): ${timestamp.toISOString().replace('T',' ').slice(0,16)}\nЛичные данные не отправляются.`;
}

export async function notifyAdminRegistration(role, options={}) {
  const token = options.token ?? process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = options.chatId ?? process.env.TELEGRAM_SUPPORT_ADMIN_CHAT_ID?.trim();
  const enabled = options.enabled ?? process.env.TELEGRAM_NOTIFY_REGISTRATIONS !== 'false';
  if (!enabled || !token || !chatId) return {sent:false,reason:'not_configured'};
  const fetcher=options.fetcher ?? fetch;
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),5000);
  try {
    const response=await fetcher(`https://api.telegram.org/bot${token}/sendMessage`,{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({chat_id:chatId,text:registrationAlertText(role)}),
      signal:controller.signal,
    });
    if(!response.ok)throw Error('Telegram notification rejected');
    const data=await response.json();
    if(data.ok !== true)throw Error('Telegram notification rejected');
    return {sent:true};
  } finally {clearTimeout(timeout);}
}
