import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { UserRole } from '@bd-crm/shared';
import { list, getById, create, update, remove, assign, updateStage, stats, bulk } from './leads.controller';

const router = Router();

router.use(authenticate);

router.get('/', list);
router.post('/', create);
router.get('/stats', stats);
router.post('/bulk', authorize(UserRole.ADMIN, UserRole.MANAGER), bulk);
router.get('/:id', getById);
router.put('/:id', update);
router.delete('/:id', remove);
router.put('/:id/assign', authorize(UserRole.ADMIN, UserRole.MANAGER), assign);
router.put('/:id/stage', updateStage);

export default router;
