import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import * as svc from './properties.service';

const router = Router();
router.use(authenticate);

// ── Property CRUD ─────────────────────────────────────────────────────────────

router.get('/stats', async (req: Request, res: Response) => {
  const stats = await svc.getPropertyStats(req.user!.tenantId);
  res.json(stats);
});

router.get('/', async (req: Request, res: Response) => {
  const result = await svc.listProperties(req.user!.tenantId, {
    status: req.query.status as string,
    propertyType: req.query.propertyType as string,
    search: req.query.search as string,
    bedrooms: req.query.bedrooms ? Number(req.query.bedrooms) : undefined,
    minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
    maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 25,
  });
  res.json(result);
});

router.get('/compliance/dashboard', async (req: Request, res: Response) => {
  const data = await svc.getComplianceDashboard(req.user!.tenantId);
  res.json(data);
});

router.get('/maintenance', async (req: Request, res: Response) => {
  const data = await svc.listMaintenance(req.user!.tenantId, {
    propertyId: req.query.propertyId as string,
    status: req.query.status as string,
    priority: req.query.priority as string,
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 25,
  });
  res.json(data);
});

router.get('/complaints', async (req: Request, res: Response) => {
  const data = await svc.listComplaints(req.user!.tenantId, {
    propertyId: req.query.propertyId as string,
    status: req.query.status as string,
    priority: req.query.priority as string,
    page: req.query.page ? Number(req.query.page) : 1,
    limit: req.query.limit ? Number(req.query.limit) : 25,
  });
  res.json(data);
});

router.post('/maintenance', async (req: Request, res: Response) => {
  const item = await svc.createMaintenance(req.user!.tenantId, req.body);
  res.status(201).json(item);
});

router.patch('/maintenance/:id', async (req: Request, res: Response) => {
  await svc.updateMaintenance(req.user!.tenantId, req.params.id, req.body);
  res.json({ success: true });
});

router.delete('/maintenance/:id', async (req: Request, res: Response) => {
  await svc.deleteMaintenance(req.user!.tenantId, req.params.id);
  res.json({ success: true });
});

router.post('/complaints', async (req: Request, res: Response) => {
  const item = await svc.createComplaint(req.user!.tenantId, req.body);
  res.status(201).json(item);
});

router.patch('/complaints/:id', async (req: Request, res: Response) => {
  await svc.updateComplaint(req.user!.tenantId, req.params.id, req.body);
  res.json({ success: true });
});

router.delete('/complaints/:id', async (req: Request, res: Response) => {
  await svc.deleteComplaint(req.user!.tenantId, req.params.id);
  res.json({ success: true });
});

router.post('/', async (req: Request, res: Response) => {
  const property = await svc.createProperty(req.user!.tenantId, req.body);
  res.status(201).json(property);
});

router.get('/:id', async (req: Request, res: Response) => {
  const property = await svc.getProperty(req.user!.tenantId, req.params.id);
  if (!property) return res.status(404).json({ error: 'Property not found' });
  res.json(property);
});

router.patch('/:id', async (req: Request, res: Response) => {
  await svc.updateProperty(req.user!.tenantId, req.params.id, req.body);
  const updated = await svc.getProperty(req.user!.tenantId, req.params.id);
  res.json(updated);
});

router.delete('/:id', async (req: Request, res: Response) => {
  await svc.deleteProperty(req.user!.tenantId, req.params.id);
  res.json({ success: true });
});

// ── Viewings ──────────────────────────────────────────────────────────────────

router.get('/:id/viewings', async (req: Request, res: Response) => {
  const data = await svc.listViewings(req.user!.tenantId, req.params.id);
  res.json(data);
});

router.post('/:id/viewings', async (req: Request, res: Response) => {
  const item = await svc.createViewing(req.user!.tenantId, req.params.id, req.body);
  res.status(201).json(item);
});

router.patch('/:id/viewings/:vid', async (req: Request, res: Response) => {
  await svc.updateViewing(req.user!.tenantId, req.params.vid, req.body);
  res.json({ success: true });
});

router.delete('/:id/viewings/:vid', async (req: Request, res: Response) => {
  await svc.deleteViewing(req.user!.tenantId, req.params.vid);
  res.json({ success: true });
});

// ── Compliance ────────────────────────────────────────────────────────────────

router.get('/:id/compliance', async (req: Request, res: Response) => {
  const data = await svc.listCompliance(req.user!.tenantId, req.params.id);
  res.json(data);
});

router.put('/:id/compliance', async (req: Request, res: Response) => {
  const item = await svc.upsertCompliance(req.user!.tenantId, req.params.id, req.body);
  res.json(item);
});

router.delete('/:id/compliance/:cid', async (req: Request, res: Response) => {
  await svc.deleteCompliance(req.user!.tenantId, req.params.cid);
  res.json({ success: true });
});

// ── Tenancies ─────────────────────────────────────────────────────────────────

router.get('/:id/tenancies', async (req: Request, res: Response) => {
  const data = await svc.listTenancies(req.user!.tenantId, req.params.id);
  res.json(data);
});

router.post('/:id/tenancies', async (req: Request, res: Response) => {
  const item = await svc.createTenancy(req.user!.tenantId, req.params.id, req.body);
  res.status(201).json(item);
});

router.patch('/:id/tenancies/:tid', async (req: Request, res: Response) => {
  await svc.updateTenancy(req.user!.tenantId, req.params.tid, req.body);
  res.json({ success: true });
});

router.delete('/:id/tenancies/:tid', async (req: Request, res: Response) => {
  await svc.deleteTenancy(req.user!.tenantId, req.params.tid);
  res.json({ success: true });
});

export default router;
