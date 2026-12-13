import jwt from 'jsonwebtoken';
import {isBanned} from './ban.service.js';
import {createHash,randomUUID,timingSafeEqual} from 'node:crypto';
import {store} from '../storage.js';
import {production,jwtSecret,refreshSecret,ACCESS_TTL_SECONDS,REFRESH_TTL_SECONDS,MAX_REFRESH_SESSIONS} from '../config/env.js';

const sha256 = value => createHash('sha256').update(value).digest();
const sameHash = (a, b) => a.length === b.length && timingSafeEqual(a, b);

const baseCookie = {httpOnly: true, secure: production, sameSite: 'lax'};
export const accessCookie = {...baseCookie, path: '/', maxAge: ACCESS_TTL_SECONDS * 1000};
// The refresh cookie is only ever sent to the auth endpoints.
export const refreshCookie = {...baseCookie, path: '/api/auth', maxAge: REFRESH_TTL_SECONDS * 1000};

export function signAccessToken(user) {
  return jwt.sign({sub: user.id, type: 'access'}, jwtSecret, {expiresIn: ACCESS_TTL_SECONDS, algorithm: 'HS256'});
}
export function verifyAccessToken(token) {
  try {
    const payload = jwt.verify(token, jwtSecret, {algorithms: ['HS256']});
    return payload.type === 'access' ? payload : null;
  } catch { return null; }
}
function verifyRefreshToken(token) {
  try {
    const payload = jwt.verify(token, refreshSecret, {algorithms: ['HS256']});
    return payload.type === 'refresh' && payload.jti ? payload : null;
  } catch { return null; }
}

// Only a SHA-256 hash of each refresh token is stored (inside the user record, one entry per device),
// so a database leak does not give anyone a usable token.
async function createRefreshToken(user) {
  const jti = randomUUID();
  const token = jwt.sign({sub: user.id, jti, type: 'refresh'}, refreshSecret, {expiresIn: REFRESH_TTL_SECONDS, algorithm: 'HS256'});
  const now = Date.now();
  const kept = (user.refreshTokens || []).filter(x => x.expiresAt > now);
  const entry = {jti, hash: sha256(token).toString('hex'), expiresAt: now + REFRESH_TTL_SECONDS * 1000};
  const refreshTokens = [...kept, entry].slice(-MAX_REFRESH_SESSIONS);
  await store.update('users', user.id, {refreshTokens});
  return token;
}

export async function startSession(user) {
  return {access: signAccessToken(user), refresh: await createRefreshToken(user)};
}

// Refresh-token rotation: each token works once. A used, expired or unknown token gets 401.
export async function rotateSession(refreshToken) {
  const payload = typeof refreshToken === 'string' ? verifyRefreshToken(refreshToken) : null;
  if (!payload) return null;
  const user = await store.byId('users', payload.sub);
  if (!user || isBanned(user)) return null;
  const entry = (user.refreshTokens || []).find(x => x.jti === payload.jti);
  if (!entry || entry.expiresAt <= Date.now() || !sameHash(Buffer.from(entry.hash, 'hex'), sha256(refreshToken))) return null;
  const without = (user.refreshTokens || []).filter(x => x.jti !== payload.jti);
  await store.update('users', user.id, {refreshTokens: without});
  const fresh = {...user, refreshTokens: without};
  return {user: fresh, ...(await startSession(fresh))};
}

export async function endSession(refreshToken) {
  const payload = typeof refreshToken === 'string' ? verifyRefreshToken(refreshToken) : null;
  if (!payload) return;
  const user = await store.byId('users', payload.sub);
  if (!user) return;
  await store.update('users', user.id, {refreshTokens: (user.refreshTokens || []).filter(x => x.jti !== payload.jti)});
}

export function setAuthCookies(res, {access, refresh}) {
  res.cookie('md_access', access, accessCookie);
  res.cookie('md_refresh', refresh, refreshCookie);
}
export function clearAuthCookies(res) {
  res.clearCookie('md_access', {...accessCookie, maxAge: undefined});
  res.clearCookie('md_refresh', {...refreshCookie, maxAge: undefined});
  res.clearCookie('md_session', {...accessCookie, maxAge: undefined}); // legacy single-token cookie from v1.9.1 and older
}
