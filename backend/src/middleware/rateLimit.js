import rateLimit from 'express-rate-limit';

const windowMs = 15 * 60 * 1000;
export const authLimit = rateLimit({windowMs, limit: 25, standardHeaders: 'draft-7', legacyHeaders: false, message: {error: 'Too many attempts. Try later.'}});
// Silent token refresh happens automatically, so it gets a more generous budget than login.
export const refreshLimit = rateLimit({windowMs, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false, message: {error: 'Too many attempts. Try later.'}});
export const aiLimit = rateLimit({windowMs, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false});
// Code entry, resend and password reset: the per-account attempt limit does the fine-grained work, this caps abuse per IP.
export const codeLimit = rateLimit({windowMs, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: {error: 'Too many attempts. Try later.'}});
