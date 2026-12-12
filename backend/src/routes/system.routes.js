import {Router} from 'express';
import * as c from '../controllers/system.controller.js';

const router = Router();
router.get('/health', c.health);
router.get('/config', c.config);

export default router;
