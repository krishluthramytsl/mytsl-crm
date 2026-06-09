import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import * as svc from './workflow.service';

const router = Router();
router.use(authenticate);

router.get('/', async (req: Request, res: Response) => {
  res.json(await svc.listWorkflows(req.user!.tenantId));
});

router.get('/:id', async (req: Request, res: Response) => {
  const wf = await svc.getWorkflow(req.params['id']!, req.user!.tenantId);
  if (!wf) { res.status(404).json({ error: 'Workflow not found' }); return; }
  res.json(wf);
});

router.post('/', async (req: Request, res: Response) => {
  const { name, nodes, edges } = req.body;
  if (!name) { res.status(422).json({ error: 'name is required' }); return; }
  res.status(201).json(await svc.createWorkflow(req.user!.tenantId, { name, nodes, edges }));
});

router.put('/:id', async (req: Request, res: Response) => {
  const wf = await svc.updateWorkflow(req.params['id']!, req.user!.tenantId, req.body);
  if (!wf) { res.status(404).json({ error: 'Workflow not found' }); return; }
  res.json(wf);
});

router.delete('/:id', async (req: Request, res: Response) => {
  const ok = await svc.deleteWorkflow(req.params['id']!, req.user!.tenantId);
  if (!ok) { res.status(404).json({ error: 'Workflow not found' }); return; }
  res.json({ success: true });
});

router.get('/:id/executions', async (req: Request, res: Response) => {
  res.json(await svc.getExecutions(req.params['id']!, req.user!.tenantId));
});

router.post('/:id/test', async (req: Request, res: Response) => {
  const { trigger = 'lead.created', leadId } = req.body as { trigger?: string; leadId?: string };
  await svc.executeWorkflow(req.params['id']!, req.user!.tenantId, trigger, leadId);
  res.json({ success: true, message: 'Workflow executed — check executions for log' });
});

export default router;
