import {Router} from 'express';
import system from './system.routes.js';
import auth from './auth.routes.js';
import learning from './learning.routes.js';
import student from './student.routes.js';
import teacher from './teacher.routes.js';
import classroom from './classroom.routes.js';
import ai from './ai.routes.js';

// Mounted at /api by app.js
const router = Router();
router.use(system, auth, learning, student, teacher, classroom, ai);

export default router;
