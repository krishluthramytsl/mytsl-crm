import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as ctrl from '../controllers/activities.controller';

const router = Router();

router.use(authenticate);

router.post('/', ctrl.create);
router.get('/', ctrl.listForLead);
router.get('/recent', ctrl.recent);

export default router;
