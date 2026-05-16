import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { create, listForLead, listRecent, remove } from './activities.controller';

const router = Router();

router.use(authenticate);

router.post('/', create);
router.get('/recent', listRecent);
router.get('/lead/:leadId', listForLead);
router.delete('/:id', remove);

export default router;
