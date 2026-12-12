/**
 * Normalize PostgreSQL connection URLs for the pg/pg-connection-string driver.
 * Render's external and internal PostgreSQL URLs should use verified TLS.
 * Explicit sslmode=disable is retained for local developer databases.
 */
export function normalizePostgresConnectionString(value) {
  const raw = String(value ?? '').trim();
  if (!raw) throw new Error('DATABASE_URL is not configured');

  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error('DATABASE_URL is not a valid URL');
  }

  if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) {
    throw new Error('DATABASE_URL must use postgres:// or postgresql://');
  }

  const sslMode = (parsed.searchParams.get('sslmode') || '').toLowerCase();
  // pg-connection-string currently aliases these modes to verify-full and warns
  // that their semantics will change in a future major version. Make the current
  // secure behavior explicit so builds and runtime do not depend on that alias.
  if (!sslMode || ['prefer', 'require', 'verify-ca'].includes(sslMode)) {
    parsed.searchParams.set('sslmode', 'verify-full');
  }

  return parsed.toString();
}
