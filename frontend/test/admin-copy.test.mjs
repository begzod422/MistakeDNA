import test from 'node:test';
import assert from 'node:assert/strict';
import {adminCopy,banMessage,banText,daysText,hoursText,formatDate,formatMoney,leftText,notificationText,planSourceText} from '../lib/admin-copy.js';

const until = '2027-01-20T14:30:00.000Z';

test('a timed ban names the end date, the reason and the way to get help, in every language', () => {
  for (const locale of ['ru', 'uz', 'en']) {
    const text = banText({permanent: false, until, reason: 'Spam'}, locale);
    assert.match(text, /2027/);
    assert.match(text, /Spam/);
    assert.ok(text.length > 60);
  }
  assert.match(banText({permanent: false, until, reason: ''}, 'ru'), /заблокирован до/);
  assert.match(banText({permanent: false, until, reason: ''}, 'uz'), /gacha bloklangan/);
  assert.match(banText({permanent: false, until, reason: ''}, 'en'), /banned until/);
});

test('a permanent ban says there is no end date and does not promise automatic return', () => {
  assert.match(banText({permanent: true, until: null, reason: ''}, 'ru'), /без ограничения по сроку/);
  assert.match(banText({permanent: true, until: null, reason: ''}, 'uz'), /muddatsiz/);
  assert.match(banText({permanent: true, until: null, reason: ''}, 'en'), /no end date/);
  for (const locale of ['ru', 'uz', 'en']) assert.doesNotMatch(banText({permanent: true, until: null, reason: ''}, locale), /автоматически|avtomatik|automatically/);
  assert.match(banText({permanent: false, until, reason: ''}, 'en'), /automatically/);
  assert.ok(banMessage(null, 'ru').title);
});

test('day and hour counts use the right word form', () => {
  const ru = [1, 2, 4, 5, 11, 12, 21, 22, 25, 111].map(n => daysText(n, 'ru'));
  assert.deepEqual(ru, ['1 день', '2 дня', '4 дня', '5 дней', '11 дней', '12 дней', '21 день', '22 дня', '25 дней', '111 дней']);
  assert.equal(daysText(1, 'en'), '1 day');
  assert.equal(daysText(30, 'en'), '30 days');
  assert.equal(daysText(30, 'uz'), '30 kun');
  assert.equal(hoursText(3, 'ru'), '3 часа');
  assert.equal(hoursText(1, 'en'), '1 hour');
});

test('dates and money follow the chosen language', () => {
  assert.match(formatDate(until, 'ru'), /января/);
  assert.match(formatDate(until, 'en'), /January/);
  assert.ok(formatDate(until, 'uz').length > 5);
  assert.match(formatMoney(29000, 'en'), /29,000 UZS/);
  assert.notEqual(formatMoney(29000, 'ru'), formatMoney(29000, 'en'));
});

test('plan time left is written in the chosen language', () => {
  const soon = new Date(Date.now() + 5 * 86400000).toISOString();
  assert.match(leftText(soon, 'ru'), /Осталось: [45] дн/);
  assert.match(leftText(soon, 'uz'), /Qoldi: [45] kun/);
  assert.match(leftText(soon, 'en'), /Left: [45] days/);
  assert.match(planSourceText('admin', 'ru'), /администратор/);
  assert.match(planSourceText('admin', 'en'), /administrator/);
});

test('new notifications are shown in the reader language, whatever Russian text was saved', () => {
  const granted = {title: 'Тариф выдан', message: 'Администратор выдал вам тариф Pro до 2027-01-20.', metadata: {key: 'premium_granted', plan: 'Pro', endsAt: until}};
  assert.match(notificationText(granted, 'en').message, /gave you the Pro plan/);
  assert.match(notificationText(granted, 'uz').message, /Pro tarifini berdi/);
  assert.match(notificationText(granted, 'ru').message, /выдал вам тариф Pro/);
  assert.match(notificationText(granted, 'en').message, /2027/);
  const banned = {title: 'x', message: 'x', metadata: {key: 'account_banned', until, permanent: false, reason: 'Spam'}};
  assert.match(notificationText(banned, 'en').message, /banned until/);
  assert.match(notificationText(banned, 'uz').message, /Spam/);
});

test('notifications saved before keys existed are still translated', () => {
  const old = {title: 'Заказ создан', message: 'Заказ Premium создан. Загрузите чек для проверки.', metadata: {}};
  assert.equal(notificationText(old, 'en').title, 'Order created');
  assert.match(notificationText(old, 'en').message, /Premium/);
  assert.equal(notificationText({title: 'Чек получен', message: 'Что-то своё', metadata: {}}, 'en').message, 'Что-то своё');
  const noPlan = {title: 'Заказ создан', message: 'без названия', metadata: {}};
  assert.equal(notificationText(noPlan, 'en').message, 'без названия');
});

test('the admin dictionary has the same texts in Russian, Uzbek and English', () => {
  const shape = value => value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)])) : typeof value;
  const ru = shape(adminCopy('ru')), uz = shape(adminCopy('uz')), en = shape(adminCopy('en'));
  assert.deepEqual(Object.keys(uz).sort(), Object.keys(ru).sort());
  assert.deepEqual(Object.keys(en).sort(), Object.keys(ru).sort());
  assert.deepEqual(uz, ru);
  assert.deepEqual(en, ru);
  assert.equal(adminCopy('xx'), adminCopy('ru'));
  for (const locale of ['uz', 'en']) {
    const c = adminCopy(locale);
    for (const [key, value] of Object.entries(c)) if (typeof value === 'string') assert.doesNotMatch(value, /[А-Яа-яЁё]/, `${locale}.${key} contains Russian`);
  }
});
