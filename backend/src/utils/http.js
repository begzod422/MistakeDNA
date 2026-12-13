export const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
export const bad = (res, code, message, extra = {}) => res.status(code).json({error: message, ...extra});
export const ts = () => new Date().toISOString();
export const shuffle = list => [...list].sort(() => Math.random() - .5);
// Only these fields ever leave the server. Password hashes and refresh-token records never do.
export const safeUser = u => ({id: u.id, name: u.name, email: u.email, role: u.role, locale: u.locale || 'ru', theme: u.theme || 'dark', classIds: u.classIds || []});
