import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { UserRole } from '@bd-crm/shared';
import * as ctrl from '../controllers/leads.controller';

const router = Router();

router.use(authenticate);

router.get('/stats', ctrl.stats);
router.get('/', ctrl.list);
router.get('/:id', ctrl.getById);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', authorize(UserRole.ADMIN, UserRole.MANAGER), ctrl.remove);
router.patch('/:id/assign', authorize(UserRole.ADMIN, UserRole.MANAGER), ctrl.assign);
router.patch('/:id/stage', ctrl.updateStage);
router.post('/bulk', ctrl.bulk);

export default router;
