// Texts and helpers shared by the admin center, the billing page, the login form and the "banned" screen.
// Every text exists in Russian, Uzbek and English. Dates and money follow the chosen language.

const tags = {ru: 'ru-RU', uz: 'uz-UZ', en: 'en-GB'};
const pick = locale => (tags[locale] ? locale : 'ru');

export function formatDate(value, locale = 'ru', withTime = false) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return '';
  const options = withTime
    ? {day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'}
    : {day: 'numeric', month: 'long', year: 'numeric'};
  try { return new Intl.DateTimeFormat(tags[pick(locale)], options).format(date); }
  catch { return date.toLocaleString(); }
}

export function formatShortDate(value, locale = 'ru', withTime = false) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return '';
  const options = withTime
    ? {day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'}
    : {day: '2-digit', month: '2-digit', year: 'numeric'};
  try { return new Intl.DateTimeFormat(tags[pick(locale)], options).format(date); }
  catch { return date.toLocaleString(); }
}

export function formatMoney(amount, locale = 'ru') {
  return `${new Intl.NumberFormat(tags[pick(locale)]).format(amount || 0)} UZS`;
}

export function daysLeft(endsAt) {
  const ms = Date.parse(endsAt) - Date.now();
  return Number.isFinite(ms) ? Math.max(0, Math.ceil(ms / 86400000)) : 0;
}

// "1 день", "2 дня", "5 дней" / "1 kun" / "1 day", "2 days"
export function daysText(count, locale = 'ru') {
  const n = Math.abs(Math.round(count));
  if (locale === 'uz') return `${n} kun`;
  if (locale === 'en') return `${n} ${n === 1 ? 'day' : 'days'}`;
  const last = n % 10, two = n % 100;
  const word = two >= 11 && two <= 14 ? 'дней' : last === 1 ? 'день' : last >= 2 && last <= 4 ? 'дня' : 'дней';
  return `${n} ${word}`;
}

export function hoursText(count, locale = 'ru') {
  const n = Math.abs(Math.round(count));
  if (locale === 'uz') return `${n} soat`;
  if (locale === 'en') return `${n} ${n === 1 ? 'hour' : 'hours'}`;
  const last = n % 10, two = n % 100;
  const word = two >= 11 && two <= 14 ? 'часов' : last === 1 ? 'час' : last >= 2 && last <= 4 ? 'часа' : 'часов';
  return `${n} ${word}`;
}

const banWords = {
  ru: {
    title: 'Аккаунт заблокирован',
    until: date => `Ваш аккаунт заблокирован до ${date}.`,
    permanent: 'Ваш аккаунт заблокирован без ограничения по сроку.',
    reason: text => `Причина: ${text}`,
    help: 'Если считаешь, что это ошибка, напиши в поддержку.',
    back: 'После этого времени доступ вернётся автоматически.',
    logout: 'Выйти'
  },
  uz: {
    title: 'Akkaunt bloklangan',
    until: date => `Akkauntingiz ${date} gacha bloklangan.`,
    permanent: 'Akkauntingiz muddatsiz bloklangan.',
    reason: text => `Sabab: ${text}`,
    help: 'Agar bu xato deb hisoblasangiz, yordam xizmatiga yozing.',
    back: 'Bu vaqtdan keyin kirish avtomatik tiklanadi.',
    logout: 'Chiqish'
  },
  en: {
    title: 'Account banned',
    until: date => `Your account is banned until ${date}.`,
    permanent: 'Your account is banned with no end date.',
    reason: text => `Reason: ${text}`,
    help: 'If you think this is a mistake, contact support.',
    back: 'Access returns automatically after that time.',
    logout: 'Log out'
  }
};

// The text a banned person reads. "ban" is {permanent, until, reason} from the server.
export function banMessage(ban, locale = 'ru') {
  const w = banWords[pick(locale)];
  if (!ban) return {title: w.title, lines: [w.help], logout: w.logout};
  const lines = [ban.permanent || !ban.until ? w.permanent : w.until(formatDate(ban.until, locale, true))];
  if (ban.reason) lines.push(w.reason(ban.reason));
  lines.push(ban.permanent || !ban.until ? w.help : `${w.back} ${w.help}`);
  return {title: w.title, lines, logout: w.logout};
}

export const banText = (ban, locale = 'ru') => banMessage(ban, locale).lines.join(' ');

const planWords = {
  ru: {
    freePlan: 'Бесплатный тариф', activeUntil: 'Действует до', left: 'Осталось', ends: 'Заканчивается',
    sourceAdmin: 'Выдан администратором', sourceReceipt: 'Оплачен по чеку', sourceDemo: 'Тестовая активация',
    noPaid: 'Платного тарифа нет', renewOff: 'Автопродление отключено', today: 'Заканчивается сегодня',
    started: 'Начало', until: 'Конец', chip: (plan, days) => `${plan} · ${days}`
  },
  uz: {
    freePlan: 'Bepul tarif', activeUntil: 'Amal qilish muddati', left: 'Qoldi', ends: 'Tugaydi',
    sourceAdmin: 'Administrator tomonidan berilgan', sourceReceipt: 'Chek bo‘yicha to‘langan', sourceDemo: 'Sinov faollashtirish',
    noPaid: 'Pullik tarif yo‘q', renewOff: 'Avtouzaytirish o‘chirilgan', today: 'Bugun tugaydi',
    started: 'Boshlanishi', until: 'Tugashi', chip: (plan, days) => `${plan} · ${days}`
  },
  en: {
    freePlan: 'Free plan', activeUntil: 'Active until', left: 'Left', ends: 'Ends',
    sourceAdmin: 'Given by the administrator', sourceReceipt: 'Paid by receipt', sourceDemo: 'Test activation',
    noPaid: 'No paid plan', renewOff: 'Auto-renewal is off', today: 'Ends today',
    started: 'Started', until: 'Ends', chip: (plan, days) => `${plan} · ${days}`
  }
};
export const planWord = (locale, key) => planWords[pick(locale)][key];
export const planSourceText = (source, locale) => {
  const w = planWords[pick(locale)];
  return source === 'admin' ? w.sourceAdmin : source === 'demo' ? w.sourceDemo : w.sourceReceipt;
};
export function leftText(endsAt, locale = 'ru') {
  const days = daysLeft(endsAt);
  const w = planWords[pick(locale)];
  return days <= 0 ? w.today : `${w.left}: ${daysText(days, locale)}`;
}

// ---- Notifications ----
// The server saves a Russian text for every notification, so the app shows its own text by the notification key.
const planOf = n => n.metadata?.plan || String(n.message || '').match(/\b(Premium|Pro|Elite)\b/)?.[1] || '';
const notes = {
  order_created: {
    ru: ['Заказ создан', p => `Заказ ${p.plan} создан. Загрузите чек для проверки.`],
    uz: ['Buyurtma yaratildi', p => `${p.plan} buyurtmasi yaratildi. Tekshiruv uchun chekni yuklang.`],
    en: ['Order created', p => `Your ${p.plan} order is created. Upload the receipt for review.`]
  },
  receipt_sent: {
    ru: ['Чек отправлен', () => 'Чек получен и ожидает проверки.'],
    uz: ['Chek yuborildi', () => 'Chek qabul qilindi va tekshiruvni kutmoqda.'],
    en: ['Receipt sent', () => 'We received your receipt and it is waiting for review.']
  },
  receipt_rejected: {
    ru: ['Чек отклонён', () => 'Проверьте чек и отправьте его повторно.'],
    uz: ['Chek rad etildi', () => 'Chekni tekshirib, qayta yuboring.'],
    en: ['Receipt rejected', () => 'Please check the receipt and send it again.']
  },
  payment_approved: {
    ru: ['Оплата подтверждена', p => `Тариф ${p.plan} активирован${p.date ? ` до ${p.date}` : ''}.`],
    uz: ['To‘lov tasdiqlandi', p => `${p.plan} tarifi faollashtirildi${p.date ? `, amal qilish muddati: ${p.date}` : ''}.`],
    en: ['Payment confirmed', p => `The ${p.plan} plan is active${p.date ? ` until ${p.date}` : ''}.`]
  },
  auto_renew_off: {
    ru: ['Автопродление отключено', () => 'Доступ сохранится до конца оплаченного периода.'],
    uz: ['Avtouzaytirish o‘chirildi', () => 'Kirish to‘langan davr oxirigacha saqlanadi.'],
    en: ['Auto-renewal is off', () => 'Your access stays until the end of the paid period.']
  },
  demo_activated: {
    ru: ['Тестовая подписка активирована', p => `${p.plan} активирован в тестовом режиме. Реального платежа не было.`],
    uz: ['Sinov obunasi faollashtirildi', p => `${p.plan} sinov rejimida faollashtirildi. Haqiqiy to‘lov bo‘lmadi.`],
    en: ['Test subscription activated', p => `${p.plan} was activated in test mode. No real payment was made.`]
  },
  premium_granted: {
    ru: ['Вам выдан тариф', p => `Администратор выдал вам тариф ${p.plan}${p.date ? `. Он действует до ${p.date}` : ''}.`],
    uz: ['Sizga tarif berildi', p => `Administrator sizga ${p.plan} tarifini berdi${p.date ? `. U ${p.date} gacha amal qiladi` : ''}.`],
    en: ['A plan was given to you', p => `The administrator gave you the ${p.plan} plan${p.date ? `. It is valid until ${p.date}` : ''}.`]
  },
  premium_extended: {
    ru: ['Тариф продлён', p => `Тариф ${p.plan} продлён${p.date ? ` до ${p.date}` : ''}.`],
    uz: ['Tarif uzaytirildi', p => `${p.plan} tarifi uzaytirildi${p.date ? `, yangi muddat: ${p.date}` : ''}.`],
    en: ['Plan extended', p => `The ${p.plan} plan was extended${p.date ? ` until ${p.date}` : ''}.`]
  },
  premium_revoked: {
    ru: ['Тариф отключён', () => 'Администратор отключил ваш платный тариф. Сейчас действует тариф Free.'],
    uz: ['Tarif o‘chirildi', () => 'Administrator pullik tarifingizni o‘chirdi. Hozir Free tarifi amal qiladi.'],
    en: ['Plan removed', () => 'The administrator removed your paid plan. You are now on the Free plan.']
  },
  account_banned: {
    ru: ['Аккаунт заблокирован', (p, n, locale) => banText(n.metadata ? {permanent: !!n.metadata.permanent, until: n.metadata.until, reason: n.metadata.reason} : null, locale)],
    uz: ['Akkaunt bloklandi', (p, n, locale) => banText(n.metadata ? {permanent: !!n.metadata.permanent, until: n.metadata.until, reason: n.metadata.reason} : null, locale)],
    en: ['Account banned', (p, n, locale) => banText(n.metadata ? {permanent: !!n.metadata.permanent, until: n.metadata.until, reason: n.metadata.reason} : null, locale)]
  },
  account_unbanned: {
    ru: ['Доступ восстановлен', () => 'Ограничение с вашего аккаунта снято.'],
    uz: ['Kirish tiklandi', () => 'Akkauntingizdagi cheklov olib tashlandi.'],
    en: ['Access restored', () => 'The restriction on your account has been lifted.']
  }
};
// Notifications saved before keys existed are recognised by their Russian title.
const oldTitles = {
  'Заказ создан': 'order_created', 'Чек отправлен': 'receipt_sent', 'Чек отклонён': 'receipt_rejected',
  'Оплата подтверждена': 'payment_approved', 'Автопродление отключено': 'auto_renew_off',
  'Тестовая подписка активирована': 'demo_activated', 'Доступ временно ограничен': 'account_banned'
};

export function notificationText(n, locale = 'ru') {
  const key = n?.metadata?.key || oldTitles[n?.title];
  const entry = key && notes[key]?.[pick(locale)];
  if (!entry) return {title: n?.title || '', message: n?.message || ''};
  const plan = planOf(n);
  const needsPlan = ['order_created', 'payment_approved', 'demo_activated', 'premium_granted', 'premium_extended'].includes(key);
  if (needsPlan && !plan) return {title: entry[0], message: n.message || ''};
  const date = n.metadata?.endsAt ? formatDate(n.metadata.endsAt, locale) : '';
  const message = entry[1]({plan, date}, n, pick(locale));
  return {title: entry[0], message};
}

// ---- Admin center ----
const A = {
  ru: {
    eyebrow: 'MISTAKEDNA · ДОСТУП ОГРАНИЧЕН', title: 'Центр управления', sub: 'Пользователи, подписки, платежи, модерация и журнал действий.',
    refresh: 'Обновить', loading: 'Загрузка центра управления…',
    stUsers: 'Пользователи', stPremium: 'С платным тарифом', stPending: 'Ждут оплату', stBanned: 'Заблокированы', stReceipts: 'Чеки',
    tabUsers: 'Пользователи', tabPayments: 'Платежи', tabPlans: 'Тарифы', tabModeration: 'Модерация', tabAudit: 'Журнал',
    search: 'Поиск по имени или email', fAll: 'Все', fBanned: 'Заблокированные', fPaid: 'С тарифом', fFree: 'Без тарифа',
    none: 'Никого не найдено.', role: {student: 'Ученик', teacher: 'Преподаватель', admin: 'Администратор'},
    free: 'Free', until: 'до', bannedUntil: 'Бан до', bannedForever: 'Бан навсегда',
    btnPlan: 'Тариф', btnBan: 'Забанить', btnUnban: 'Снять бан', close: 'Закрыть',
    planFor: name => `Тариф для ${name}`, planNow: 'Сейчас', planNoneNow: 'Платного тарифа нет',
    planPick: 'Какой тариф', planDays: 'На сколько дней', planCustom: 'Свой срок, дней',
    grant: 'Выдать тариф', grantHint: 'Заменит текущий тариф и начнётся сразу.', extend: days => `Продлить на ${days}`, extendHint: 'Добавит дни к текущему тарифу.', revoke: 'Забрать тариф',
    planDone: (plan, date) => `Готово: ${plan}, действует до ${date}.`, revokeDone: 'Платный тариф отключён.',
    banFor: name => `Блокировка: ${name}`, banLength: 'На какой срок', banCustom: 'Свой срок, часов', banForever: 'Навсегда',
    banReason: 'Причина (её увидит пользователь)', banPreview: 'Пользователь прочитает:', banConfirm: 'Забанить', banDone: 'Пользователь заблокирован.', unbanDone: 'Бан снят.',
    h1: '1 час', d1: '1 день', d3: '3 дня', d7: '7 дней', d30: '30 дней', preset7: '7 дней', preset30: '30 дней', preset90: '90 дней', preset180: '180 дней', preset365: '365 дней',
    payments: 'Проверка платежей', viewReceipt: 'Посмотреть чек', awaiting: 'Ожидает чек', reject: 'Отклонить', approve: 'Подтвердить', popup: 'Разреши всплывающее окно, чтобы открыть чек.', noPayments: 'Платежей пока нет.',
    plans: 'Управление тарифами', freeLabel: 'Бесплатно', priceOf: name => `Цена ${name}`,
    moderation: 'Модерация', report: 'Жалоба на вопрос', ticket: 'Обращение в поддержку', noModeration: 'Жалоб и обращений нет.',
    audit: 'Журнал действий', noAudit: 'Действий пока нет.',
    payStatus: {pending_receipt: 'Ожидает чек', under_review: 'На проверке', approved: 'Подтверждена', rejected: 'Отклонена', cancelled: 'Отменена', demo_paid: 'Тестовая оплата'},
    modStatus: {open: 'Открыто', reviewing: 'В работе', resolved: 'Решено', dismissed: 'Отклонено'},
    actions: {payment_approve: 'Платёж подтверждён', payment_reject: 'Платёж отклонён', plan_updated: 'Тариф изменён', user_status_changed: 'Статус пользователя изменён', moderation_status_changed: 'Статус обращения изменён', subscription_granted: 'Тариф выдан', subscription_extended: 'Тариф продлён', subscription_revoked: 'Тариф забран'},
    targets: {payment: 'платёж', plan: 'тариф', user: 'пользователь', report: 'жалоба', ticket: 'обращение'}
  },
  uz: {
    eyebrow: 'MISTAKEDNA · CHEKLANGAN KIRISH', title: 'Boshqaruv markazi', sub: 'Foydalanuvchilar, obunalar, to‘lovlar, moderatsiya va harakatlar jurnali.',
    refresh: 'Yangilash', loading: 'Boshqaruv markazi yuklanmoqda…',
    stUsers: 'Foydalanuvchilar', stPremium: 'Pullik tarifdagilar', stPending: 'To‘lov kutilmoqda', stBanned: 'Bloklanganlar', stReceipts: 'Cheklar',
    tabUsers: 'Foydalanuvchilar', tabPayments: 'To‘lovlar', tabPlans: 'Tariflar', tabModeration: 'Moderatsiya', tabAudit: 'Jurnal',
    search: 'Ism yoki email bo‘yicha qidirish', fAll: 'Hammasi', fBanned: 'Bloklanganlar', fPaid: 'Tarifli', fFree: 'Tarifsiz',
    none: 'Hech kim topilmadi.', role: {student: 'O‘quvchi', teacher: 'O‘qituvchi', admin: 'Administrator'},
    free: 'Free', until: 'gacha', bannedUntil: 'Blok muddati', bannedForever: 'Muddatsiz blok',
    btnPlan: 'Tarif', btnBan: 'Bloklash', btnUnban: 'Blokni olib tashlash', close: 'Yopish',
    planFor: name => `${name} uchun tarif`, planNow: 'Hozir', planNoneNow: 'Pullik tarif yo‘q',
    planPick: 'Qaysi tarif', planDays: 'Necha kunga', planCustom: 'O‘z muddati, kun',
    grant: 'Tarif berish', grantHint: 'Joriy tarifni almashtiradi va darhol boshlanadi.', extend: days => `${days}ga uzaytirish`, extendHint: 'Joriy tarifga kunlar qo‘shadi.', revoke: 'Tarifni olib qo‘yish',
    planDone: (plan, date) => `Tayyor: ${plan}, ${date} gacha amal qiladi.`, revokeDone: 'Pullik tarif o‘chirildi.',
    banFor: name => `Bloklash: ${name}`, banLength: 'Qancha muddatga', banCustom: 'O‘z muddati, soat', banForever: 'Muddatsiz',
    banReason: 'Sabab (foydalanuvchi ko‘radi)', banPreview: 'Foydalanuvchi shuni o‘qiydi:', banConfirm: 'Bloklash', banDone: 'Foydalanuvchi bloklandi.', unbanDone: 'Blok olib tashlandi.',
    h1: '1 soat', d1: '1 kun', d3: '3 kun', d7: '7 kun', d30: '30 kun', preset7: '7 kun', preset30: '30 kun', preset90: '90 kun', preset180: '180 kun', preset365: '365 kun',
    payments: 'To‘lovlarni tekshirish', viewReceipt: 'Chekni ko‘rish', awaiting: 'Chek kutilmoqda', reject: 'Rad etish', approve: 'Tasdiqlash', popup: 'Chekni ochish uchun qalqib chiquvchi oynaga ruxsat bering.', noPayments: 'Hozircha to‘lovlar yo‘q.',
    plans: 'Tariflarni boshqarish', freeLabel: 'Bepul', priceOf: name => `${name} narxi`,
    moderation: 'Moderatsiya', report: 'Savol bo‘yicha shikoyat', ticket: 'Yordamga murojaat', noModeration: 'Shikoyat va murojaatlar yo‘q.',
    audit: 'Harakatlar jurnali', noAudit: 'Hozircha harakatlar yo‘q.',
    payStatus: {pending_receipt: 'Chek kutilmoqda', under_review: 'Tekshirilmoqda', approved: 'Tasdiqlandi', rejected: 'Rad etildi', cancelled: 'Bekor qilindi', demo_paid: 'Sinov to‘lovi'},
    modStatus: {open: 'Ochiq', reviewing: 'Ko‘rib chiqilmoqda', resolved: 'Hal qilindi', dismissed: 'Rad etildi'},
    actions: {payment_approve: 'To‘lov tasdiqlandi', payment_reject: 'To‘lov rad etildi', plan_updated: 'Tarif o‘zgartirildi', user_status_changed: 'Foydalanuvchi holati o‘zgardi', moderation_status_changed: 'Murojaat holati o‘zgardi', subscription_granted: 'Tarif berildi', subscription_extended: 'Tarif uzaytirildi', subscription_revoked: 'Tarif olib qo‘yildi'},
    targets: {payment: 'to‘lov', plan: 'tarif', user: 'foydalanuvchi', report: 'shikoyat', ticket: 'murojaat'}
  },
  en: {
    eyebrow: 'MISTAKEDNA · RESTRICTED', title: 'Admin Control Center', sub: 'Users, subscriptions, payments, moderation and the action log.',
    refresh: 'Refresh', loading: 'Loading the control center…',
    stUsers: 'Users', stPremium: 'On a paid plan', stPending: 'Awaiting payment', stBanned: 'Banned', stReceipts: 'Receipts',
    tabUsers: 'Users', tabPayments: 'Payments', tabPlans: 'Plans', tabModeration: 'Moderation', tabAudit: 'Log',
    search: 'Search by name or email', fAll: 'All', fBanned: 'Banned', fPaid: 'With a plan', fFree: 'No plan',
    none: 'Nobody found.', role: {student: 'Student', teacher: 'Teacher', admin: 'Administrator'},
    free: 'Free', until: 'until', bannedUntil: 'Banned until', bannedForever: 'Banned for good',
    btnPlan: 'Plan', btnBan: 'Ban', btnUnban: 'Lift ban', close: 'Close',
    planFor: name => `Plan for ${name}`, planNow: 'Now', planNoneNow: 'No paid plan',
    planPick: 'Which plan', planDays: 'For how many days', planCustom: 'Custom length, days',
    grant: 'Give plan', grantHint: 'Replaces the current plan and starts right away.', extend: days => `Extend by ${days}`, extendHint: 'Adds days to the current plan.', revoke: 'Take plan away',
    planDone: (plan, date) => `Done: ${plan}, valid until ${date}.`, revokeDone: 'The paid plan was removed.',
    banFor: name => `Ban: ${name}`, banLength: 'For how long', banCustom: 'Custom length, hours', banForever: 'Forever',
    banReason: 'Reason (the user will see it)', banPreview: 'The user will read:', banConfirm: 'Ban user', banDone: 'The user is banned.', unbanDone: 'The ban was lifted.',
    h1: '1 hour', d1: '1 day', d3: '3 days', d7: '7 days', d30: '30 days', preset7: '7 days', preset30: '30 days', preset90: '90 days', preset180: '180 days', preset365: '365 days',
    payments: 'Payment review', viewReceipt: 'View receipt', awaiting: 'Awaiting receipt', reject: 'Reject', approve: 'Approve', popup: 'Allow pop-ups to open the receipt.', noPayments: 'No payments yet.',
    plans: 'Plan management', freeLabel: 'Free', priceOf: name => `${name} price`,
    moderation: 'Moderation', report: 'Question report', ticket: 'Support ticket', noModeration: 'No reports or tickets.',
    audit: 'Action log', noAudit: 'No actions yet.',
    payStatus: {pending_receipt: 'Awaiting receipt', under_review: 'Under review', approved: 'Approved', rejected: 'Rejected', cancelled: 'Cancelled', demo_paid: 'Test payment'},
    modStatus: {open: 'Open', reviewing: 'In progress', resolved: 'Resolved', dismissed: 'Dismissed'},
    actions: {payment_approve: 'Payment approved', payment_reject: 'Payment rejected', plan_updated: 'Plan changed', user_status_changed: 'User status changed', moderation_status_changed: 'Ticket status changed', subscription_granted: 'Plan given', subscription_extended: 'Plan extended', subscription_revoked: 'Plan removed'},
    targets: {payment: 'payment', plan: 'plan', user: 'user', report: 'report', ticket: 'ticket'}
  }
};
export const adminCopy = locale => A[pick(locale)];
