const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]));

const copy = {
  verify: {
    ru: {subject: code => `${code} — код подтверждения MistakeDNA`, hello: name => `Привет, ${name}!`, line: 'Твой код для подтверждения email:', note: 'Код действует 10 минут. Если это был не ты, просто проигнорируй письмо.'},
    uz: {subject: code => `${code} — MistakeDNA tasdiqlash kodi`, hello: name => `Salom, ${name}!`, line: 'Emailni tasdiqlash kodingiz:', note: 'Kod 10 daqiqa amal qiladi. Agar bu siz bo‘lmasangiz, xatga e’tibor bermang.'},
    en: {subject: code => `${code} is your MistakeDNA verification code`, hello: name => `Hi ${name},`, line: 'Your email verification code:', note: 'The code is valid for 10 minutes. If this was not you, just ignore this email.'},
  },
  reset: {
    ru: {subject: code => `${code} — код для сброса пароля MistakeDNA`, hello: name => `Привет, ${name}!`, line: 'Твой код для сброса пароля:', note: 'Код действует 10 минут. Если ты не просил сброс, ничего делать не нужно: пароль не изменится.'},
    uz: {subject: code => `${code} — MistakeDNA parolini tiklash kodi`, hello: name => `Salom, ${name}!`, line: 'Parolni tiklash kodingiz:', note: 'Kod 10 daqiqa amal qiladi. Siz so‘ramagan bo‘lsangiz, hech narsa qilmang: parol o‘zgarmaydi.'},
    en: {subject: code => `${code} is your MistakeDNA password reset code`, hello: name => `Hi ${name},`, line: 'Your password reset code:', note: 'The code is valid for 10 minutes. If you did not ask for it, do nothing: your password stays the same.'},
  },
};

export function codeEmail({kind, locale, name, code}) {
  const c = (copy[kind] || copy.verify)[locale] || copy[kind].ru;
  const text = `${c.hello(name)}\n\n${c.line}\n\n${code}\n\n${c.note}\n\nMistakeDNA`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#1b2032">
<h2 style="margin:0 0 12px">${escapeHtml(c.hello(name))}</h2>
<p style="margin:0 0 16px">${escapeHtml(c.line)}</p>
<p style="font-size:34px;letter-spacing:8px;font-weight:700;background:#f1efff;border-radius:12px;padding:16px;text-align:center;margin:0 0 16px">${escapeHtml(code)}</p>
<p style="color:#666;font-size:13px;margin:0">${escapeHtml(c.note)}</p></div>`;
  return {subject: c.subject(code), text, html};
}
