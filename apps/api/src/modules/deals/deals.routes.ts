import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { list, pipeline, getById, create, update, moveStage, remove } from './deals.controller';

const router = Router();

router.use(authenticate);

router.get('/', list);
router.get('/pipeline', pipeline);
router.post('/', create);
router.get('/:id', getById);
router.put('/:id', update);
router.put('/:id/stage', moveStage);
router.delete('/:id', remove);

export default router;
