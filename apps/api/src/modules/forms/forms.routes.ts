import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { prisma } from '@bd-crm/database';

const router = Router();

// ─── Public route — submit form ───────────────────────────────────────────────
router.post('/:formId/submit', async (req: Request, res: Response) => {
  const form = await (prisma as any).leadForm?.findFirst({
    where: { id: req.params['formId']!, isActive: true },
  }).catch(() => null);

  if (!form) { res.status(404).json({ error: 'Form not found' }); return; }

  const fields = form.fields as Array<{ name: string; leadField: string }>;
  const body = req.body as Record<string, string>;

  const leadData: Record<string, string> = {};
  for (const field of fields) {
    if (body[field.name] && field.leadField) {
      leadData[field.leadField] = body[field.name];
    }
  }

  if (!leadData['firstName'] && !leadData['email'] && !leadData['phone']) {
    res.status(422).json({ error: 'At least one identifying field required' });
    return;
  }

  await prisma.lead.create({
    data: {
      tenantId: form.tenantId,
      firstName: leadData['firstName'] ?? 'Unknown',
      lastName: leadData['lastName'] ?? '',
      email: leadData['email'],
      phone: leadData['phone'],
      company: leadData['company'],
      notes: leadData['message'] ?? leadData['notes'],
      source: 'website',
    },
  });

  res.json({ success: true, message: 'Thank you! We will be in touch.' });
});

// ─── Protected routes — form management ───────────────────────────────────────
router.use(authenticate);

router.get('/', async (req: Request, res: Response) => {
  const forms = await (prisma as any).leadForm?.findMany({
    where: { tenantId: req.user!.tenantId },
    orderBy: { createdAt: 'desc' },
  }).catch(() => []) ?? [];
  res.json(forms);
});

router.post('/', async (req: Request, res: Response) => {
  const { name, fields } = req.body as { name: string; fields: any[] };
  if (!name) { res.status(422).json({ error: 'name is required' }); return; }

  const form = await (prisma as any).leadForm?.create({
    data: { tenantId: req.user!.tenantId, name, fields: fields ?? [] },
  }).catch((err: any) => { throw err; });

  res.status(201).json(form);
});

router.put('/:id', async (req: Request, res: Response) => {
  const form = await (prisma as any).leadForm?.update({
    where: { id: req.params['id']! },
    data: req.body,
  }).catch(() => null);
  if (!form) { res.status(404).json({ error: 'Form not found' }); return; }
  res.json(form);
});

router.delete('/:id', async (req: Request, res: Response) => {
  await (prisma as any).leadForm?.delete({ where: { id: req.params['id']! } }).catch(() => {});
  res.json({ success: true });
});

router.get('/:id', async (req: Request, res: Response) => {
  const form = await (prisma as any).leadForm?.findFirst({
    where: { id: req.params['id']!, tenantId: req.user!.tenantId },
  }).catch(() => null);
  if (!form) { res.status(404).json({ error: 'Form not found' }); return; }
  res.json(form);
});

export default router;
