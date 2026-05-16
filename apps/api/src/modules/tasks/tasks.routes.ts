import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { list, create, update, complete } from './tasks.controller';

const router = Router();

router.use(authenticate);

router.get('/', list);
router.post('/', create);
router.put('/:id', update);
router.post('/:id/complete', complete);

export default router;
