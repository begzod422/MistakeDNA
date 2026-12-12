// Pure helpers used in the API and covered by tests.
export function normalizeFrontendOrigin(value) {
  const raw = String(value || '').trim() || 'http://localhost:3000';
  try {
    const u = new URL(raw);
    if (!['http:', 'https:'].includes(u.protocol)) throw Error('invalid origin');
    return u.origin;
  } catch {
    throw new Error('FRONTEND_URL must be a full http:// or https:// address');
  }
}

export function connectionState(modeOrMongo, readyState) {
  // Boolean form is retained for compatibility with v1.9 tests and callers.
  const mode = typeof modeOrMongo === 'boolean'
    ? (modeOrMongo ? 'mongodb' : 'local')
    : String(modeOrMongo || 'local');
  const ok = mode === 'local' || (mode === 'mongodb' && readyState === 1) ||
    (mode === 'postgresql' && readyState === true);
  return {ok, storage: mode};
}

// FRONTEND_URL may hold several addresses separated by commas.
// In development, localhost, 127.0.0.1 and [::1] on any port are also accepted,
// so the site works no matter which of them the browser is opened on.
export function allowedOrigins(value) {
  const list = String(value || '').split(',').map(x => x.trim()).filter(Boolean);
  return (list.length ? list : ['']).map(normalizeFrontendOrigin);
}

export function isAllowedOrigin(from, allowed, production = false) {
  if (!from) return true;
  if (allowed.includes(from)) return true;
  if (production) return false;
  try {
    const u = new URL(from);
    return ['http:', 'https:'].includes(u.protocol) && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
  } catch {
    return false;
  }
}
