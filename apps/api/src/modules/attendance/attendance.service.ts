import { prisma } from '@bd-crm/database';

function clean(obj: Record<string, any>) {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== '' && v !== undefined)
  );
}

// ── Attendance ────────────────────────────────────────────────────────────────

export async function listAttendance(tenantId: string, filters: {
  userId?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  page?: number;
  limit?: number;
}) {
  const { page = 1, limit = 50, userId, startDate, endDate, status } = filters;
  const where: any = { tenantId };
  if (userId) where.userId = userId;
  if (status) where.status = status;
  if (startDate || endDate) {
    where.date = {};
    if (startDate) where.date.gte = new Date(startDate);
    if (endDate) where.date.lte = new Date(endDate);
  }

  const [total, data] = await Promise.all([
    prisma.attendance.count({ where }),
    prisma.attendance.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { date: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        markedBy: { select: { id: true, name: true } },
      },
    }),
  ]);

  return { data, total, page, totalPages: Math.ceil(total / limit) };
}

export async function getTodayAttendance(tenantId: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  return prisma.attendance.findMany({
    where: { tenantId, date: { gte: today, lt: tomorrow } },
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
    },
    orderBy: { checkIn: 'asc' },
  });
}

export async function getAttendanceByUser(tenantId: string, userId: string, filters: {
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}) {
  return listAttendance(tenantId, { ...filters, userId });
}

export async function getAttendanceStats(tenantId: string, filters: {
  userId?: string;
  month?: number;
  year?: number;
}) {
  const { userId, month = new Date().getMonth() + 1, year = new Date().getFullYear() } = filters;
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59);

  const where: any = { tenantId, date: { gte: startDate, lte: endDate } };
  if (userId) where.userId = userId;

  const records = await prisma.attendance.findMany({ where });

  const stats = {
    total: records.length,
    present: records.filter(r => r.status === 'present').length,
    absent: records.filter(r => r.status === 'absent').length,
    late: records.filter(r => r.status === 'late').length,
    halfDay: records.filter(r => r.status === 'half_day').length,
    wfh: records.filter(r => r.status === 'work_from_home').length,
    onLeave: records.filter(r => r.status === 'on_leave').length,
    totalWorkHours: records.reduce((s, r) => s + (r.workHours ?? 0), 0),
    avgWorkHours: 0,
  };
  stats.avgWorkHours = stats.present > 0 ? stats.totalWorkHours / stats.present : 0;

  return stats;
}

export async function markAttendance(tenantId: string, data: any) {
  const { userId, date, ...rest } = clean(data);
  const dateObj = new Date(date);
  dateObj.setHours(0, 0, 0, 0);

  // Calculate work hours if both checkIn and checkOut provided
  let workHours: number | undefined;
  if (rest.checkIn && rest.checkOut) {
    const checkIn = new Date(rest.checkIn);
    const checkOut = new Date(rest.checkOut);
    const diffMs = checkOut.getTime() - checkIn.getTime();
    const breakMs = (rest.breakMins ?? 0) * 60 * 1000;
    workHours = Math.max(0, (diffMs - breakMs) / (1000 * 60 * 60));
    workHours = Math.round(workHours * 100) / 100;
  }

  return prisma.attendance.upsert({
    where: { tenantId_userId_date: { tenantId, userId, date: dateObj } },
    update: { ...rest, ...(workHours !== undefined ? { workHours } : {}), updatedAt: new Date() },
    create: { tenantId, userId, date: dateObj, ...rest, ...(workHours !== undefined ? { workHours } : {}) },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
}

export async function checkIn(tenantId: string, userId: string, data: any) {
  const today = new Date();
  const dateOnly = new Date(today);
  dateOnly.setHours(0, 0, 0, 0);

  // Determine if late (after 9:30 AM)
  const lateThreshold = new Date(today);
  lateThreshold.setHours(9, 30, 0, 0);
  const isLate = today > lateThreshold;
  const lateByMins = isLate ? Math.round((today.getTime() - lateThreshold.getTime()) / 60000) : 0;

  return prisma.attendance.upsert({
    where: { tenantId_userId_date: { tenantId, userId, date: dateOnly } },
    update: { checkIn: today, isLate, lateByMins, status: data.status ?? (isLate ? 'late' : 'present'), location: data.location },
    create: {
      tenantId, userId, date: dateOnly,
      checkIn: today, isLate, lateByMins,
      status: data.status ?? (isLate ? 'late' : 'present'),
      location: data.location,
      notes: data.notes,
    },
    include: { user: { select: { id: true, name: true } } },
  });
}

export async function checkOut(tenantId: string, userId: string, data: any) {
  const today = new Date();
  const dateOnly = new Date(today);
  dateOnly.setHours(0, 0, 0, 0);

  const record = await prisma.attendance.findUnique({
    where: { tenantId_userId_date: { tenantId, userId, date: dateOnly } },
  });

  if (!record) throw new Error('No check-in found for today');

  const checkIn = record.checkIn!;
  const breakMs = (data.breakMins ?? record.breakMins ?? 0) * 60 * 1000;
  const diffMs = today.getTime() - checkIn.getTime();
  const workHours = Math.max(0, (diffMs - breakMs) / (1000 * 60 * 60));

  return prisma.attendance.update({
    where: { tenantId_userId_date: { tenantId, userId, date: dateOnly } },
    data: {
      checkOut: today,
      breakMins: data.breakMins ?? record.breakMins,
      workHours: Math.round(workHours * 100) / 100,
      notes: data.notes ?? record.notes,
    },
    include: { user: { select: { id: true, name: true } } },
  });
}

export async function updateAttendance(tenantId: string, id: string, data: any) {
  const d = clean(data);

  let workHours: number | undefined;
  if (d.checkIn && d.checkOut) {
    const checkIn = new Date(d.checkIn);
    const checkOut = new Date(d.checkOut);
    const breakMs = (d.breakMins ?? 0) * 60 * 1000;
    workHours = Math.max(0, (checkOut.getTime() - checkIn.getTime() - breakMs) / (1000 * 60 * 60));
    workHours = Math.round(workHours * 100) / 100;
  }

  return prisma.attendance.updateMany({
    where: { id, tenantId },
    data: { ...d, ...(workHours !== undefined ? { workHours } : {}) },
  });
}

export async function deleteAttendance(tenantId: string, id: string) {
  return prisma.attendance.deleteMany({ where: { id, tenantId } });
}

export async function getTeamAttendanceSummary(tenantId: string, filters: {
  month?: number;
  year?: number;
}) {
  const { month = new Date().getMonth() + 1, year = new Date().getFullYear() } = filters;
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59);

  const users = await prisma.user.findMany({
    where: { tenantId, isActive: true },
    select: { id: true, name: true, email: true, role: true },
  });

  const records = await prisma.attendance.findMany({
    where: { tenantId, date: { gte: startDate, lte: endDate } },
  });

  return users.map(user => {
    const userRecords = records.filter(r => r.userId === user.id);
    return {
      user,
      present: userRecords.filter(r => r.status === 'present').length,
      absent: userRecords.filter(r => r.status === 'absent').length,
      late: userRecords.filter(r => r.status === 'late').length,
      halfDay: userRecords.filter(r => r.status === 'half_day').length,
      wfh: userRecords.filter(r => r.status === 'work_from_home').length,
      onLeave: userRecords.filter(r => r.status === 'on_leave').length,
      totalDays: userRecords.length,
      totalWorkHours: Math.round(userRecords.reduce((s, r) => s + (r.workHours ?? 0), 0) * 10) / 10,
    };
  });
}

// ── Leaves ────────────────────────────────────────────────────────────────────

export async function listLeaves(tenantId: string, filters: {
  userId?: string;
  status?: string;
  type?: string;
  page?: number;
  limit?: number;
}) {
  const { page = 1, limit = 25, userId, status, type } = filters;
  const where: any = { tenantId };
  if (userId) where.userId = userId;
  if (status) where.status = status;
  if (type) where.type = type;

  const [total, data] = await Promise.all([
    prisma.leave.count({ where }),
    prisma.leave.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        approvedBy: { select: { id: true, name: true } },
      },
    }),
  ]);

  return { data, total, page, totalPages: Math.ceil(total / limit) };
}

export async function createLeave(tenantId: string, data: any) {
  const d = clean(data);
  if (d.startDate && d.endDate) {
    const start = new Date(d.startDate);
    const end = new Date(d.endDate);
    const diffMs = end.getTime() - start.getTime();
    d.days = Math.round((diffMs / (1000 * 60 * 60 * 24)) + 1);
  }
  return prisma.leave.create({
    data: { tenantId, ...d },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function updateLeave(tenantId: string, id: string, data: any) {
  return prisma.leave.updateMany({ where: { id, tenantId }, data: clean(data) });
}

export async function approveLeave(tenantId: string, id: string, approverId: string) {
  return prisma.leave.updateMany({
    where: { id, tenantId },
    data: { status: 'approved', approvedById: approverId, approvedAt: new Date() },
  });
}

export async function rejectLeave(tenantId: string, id: string, approverId: string, reason?: string) {
  return prisma.leave.updateMany({
    where: { id, tenantId },
    data: { status: 'rejected', approvedById: approverId, approvedAt: new Date(), rejectionReason: reason },
  });
}

export async function deleteLeave(tenantId: string, id: string) {
  return prisma.leave.deleteMany({ where: { id, tenantId } });
}

export async function getLeaveBalance(tenantId: string, userId: string, year?: number) {
  const y = year ?? new Date().getFullYear();
  const startDate = new Date(y, 0, 1);
  const endDate = new Date(y, 11, 31, 23, 59, 59);

  const leaves = await prisma.leave.findMany({
    where: { tenantId, userId, status: 'approved', startDate: { gte: startDate, lte: endDate } },
  });

  const balance: Record<string, number> = {
    annual: 0, sick: 0, casual: 0, unpaid: 0,
    maternity: 0, paternity: 0, comp_off: 0, emergency: 0,
  };

  for (const leave of leaves) {
    balance[leave.type] = (balance[leave.type] ?? 0) + leave.days;
  }

  return { year: y, used: balance, allowance: { annual: 20, sick: 10, casual: 5, unpaid: 999, maternity: 182, paternity: 10, comp_off: 10, emergency: 3 } };
}
