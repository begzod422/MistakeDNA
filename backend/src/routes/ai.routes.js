import {Router} from 'express';
import {requireUser} from '../middleware/auth.js';
import {aiLimit} from '../middleware/rateLimit.js';
import {quotaService} from '../services/quota.service.js';
import * as c from '../controllers/ai.controller.js';

const router = Router();
router.post('/ai/explain', requireUser, aiLimit, (req,res,next)=>quotaService.aiQuota(req,res,next), c.postAiExplain);

export default router;
