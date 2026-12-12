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

// TRUST_PROXY tells Express how many reverse proxies sit in front of the API (for example the Vercel
// proxy and the Render load balancer). Without it every visitor looks like the same IP address, so the
// login and code rate limits become one shared bucket for the whole site.
// Accepts: a number of proxies ("2"), "loopback"/"uniquelocal", or a comma-separated list of subnets.
export function parseTrustProxy(value) {
  const raw = String(value ?? '').trim();
  if (!raw || raw.toLowerCase() === 'false') return false;
  if (/^\d+$/.test(raw)) return Number(raw);
  if (raw.toLowerCase() === 'true') {
    throw new Error('TRUST_PROXY=true would trust any X-Forwarded-For sent by a visitor. Use the number of proxies instead, for example TRUST_PROXY=2');
  }
  return raw.includes(',') ? raw.split(',').map(x => x.trim()).filter(Boolean) : raw;
}
