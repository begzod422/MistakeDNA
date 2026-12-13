import bcrypt from 'bcryptjs';
import {banInfo,liftExpiredBan} from './ban.service.js';
import {randomUUID} from 'node:crypto';
import {store} from '../storage.js';
import {validateRegistration,passwordError} from '../registration.js';
import {emailVerificationRequired} from '../config/env.js';
import {checkCode,clearCode,isCodeFormat} from './code.service.js';
import {notifyAdminRegistration} from '../admin-alerts.js';
import {ts} from '../utils/http.js';

// Used to keep login time the same whether or not the email exists.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

export async function registerUser(body) {
  const parsed = validateRegistration(body, process.env.TEACHER_INVITE_CODE?.trim() || '');
  if (parsed.error) {
    const forbidden = parsed.error === 'TEACHER_CODE_INVALID' || parsed.error === 'TEACHER_REGISTRATION_DISABLED';
    return {status: forbidden ? 403 : 400, error: parsed.error};
  }
  const {name, email, password, role, locale, acceptTerms} = parsed.value;
  if ((await store.all('users')).some(u => u.email === email)) return {status: 409, error: 'Email already registered'};
  const user = {id: randomUUID(), name, email, passwordHash: await bcrypt.hash(password, 12), role, locale, theme: 'dark', classIds: [], emailVerified: !emailVerificationRequired, createdAt: ts(), ...(acceptTerms ? {termsAcceptedAt: ts()} : {})};
  await store.insert('users', user);
  // Notify the admin without blocking registration or exposing a user's details.
  void notifyAdminRegistration(role).catch(() => console.warn('⚠️ Telegram registration alert was not delivered'));
  return {user};
}

export async function authenticate(email, password) {
  if (typeof email !== 'string' || typeof password !== 'string') return {status: 400, error: 'Invalid credentials'};
  const user = (await store.all('users')).find(u => u.email === email.trim().toLowerCase());
  const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);
  if (!user || !ok) return {status: 401, error: 'Invalid credentials'};
  const ban = banInfo(user);
  if (ban) return {status: 403, error: 'Account suspended', ban};
  await liftExpiredBan(user);
  // Accounts created before email codes existed have no flag and count as verified.
  if (user.emailVerified === false) return {status: 403, error: 'Email not verified', user};
  return {user};
}

const normalizeEmail = value => typeof value === 'string' ? value.trim().toLowerCase() : '';
export const findUserByEmail = async email => {
  const wanted = normalizeEmail(email);
  return wanted ? (await store.all('users')).find(u => u.email === wanted) || null : null;
};

const CODE_FAILURES = {
  invalid: {status: 400, error: 'Invalid code'},
  expired: {status: 400, error: 'Code expired'},
  locked: {status: 429, error: 'Too many attempts'},
};

export async function confirmEmail(email, code) {
  const user = await findUserByEmail(email);
  const outcome = user && user.emailVerified === false ? await checkCode(user, 'verify', code) : 'invalid';
  if (outcome !== 'ok') return CODE_FAILURES[outcome];
  await store.update('users', user.id, {emailVerified: true, emailVerification: null});
  return {user: {...user, emailVerified: true}};
}

export async function resetPassword(email, code, newPassword) {
  const problem = passwordError(newPassword);
  if (problem) return {status: 400, error: problem};
  const user = await findUserByEmail(email);
  const outcome = user ? await checkCode(user, 'reset', code) : 'invalid';
  if (outcome !== 'ok') return CODE_FAILURES[outcome];
  // A new password signs out every device. Proving access to the inbox also verifies the address.
  await store.update('users', user.id, {passwordHash: await bcrypt.hash(newPassword, 12), refreshTokens: [], passwordReset: null, emailVerified: true, emailVerification: null});
  return {ok: true};
}
export {clearCode,isCodeFormat};
