import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as ctrl from '../controllers/tasks.controller';

const router = Router();

router.use(authenticate);

router.get('/', ctrl.list);
router.post('/', ctrl.create);
router.patch('/:id/complete', ctrl.complete);

export default router;
