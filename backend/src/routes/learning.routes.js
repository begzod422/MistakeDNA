import {Router} from 'express';
import {requireUser, studentOnly} from '../middleware/auth.js';
import {authLimit} from '../middleware/rateLimit.js';
import * as c from '../controllers/learning.controller.js';

const router = Router();
router.get('/topics', requireUser, c.getTopics);
router.get('/quiz', requireUser, c.getQuiz);
router.post('/quiz/submit', requireUser, studentOnly, c.postQuizSubmit);
router.get('/whychain', requireUser, studentOnly, c.getWhychain);
router.get('/analytics', requireUser, c.getAnalytics);
router.get('/attempts/:id', requireUser, c.getAttempts);
router.get('/study-plan', requireUser, c.getStudyPlan);
router.get('/reviews', requireUser, studentOnly, c.getReviews);
router.get('/placement', requireUser, studentOnly, c.getPlacement);
router.post('/placement/submit', requireUser, studentOnly, authLimit, c.postPlacementSubmit);
router.get('/goals', requireUser, studentOnly, c.getGoals);
router.patch('/goals', requireUser, studentOnly, c.patchGoals);
router.get('/progress/compare', requireUser, studentOnly, c.getProgressCompare);
router.get('/calendar', requireUser, c.getCalendar);

export default router;
