import nodemailer from 'nodemailer';
import {smtp,smtpConfigured} from '../config/env.js';

let transport = null;
let override = null;
// The site gives up on an API call after 15 seconds, so a mail server that does not answer must fail sooner than that.
// Registration then answers "account created, mail not sent" instead of hanging and looking like a broken service.
let sendTimeoutMs = 10000;
export function setMailTimeoutForTests(ms) { sendTimeoutMs = ms; }
// Tests inject a capturing transport instead of talking to a real mail server.
export function setMailTransportForTests(value) { override = value; }

function getTransport() {
  if (override) return override;
  if (!smtpConfigured) return null;
  transport ??= nodemailer.createTransport({host: smtp.host, port: smtp.port, secure: smtp.secure, auth: smtp.user ? {user: smtp.user, pass: smtp.pass} : undefined, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 10000});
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
  let timer;
  const deadline = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Mail server did not answer in time')), sendTimeoutMs); });
  try { await Promise.race([mailer.sendMail({from: smtp.from, to, subject, text, html}), deadline]); }
  finally { clearTimeout(timer); }
  return {delivered: true};
}
