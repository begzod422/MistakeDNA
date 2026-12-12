import {Router} from 'express';
import {requireUser, studentOnly} from '../middleware/auth.js';
import {authLimit} from '../middleware/rateLimit.js';
import * as c from '../controllers/student.controller.js';

const router = Router();
router.post('/telegram/link-code', requireUser, studentOnly, authLimit, c.postTelegramLinkCode);
router.get('/telegram/status', requireUser, studentOnly, c.getTelegramStatus);
router.post('/telegram/unlink', requireUser, studentOnly, c.postTelegramUnlink);
router.post('/classes/join', requireUser, studentOnly, c.postClassesJoin);
router.post('/classes/leave', requireUser, studentOnly, c.postClassesLeave);
router.get('/classes/my', requireUser, studentOnly, c.getClassesMy);
router.post('/questions/report', requireUser, studentOnly, authLimit, c.postQuestionsReport);

export default router;
