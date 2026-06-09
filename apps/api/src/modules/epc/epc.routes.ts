import { Router } from 'express';
import type { Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import {
  createManualEpcRecord,
  deleteEpcRecord,
  getCertificateDetail,
  getEpcRecord,
  getEpcStats,
  listEpcRecords,
  saveEpcRecord,
  searchEpc,
  updateEpcRecord,
} from './epc.service';
import {
  createEpcUser,
  deleteEpcUser,
  listEpcUsers,
  updateEpcScopes,
  updateEpcUserRole,
} from './epc-users.service';

const router = Router();

function send(res: Response, result: { data?: unknown; error?: unknown; status?: number }) {
  if (result.error) {
    res.status(result.status ?? 500).json({ success: false, error: result.error });
    return;
  }
  res.status(result.status ?? 200).json({ success: true, ...result.data });
}

// POST /api/v1/epc/search
router.post('/search', authenticate, async (req: Request, res: Response) => {
  const result = await searchEpc(req.user!.tenantId, req.body);
  send(res, result);
});

// GET /api/v1/epc/certificate/:id
router.get('/certificate/:id', authenticate, async (req: Request, res: Response) => {
  const result = await getCertificateDetail(req.user!.tenantId, req.params.id);
  send(res, result);
});

// GET /api/v1/epc/stats
router.get('/stats', authenticate, async (req: Request, res: Response) => {
  const result = await getEpcStats(req.user!.tenantId);
  send(res, result);
});

// GET /api/v1/epc/records
router.get('/records', authenticate, async (req: Request, res: Response) => {
  const result = await listEpcRecords(
    req.user!.tenantId,
    req.query as Record<string, string>,
    req.user!.role === 'admin',
    req.user!.id
  );
  send(res, result);
});

// POST /api/v1/epc/records  (save from search)
router.post('/records', authenticate, async (req: Request, res: Response) => {
  const result = await saveEpcRecord(req.user!.tenantId, req.user!.id, req.body);
  send(res, result);
});

// POST /api/v1/epc/records/manual  (manual entry)
router.post('/records/manual', authenticate, async (req: Request, res: Response) => {
  const result = await createManualEpcRecord(req.user!.tenantId, req.user!.id, req.body);
  send(res, result);
});

// GET /api/v1/epc/records/:id
router.get('/records/:id', authenticate, async (req: Request, res: Response) => {
  const result = await getEpcRecord(req.user!.tenantId, req.params.id);
  send(res, result);
});

// PATCH /api/v1/epc/records/:id
router.patch('/records/:id', authenticate, async (req: Request, res: Response) => {
  const result = await updateEpcRecord(req.user!.tenantId, req.params.id, req.body);
  send(res, result);
});

// DELETE /api/v1/epc/records/:id
router.delete('/records/:id', authenticate, async (req: Request, res: Response) => {
  const result = await deleteEpcRecord(req.user!.tenantId, req.params.id);
  send(res, result);
});

// ── EPC Users management (admin only) ────────────────────────────────────────

router.get('/users', authenticate, async (req: Request, res: Response) => {
  if (req.user!.role !== 'admin') { res.status(403).json({ success: false, error: 'Admin only.' }); return; }
  const result = await listEpcUsers(req.user!.tenantId);
  send(res, result);
});

router.post('/users', authenticate, async (req: Request, res: Response) => {
  if (req.user!.role !== 'admin') { res.status(403).json({ success: false, error: 'Admin only.' }); return; }
  const result = await createEpcUser(req.user!.tenantId, req.body);
  send(res, result);
});

router.put('/users/:id/scopes', authenticate, async (req: Request, res: Response) => {
  if (req.user!.role !== 'admin') { res.status(403).json({ success: false, error: 'Admin only.' }); return; }
  const result = await updateEpcScopes(req.user!.tenantId, req.params.id, req.body);
  send(res, result);
});

router.put('/users/:id/role', authenticate, async (req: Request, res: Response) => {
  if (req.user!.role !== 'admin') { res.status(403).json({ success: false, error: 'Admin only.' }); return; }
  const result = await updateEpcUserRole(req.user!.tenantId, req.params.id, req.body);
  send(res, result);
});

router.delete('/users/:id', authenticate, async (req: Request, res: Response) => {
  if (req.user!.role !== 'admin') { res.status(403).json({ success: false, error: 'Admin only.' }); return; }
  const result = await deleteEpcUser(req.user!.tenantId, req.params.id, req.user!.id);
  send(res, result);
});

export default router;
