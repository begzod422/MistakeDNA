import {sendMail} from './mail.service.js';
import {codeEmail} from './mail-templates.js';
import {issueCode} from './code.service.js';
import {production} from '../config/env.js';

// Sends a verification or reset code. Resolves to {sent:false, wait} while the resend cooldown is active.
export async function sendCodeEmail(user, purpose) {
  const issued = await issueCode(user, purpose);
  if (!issued.code) return {sent: false, wait: issued.wait};
  const mail = codeEmail({kind: purpose, locale: user.locale || 'ru', name: user.name, code: issued.code});
  try { await sendMail({to: user.email, ...mail}); }
  catch (error) {
    // On a developer machine a broken mail setup should not block testing: the code is printed instead.
    if (!production) console.warn(`\n📧 [mail failed, development only] code for ${user.email}: ${issued.code}\n`);
    throw error;
  }
  return {sent: true};
}
