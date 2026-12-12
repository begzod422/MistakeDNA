import {createHmac,randomInt,timingSafeEqual} from 'node:crypto';
import {store} from '../storage.js';
import {jwtSecret,CODE_TTL_MS,CODE_MAX_ATTEMPTS,CODE_RESEND_MS} from '../config/env.js';

const FIELD = {verify: 'emailVerification', reset: 'passwordReset'};
const hashCode = (purpose, email, code) => createHmac('sha256', jwtSecret).update(`${purpose}:${email}:${code}`).digest();

export const generateCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0');
export const isCodeFormat = value => typeof value === 'string' && /^\d{6}$/.test(value);

// Creates a fresh code and stores only its keyed hash. Returns {wait} (seconds) while the resend cooldown is active.
export async function issueCode(user, purpose) {
  const field = FIELD[purpose];
  const now = Date.now();
  const current = user[field];
  if (current && now - current.sentAt < CODE_RESEND_MS) return {wait: Math.ceil((CODE_RESEND_MS - (now - current.sentAt)) / 1000)};
  const code = generateCode();
  const record = {hash: hashCode(purpose, user.email, code).toString('hex'), expiresAt: now + CODE_TTL_MS, attempts: 0, sentAt: now};
  await store.update('users', user.id, {[field]: record});
  user[field] = record;
  return {code};
}

// Returns 'ok' | 'invalid' | 'expired' | 'locked'. Five wrong guesses lock the code until a new one is requested.
export async function checkCode(user, purpose, code) {
  const field = FIELD[purpose];
  const record = user[field];
  if (!record || !isCodeFormat(code)) return 'invalid';
  if (record.expiresAt <= Date.now()) return 'expired';
  if (record.attempts >= CODE_MAX_ATTEMPTS) return 'locked';
  const expected = Buffer.from(record.hash, 'hex');
  const given = hashCode(purpose, user.email, code);
  if (expected.length === given.length && timingSafeEqual(expected, given)) return 'ok';
  const attempts = record.attempts + 1;
  await store.update('users', user.id, {[field]: {...record, attempts}});
  user[field] = {...record, attempts};
  return attempts >= CODE_MAX_ATTEMPTS ? 'locked' : 'invalid';
}

export const clearCode = (userId, purpose) => store.update('users', userId, {[FIELD[purpose]]: null});
