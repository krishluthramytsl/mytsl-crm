import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../../middleware/auth';
import * as svc from './attendance.service';

const router = Router();

const wrap = (fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) =>
  (req: Request, res: Response, next: NextFunction) => fn(req, res, next).catch(next);

router.use(authenticate);

// ── Attendance Routes ─────────────────────────────────────────────────────────

// GET /attendance — list all (admin/manager)
router.get('/', wrap(async (req, res) => {
  const tenantId = (req as any).user.tenantId;
  const { userId, startDate, endDate, status, page, limit } = req.query as any;
  const result = await svc.listAttendance(tenantId, { userId, startDate, endDate, status, page: +page || 1, limit: +limit || 50 });
  res.json(result);
}));

// GET /attendance/today — today's attendance for all team members
router.get('/today', wrap(async (req, res) => {
  const tenantId = (req as any).user.tenantId;
  const data = await svc.getTodayAttendance(tenantId);
  res.json(data);
}));

// GET /attendance/stats — aggregate stats
router.get('/stats', wrap(async (req, res) => {
  const tenantId = (req as any).user.tenantId;
  const { userId, month, year } = req.query as any;
  const result = await svc.getAttendanceStats(tenantId, {
    userId, month: month ? +month : undefined, year: year ? +year : undefined,
  });
  res.json(result);
}));

// GET /attendance/team-summary — monthly summary per team member
router.get('/team-summary', wrap(async (req, res) => {
  const tenantId = (req as any).user.tenantId;
  const { month, year } = req.query as any;
  const result = await svc.getTeamAttendanceSummary(tenantId, {
    month: month ? +month : undefined, year: year ? +year : undefined,
  });
  res.json(result);
}));

// GET /attendance/my — current user's attendance
router.get('/my', wrap(async (req, res) => {
  const { tenantId, id: userId } = (req as any).user;
  const { startDate, endDate, page, limit } = req.query as any;
  const result = await svc.getAttendanceByUser(tenantId, userId, { startDate, endDate, page: +page || 1, limit: +limit || 50 });
  res.json(result);
}));

// GET /attendance/my/stats — current user's stats
router.get('/my/stats', wrap(async (req, res) => {
  const { tenantId, id: userId } = (req as any).user;
  const { month, year } = req.query as any;
  const result = await svc.getAttendanceStats(tenantId, {
    userId, month: month ? +month : undefined, year: year ? +year : undefined,
  });
  res.json(result);
}));

// POST /attendance/check-in
router.post('/check-in', wrap(async (req, res) => {
  const { tenantId, id: userId } = (req as any).user;
  const record = await svc.checkIn(tenantId, userId, req.body);
  res.json(record);
}));

// POST /attendance/check-out
router.post('/check-out', wrap(async (req, res) => {
  const { tenantId, id: userId } = (req as any).user;
  const record = await svc.checkOut(tenantId, userId, req.body);
  res.json(record);
}));

// POST /attendance — mark/upsert attendance (admin/manager)
router.post('/', wrap(async (req, res) => {
  const tenantId = (req as any).user.tenantId;
  const record = await svc.markAttendance(tenantId, { ...req.body, markedById: (req as any).user.id });
  res.status(201).json(record);
}));

// PATCH /attendance/:id
router.patch('/:id', wrap(async (req, res) => {
  const tenantId = (req as any).user.tenantId;
  await svc.updateAttendance(tenantId, req.params.id, req.body);
  res.json({ ok: true });
}));

// DELETE /attendance/:id
router.delete('/:id', wrap(async (req, res) => {
  const tenantId = (req as any).user.tenantId;
  await svc.deleteAttendance(tenantId, req.params.id);
  res.json({ ok: true });
}));

// ── Leave Routes ──────────────────────────────────────────────────────────────

// GET /attendance/leaves
router.get('/leaves', wrap(async (req, res) => {
  const tenantId = (req as any).user.tenantId;
  const { userId, status, type, page, limit } = req.query as any;
  const result = await svc.listLeaves(tenantId, { userId, status, type, page: +page || 1, limit: +limit || 25 });
  res.json(result);
}));

// GET /attendance/leaves/my
router.get('/leaves/my', wrap(async (req, res) => {
  const { tenantId, id: userId } = (req as any).user;
  const { status, type, page, limit } = req.query as any;
  const result = await svc.listLeaves(tenantId, { userId, status, type, page: +page || 1, limit: +limit || 25 });
  res.json(result);
}));

// GET /attendance/leaves/balance
router.get('/leaves/balance', wrap(async (req, res) => {
  const { tenantId, id: userId } = (req as any).user;
  const { year } = req.query as any;
  const result = await svc.getLeaveBalance(tenantId, userId, year ? +year : undefined);
  res.json(result);
}));

// POST /attendance/leaves
router.post('/leaves', wrap(async (req, res) => {
  const { tenantId, id: userId } = (req as any).user;
  const leave = await svc.createLeave(tenantId, { ...req.body, userId });
  res.status(201).json(leave);
}));

// PATCH /attendance/leaves/:id
router.patch('/leaves/:id', wrap(async (req, res) => {
  const tenantId = (req as any).user.tenantId;
  await svc.updateLeave(tenantId, req.params.id, req.body);
  res.json({ ok: true });
}));

// POST /attendance/leaves/:id/approve
router.post('/leaves/:id/approve', wrap(async (req, res) => {
  const { tenantId, id: approverId } = (req as any).user;
  await svc.approveLeave(tenantId, req.params.id, approverId);
  res.json({ ok: true });
}));

// POST /attendance/leaves/:id/reject
router.post('/leaves/:id/reject', wrap(async (req, res) => {
  const { tenantId, id: approverId } = (req as any).user;
  await svc.rejectLeave(tenantId, req.params.id, approverId, req.body.reason);
  res.json({ ok: true });
}));

// DELETE /attendance/leaves/:id
router.delete('/leaves/:id', wrap(async (req, res) => {
  const tenantId = (req as any).user.tenantId;
  await svc.deleteLeave(tenantId, req.params.id);
  res.json({ ok: true });
}));

export default router;
