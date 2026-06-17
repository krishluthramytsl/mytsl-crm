import { prisma } from '@bd-crm/database';

// Strip empty-string values so optional DB fields get null, not ""
function clean(obj: Record<string, any>) {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== '' && v !== undefined)
  );
}

export async function listProperties(tenantId: string, filters: {
  status?: string; propertyType?: string; search?: string;
  minPrice?: number; maxPrice?: number; bedrooms?: number;
  page?: number; limit?: number;
}) {
  const { page = 1, limit = 25, status, propertyType, search, minPrice, maxPrice, bedrooms } = filters;
  const skip = (page - 1) * limit;

  const where: any = { tenantId, isArchived: false };
  if (status) where.status = status;
  if (propertyType) where.propertyType = propertyType;
  if (bedrooms) where.bedrooms = bedrooms;
  if (minPrice || maxPrice) {
    where.OR = [
      { askingPrice: { ...(minPrice ? { gte: minPrice } : {}), ...(maxPrice ? { lte: maxPrice } : {}) } },
      { rentPcm: { ...(minPrice ? { gte: minPrice } : {}), ...(maxPrice ? { lte: maxPrice } : {}) } },
    ];
  }
  if (search) {
    where.OR = [
      { addressLine1: { contains: search, mode: 'insensitive' } },
      { addressLine2: { contains: search, mode: 'insensitive' } },
      { city: { contains: search, mode: 'insensitive' } },
      { postcode: { contains: search, mode: 'insensitive' } },
      { ref: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [total, data] = await Promise.all([
    prisma.property.count({ where }),
    prisma.property.findMany({
      where, skip, take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        viewings: { select: { id: true, scheduledAt: true, status: true } },
        compliance: { select: { type: true, status: true, expiresAt: true } },
        maintenances: { where: { status: { notIn: ['completed', 'closed', 'cancelled'] } }, select: { id: true, priority: true, status: true } },
        complaints: { where: { status: { notIn: ['resolved', 'closed'] } }, select: { id: true, priority: true, status: true } },
        tenancies: { where: { status: 'active' }, select: { id: true, rentPcm: true, endDate: true } },
      },
    }),
  ]);

  return { data, total, page, totalPages: Math.ceil(total / limit) };
}

export async function getProperty(tenantId: string, id: string) {
  return prisma.property.findFirst({
    where: { id, tenantId },
    include: {
      viewings: { orderBy: { scheduledAt: 'desc' } },
      compliance: { orderBy: { type: 'asc' } },
      maintenances: { orderBy: { reportedAt: 'desc' } },
      complaints: { orderBy: { reportedAt: 'desc' } },
      tenancies: { orderBy: { startDate: 'desc' } },
    },
  });
}

export async function createProperty(tenantId: string, data: any) {
  return prisma.property.create({
    data: { tenantId, ...clean(data) },
  });
}

export async function updateProperty(tenantId: string, id: string, data: any) {
  return prisma.property.updateMany({
    where: { id, tenantId },
    data: clean(data),
  });
}

export async function deleteProperty(tenantId: string, id: string) {
  return prisma.property.updateMany({
    where: { id, tenantId },
    data: { isArchived: true },
  });
}

export async function getPropertyStats(tenantId: string) {
  const [total, available, underOffer, let_, letAgreed, sstc, sold, openMaintenance, openComplaints, upcomingViewings] = await Promise.all([
    prisma.property.count({ where: { tenantId, isArchived: false } }),
    prisma.property.count({ where: { tenantId, status: 'available', isArchived: false } }),
    prisma.property.count({ where: { tenantId, status: 'under_offer', isArchived: false } }),
    prisma.property.count({ where: { tenantId, status: 'let', isArchived: false } }),
    prisma.property.count({ where: { tenantId, status: 'let_agreed', isArchived: false } }),
    prisma.property.count({ where: { tenantId, status: 'sstc', isArchived: false } }),
    prisma.property.count({ where: { tenantId, status: 'sold', isArchived: false } }),
    prisma.propertyMaintenance.count({ where: { tenantId, status: { notIn: ['completed', 'closed', 'cancelled'] } } }),
    prisma.propertyComplaint.count({ where: { tenantId, status: { notIn: ['resolved', 'closed'] } } }),
    prisma.propertyViewing.count({ where: { tenantId, scheduledAt: { gte: new Date() }, status: { in: ['scheduled', 'confirmed'] } } }),
  ]);
  return { total, available, underOffer, let: let_, letAgreed, sstc, sold, openMaintenance, openComplaints, upcomingViewings };
}

// ── Viewings ─────────────────────────────────────────────────────────────────

export async function listViewings(tenantId: string, propertyId: string) {
  return prisma.propertyViewing.findMany({
    where: { tenantId, propertyId },
    orderBy: { scheduledAt: 'desc' },
  });
}

export async function createViewing(tenantId: string, propertyId: string, data: any) {
  return prisma.propertyViewing.create({ data: { tenantId, propertyId, ...clean(data) } });
}

export async function updateViewing(tenantId: string, id: string, data: any) {
  return prisma.propertyViewing.updateMany({ where: { id, tenantId }, data: clean(data) });
}

export async function deleteViewing(tenantId: string, id: string) {
  return prisma.propertyViewing.deleteMany({ where: { id, tenantId } });
}

// ── Compliance ───────────────────────────────────────────────────────────────

export async function listCompliance(tenantId: string, propertyId: string) {
  return prisma.propertyCompliance.findMany({
    where: { tenantId, propertyId },
    orderBy: { type: 'asc' },
  });
}

export async function upsertCompliance(tenantId: string, propertyId: string, data: any) {
  const d = clean(data);
  return prisma.propertyCompliance.upsert({
    where: { propertyId_type: { propertyId, type: d.type } },
    update: { ...d, tenantId },
    create: { tenantId, propertyId, ...d },
  });
}

export async function deleteCompliance(tenantId: string, id: string) {
  return prisma.propertyCompliance.deleteMany({ where: { id, tenantId } });
}

// ── Maintenance ──────────────────────────────────────────────────────────────

export async function listMaintenance(tenantId: string, filters: { propertyId?: string; status?: string; priority?: string; page?: number; limit?: number }) {
  const { page = 1, limit = 25, propertyId, status, priority } = filters;
  const where: any = { tenantId };
  if (propertyId) where.propertyId = propertyId;
  if (status) where.status = status;
  if (priority) where.priority = priority;
  const [total, data] = await Promise.all([
    prisma.propertyMaintenance.count({ where }),
    prisma.propertyMaintenance.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { reportedAt: 'desc' }, include: { property: { select: { id: true, addressLine1: true, postcode: true } } } }),
  ]);
  return { data, total, page, totalPages: Math.ceil(total / limit) };
}

export async function createMaintenance(tenantId: string, data: any) {
  return prisma.propertyMaintenance.create({ data: { tenantId, ...clean(data) } });
}

export async function updateMaintenance(tenantId: string, id: string, data: any) {
  return prisma.propertyMaintenance.updateMany({ where: { id, tenantId }, data: clean(data) });
}

export async function deleteMaintenance(tenantId: string, id: string) {
  return prisma.propertyMaintenance.deleteMany({ where: { id, tenantId } });
}

// ── Complaints ───────────────────────────────────────────────────────────────

export async function listComplaints(tenantId: string, filters: { propertyId?: string; status?: string; priority?: string; page?: number; limit?: number }) {
  const { page = 1, limit = 25, propertyId, status, priority } = filters;
  const where: any = { tenantId };
  if (propertyId) where.propertyId = propertyId;
  if (status) where.status = status;
  if (priority) where.priority = priority;
  const [total, data] = await Promise.all([
    prisma.propertyComplaint.count({ where }),
    prisma.propertyComplaint.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { reportedAt: 'desc' }, include: { property: { select: { id: true, addressLine1: true, postcode: true } } } }),
  ]);
  return { data, total, page, totalPages: Math.ceil(total / limit) };
}

export async function createComplaint(tenantId: string, data: any) {
  return prisma.propertyComplaint.create({ data: { tenantId, ...clean(data) } });
}

export async function updateComplaint(tenantId: string, id: string, data: any) {
  return prisma.propertyComplaint.updateMany({ where: { id, tenantId }, data: clean(data) });
}

export async function deleteComplaint(tenantId: string, id: string) {
  return prisma.propertyComplaint.deleteMany({ where: { id, tenantId } });
}

// ── Tenancies ─────────────────────────────────────────────────────────────────

export async function listTenancies(tenantId: string, propertyId: string) {
  return prisma.tenancy.findMany({
    where: { tenantId, propertyId },
    orderBy: { startDate: 'desc' },
  });
}

export async function createTenancy(tenantId: string, propertyId: string, data: any) {
  return prisma.tenancy.create({ data: { tenantId, propertyId, ...clean(data) } });
}

export async function updateTenancy(tenantId: string, id: string, data: any) {
  return prisma.tenancy.updateMany({ where: { id, tenantId }, data: clean(data) });
}

export async function deleteTenancy(tenantId: string, id: string) {
  return prisma.tenancy.deleteMany({ where: { id, tenantId } });
}

// ── Compliance Dashboard ──────────────────────────────────────────────────────

export async function getComplianceDashboard(tenantId: string) {
  const now = new Date();
  const in90Days = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

  const [expired, expiringSoon, valid, unknown] = await Promise.all([
    prisma.propertyCompliance.count({ where: { tenantId, status: 'expired' } }),
    prisma.propertyCompliance.count({ where: { tenantId, expiresAt: { gte: now, lte: in90Days }, status: 'valid' } }),
    prisma.propertyCompliance.count({ where: { tenantId, status: 'valid', expiresAt: { gt: in90Days } } }),
    prisma.propertyCompliance.count({ where: { tenantId, status: 'unknown' } }),
  ]);

  const urgent = await prisma.propertyCompliance.findMany({
    where: { tenantId, OR: [{ status: 'expired' }, { expiresAt: { lte: in90Days, gte: now } }] },
    include: { property: { select: { id: true, addressLine1: true, postcode: true } } },
    orderBy: { expiresAt: 'asc' },
    take: 20,
  });

  return { expired, expiringSoon, valid, unknown, urgent };
}
