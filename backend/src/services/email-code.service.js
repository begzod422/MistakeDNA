import {sendMail} from './mail.service.js';
import {codeEmail} from './mail-templates.js';
import {issueCode} from './code.service.js';

// Sends a verification or reset code. Resolves to {sent:false, wait} while the resend cooldown is active.
export async function sendCodeEmail(user, purpose) {
  const issued = await issueCode(user, purpose);
  if (!issued.code) return {sent: false, wait: issued.wait};
  const mail = codeEmail({kind: purpose, locale: user.locale || 'ru', name: user.name, code: issued.code});
  await sendMail({to: user.email, ...mail});
  return {sent: true};
}
