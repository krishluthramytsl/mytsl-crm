import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { list, getById, create, update, complete, remove } from './tasks.controller';

const router = Router();

router.use(authenticate);

router.get('/', list);
router.get('/:id', getById);
router.post('/', create);
router.put('/:id', update);
router.post('/:id/complete', complete);
router.delete('/:id', remove);

export default router;
