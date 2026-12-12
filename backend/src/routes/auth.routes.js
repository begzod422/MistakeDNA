import {Router} from 'express';
import {authLimit,refreshLimit,codeLimit} from '../middleware/rateLimit.js';
import {requireUser} from '../middleware/auth.js';
import * as c from '../controllers/auth.controller.js';

const router = Router();
router.post('/auth/register', authLimit, c.register);
router.post('/auth/login', authLimit, c.login);
router.post('/auth/verify-email', codeLimit, c.verifyEmail);
router.post('/auth/resend-code', codeLimit, c.resendCode);
router.post('/auth/forgot-password', codeLimit, c.forgotPassword);
router.post('/auth/reset-password', codeLimit, c.resetPasswordWithCode);
router.post('/auth/refresh', refreshLimit, c.refresh);
router.post('/auth/logout', c.logout);
router.get('/auth/session', c.session);
router.get('/auth/me', requireUser, c.me);
router.patch('/auth/preferences', requireUser, c.preferences);

export default router;
