import nodemailer from 'nodemailer';
import {smtp,smtpConfigured} from '../config/env.js';

let transport = null;
let override = null;
// Tests inject a capturing transport instead of talking to a real mail server.
export function setMailTransportForTests(value) { override = value; }

function getTransport() {
  if (override) return override;
  if (!smtpConfigured) return null;
  transport ??= nodemailer.createTransport({host: smtp.host, port: smtp.port, secure: smtp.secure, auth: smtp.user ? {user: smtp.user, pass: smtp.pass} : undefined});
  return transport;
}

// Without SMTP settings (local development only) the message is printed to the server console,
// so the whole flow can be tried without a mail account. Production refuses to start in that state.
export async function sendMail({to, subject, text, html}) {
  const mailer = getTransport();
  if (!mailer) {
    console.log(`\n📧 [SMTP is not configured, printing instead of sending]\n   To: ${to}\n   ${subject}\n   ${text.replace(/\n/g, '\n   ')}\n`);
    return {delivered: false};
  }
  await mailer.sendMail({from: smtp.from, to, subject, text, html});
  return {delivered: true};
}
