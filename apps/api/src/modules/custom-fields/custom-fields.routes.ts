import { Router } from 'express';
import type { Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import {
  listFieldDefs, createFieldDef, updateFieldDef, deleteFieldDef,
  getLeadCustomFieldValues, setLeadCustomFieldValues,
} from './custom-fields.service';

const router = Router();

function send(res: Response, result: { data?: unknown; error?: unknown; status?: number }) {
  if (result.error) { res.status(result.status ?? 500).json({ success: false, error: result.error }); return; }
  res.status(result.status ?? 200).json({ success: true, ...(result.data as any) });
}

router.get('/defs', authenticate, async (req: Request, res: Response) => {
  const defs = await listFieldDefs(req.user!.tenantId);
  res.json({ success: true, defs });
});

router.post('/defs', authenticate, async (req: Request, res: Response) => {
  if (req.user!.role !== 'admin') { res.status(403).json({ success: false, error: 'Admin only.' }); return; }
  send(res, await createFieldDef(req.user!.tenantId, req.body));
});

router.put('/defs/:id', authenticate, async (req: Request, res: Response) => {
  if (req.user!.role !== 'admin') { res.status(403).json({ success: false, error: 'Admin only.' }); return; }
  send(res, await updateFieldDef(req.user!.tenantId, req.params.id, req.body));
});

router.delete('/defs/:id', authenticate, async (req: Request, res: Response) => {
  if (req.user!.role !== 'admin') { res.status(403).json({ success: false, error: 'Admin only.' }); return; }
  send(res, await deleteFieldDef(req.user!.tenantId, req.params.id));
});

router.get('/leads/:leadId', authenticate, async (req: Request, res: Response) => {
  send(res, await getLeadCustomFieldValues(req.user!.tenantId, req.params.leadId));
});

router.put('/leads/:leadId', authenticate, async (req: Request, res: Response) => {
  send(res, await setLeadCustomFieldValues(req.user!.tenantId, req.params.leadId, req.body.values ?? {}));
});

export default router;
