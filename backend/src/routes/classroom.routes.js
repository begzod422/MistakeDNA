import {Router} from 'express';
import {requireUser, studentOnly, teacherOnly} from '../middleware/auth.js';
import {authLimit} from '../middleware/rateLimit.js';
import {chatAccess} from '../middleware/chatAccess.js';
import * as c from '../controllers/classroom.controller.js';

const router = Router();
router.get('/exams/active', requireUser, studentOnly, c.getExamsActive);
router.post('/exams/start', requireUser, studentOnly, authLimit, c.postExamsStart);
router.post('/exams/:id/submit', requireUser, studentOnly, c.postExamsSubmit);
router.get('/chats/:classId/:studentId', requireUser, chatAccess, c.getChats);
router.post('/chats/:classId/:studentId', requireUser, chatAccess, authLimit, c.postChats);
router.post('/teacher/classes/:classId/live', requireUser, teacherOnly, c.postTeacherClassesLive);
router.get('/teacher/classes/:classId/live', requireUser, teacherOnly, c.getTeacherClassesLive);
router.post('/teacher/classes/:classId/live/:id/end', requireUser, teacherOnly, c.postTeacherClassesLiveEnd);
router.get('/live/:code', requireUser, studentOnly, c.getLive);
router.post('/live/:code/submit', requireUser, studentOnly, c.postLiveSubmit);

export default router;
