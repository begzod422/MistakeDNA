import {allowedOrigins} from '../runtime-config.js';
import {mongoMode,postgresMode} from '../storage.js';

export const origins = allowedOrigins(process.env.FRONTEND_URL);
export const origin = origins[0];
export const production = process.env.NODE_ENV === 'production';
export const jwtSecret = process.env.JWT_SECRET || (production ? null : 'LOCAL_DEV_ONLY_CHANGE_ME_32_CHARACTERS_LONG');
if (!jwtSecret || jwtSecret.length < 32) throw new Error('Set a strong JWT_SECRET (32+ characters) in backend/.env');
if (production && !mongoMode && !postgresMode) throw new Error('Production requires MONGO_URI or STORAGE_DRIVER=postgres with DATABASE_URL');
// Refresh tokens are signed with a separate secret so a leaked access secret cannot mint refresh tokens.
export const refreshSecret = process.env.JWT_REFRESH_SECRET || `${jwtSecret}.refresh`;
export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;
export const MAX_REFRESH_SESSIONS = 5;
export const publicSite = origin.startsWith('https://') ? origin : '';
export const linkTtl = 10 * 60 * 1000;

// ---- Email codes (sign-up verification and password reset) ----
// EMAIL_VERIFICATION=off skips the sign-up code (automated tests, quick local demos).
export const emailVerificationRequired = (process.env.EMAIL_VERIFICATION || 'on').toLowerCase() !== 'off';
export const smtp = {
  host: process.env.SMTP_HOST || '',
  port: Number(process.env.SMTP_PORT || 587),
  user: process.env.SMTP_USER || '',
  pass: process.env.SMTP_PASS || '',
  secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : Number(process.env.SMTP_PORT || 587) === 465,
  from: process.env.MAIL_FROM || process.env.SMTP_USER || '',
};
export const smtpConfigured = Boolean(smtp.host && smtp.from);
if (production && !smtpConfigured) throw new Error('Password reset needs email: set SMTP_HOST, SMTP_USER, SMTP_PASS and MAIL_FROM in backend/.env');
export const CODE_TTL_MS = 10 * 60 * 1000;
export const CODE_MAX_ATTEMPTS = 5;
export const CODE_RESEND_MS = 60 * 1000;
