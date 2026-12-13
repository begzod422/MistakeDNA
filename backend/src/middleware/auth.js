import {store} from '../storage.js';
import {asyncRoute,bad} from '../utils/http.js';
import {verifyAccessToken} from '../services/token.service.js';
import {banInfo,liftExpiredBan} from '../services/ban.service.js';

// Reads the short-lived access token. The client answers "Session expired" by calling /auth/refresh once.
export const requireUser = asyncRoute(async (req, res, next) => {
  const token = req.cookies.md_access;
  if (!token) return bad(res, 401, 'Login required');
  const payload = verifyAccessToken(token);
  if (!payload) return bad(res, 401, 'Session expired');
  let user = await store.byId('users', payload.sub);
  if (!user) return bad(res, 401, 'User missing');
  const ban = banInfo(user);
  if (ban) return bad(res, 403, 'Account suspended', {ban});
  user = await liftExpiredBan(user);
  req.user = user;
  next();
});
export const teacherOnly = (req, res, next) => req.user.role === 'teacher' ? next() : bad(res, 403, 'Teacher access required');
export const studentOnly = (req, res, next) => req.user.role === 'student' ? next() : bad(res, 403, 'Student access required');
