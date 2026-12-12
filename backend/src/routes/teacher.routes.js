import {Router} from 'express';
import {requireUser, teacherOnly} from '../middleware/auth.js';
import * as c from '../controllers/teacher.controller.js';

const router = Router();
router.get('/teacher/classes', requireUser, teacherOnly, c.getTeacherClasses);
router.post('/teacher/classes', requireUser, teacherOnly, c.postTeacherClasses);
router.get('/teacher/classes/:id/students/:studentId', requireUser, teacherOnly, c.getTeacherClassesStudents);
router.post('/teacher/classes/:id/students/:studentId/assignments', requireUser, teacherOnly, c.postTeacherClassesStudentsAssignments);
router.post('/teacher/classes/:id/tests', requireUser, teacherOnly, c.postTeacherClassesTests);
router.get('/teacher/classes/:id/tests', requireUser, teacherOnly, c.getTeacherClassesTests);
router.patch('/teacher/classes/:id/tests/:testId/archive', requireUser, teacherOnly, c.patchTeacherClassesTestsArchive);
router.post('/teacher/classes/:id/students/:studentId/notes', requireUser, teacherOnly, c.postTeacherClassesStudentsNotes);
router.get('/teacher/classes/:id/report', requireUser, teacherOnly, c.getTeacherClassesReport);
router.post('/teacher/classes/:id/assignments', requireUser, teacherOnly, c.postTeacherClassesAssignments);

export default router;
