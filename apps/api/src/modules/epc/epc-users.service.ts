import { prisma } from '@bd-crm/database';
import bcrypt from 'bcryptjs';

export const EPC_SCOPES = [
  { key: 'dashboard.view',           label: 'View EPC dashboard',          group: 'Pages',          description: 'Open the EPC search dashboard and preview certificates.' },
  { key: 'records.list',             label: 'View saved records',          group: 'Pages',          description: 'Open the saved EPC records list and detail pages.' },
  { key: 'search.use',               label: 'Search EPC data',             group: 'Actions',        description: 'Search the EPC register from the dashboard.' },
  { key: 'certificate.view',         label: 'Open full certificates',      group: 'Actions',        description: 'Load the full certificate payload from the EPC provider.' },
  { key: 'records.manage',           label: 'Save, edit, and delete records', group: 'Actions',     description: 'Create manual entries and update stored EPC records.' },
  { key: 'records.view.summary',     label: 'View certificate summary',    group: 'Record details', description: 'See the certificate summary and rating information.' },
  { key: 'records.view.address',     label: 'View address details',        group: 'Record details', description: 'See the full address block and property metadata.' },
  { key: 'records.view.assessor',    label: 'View assessor contact',       group: 'Record details', description: 'See the assessor name, telephone, and email.' },
  { key: 'records.view.accreditation', label: 'View accreditation details', group: 'Record details', description: 'See the accreditation scheme contact details.' },
  { key: 'records.view.assessment',  label: 'View assessment details',     group: 'Record details', description: 'See the assessment and certificate dates plus declaration.' },
  { key: 'records.view.raw',         label: 'View raw API data',           group: 'Record details', description: 'See the raw EPC API response.' },
  { key: 'admin.manage',             label: 'Manage user access',          group: 'Admin',          description: 'Create users and edit their login and access scopes.' },
] as const;

// ─── List EPC users with their scopes ────────────────────────────────────────

export async function listEpcUsers(tenantId: string) {
  const users = await prisma.user.findMany({
    where: { tenantId },
    select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true, updatedAt: true },
    orderBy: { createdAt: 'asc' },
  });

  const [grants, recordCounts] = await Promise.all([
    prisma.$queryRaw<{ userId: string; scope: string }[]>`
      SELECT "userId", scope FROM epc_access_grants WHERE "tenantId" = ${tenantId}
    `,
    prisma.$queryRaw<{ userId: string; count: bigint }[]>`
      SELECT "createdById" AS "userId", COUNT(*) as count FROM epc_records WHERE "tenantId" = ${tenantId} AND "createdById" IS NOT NULL GROUP BY "createdById"
    `,
  ]);

  const grantMap = new Map<string, string[]>();
  for (const g of grants) {
    if (!grantMap.has(g.userId)) grantMap.set(g.userId, []);
    grantMap.get(g.userId)!.push(g.scope);
  }
  const countMap = new Map(recordCounts.map((r) => [r.userId, Number(r.count)]));

  return {
    data: {
      users: users.map((u) => ({
        ...u,
        epcScopes: u.role === 'admin' ? EPC_SCOPES.map((s) => s.key) : (grantMap.get(u.id) ?? []),
        savedEpcRecords: countMap.get(u.id) ?? 0,
      })),
      scopes: EPC_SCOPES,
      stats: {
        total: users.length,
        admins: users.filter((u) => u.role === 'admin').length,
        standard: users.filter((u) => u.role !== 'admin').length,
      },
    },
  };
}

// ─── Create EPC user ──────────────────────────────────────────────────────────

export async function createEpcUser(tenantId: string, body: unknown) {
  const { name, email, password, isAdmin, scopes } = body as {
    name: string; email: string; password: string;
    isAdmin?: boolean; scopes?: string[];
  };

  if (!name?.trim() || !email?.trim() || !password?.trim()) {
    return { error: 'Name, email, and password are required.', status: 400 };
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        tenantId,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password: hash,
        role: isAdmin ? 'admin' : 'sales_rep',
      },
    });

    if (scopes?.length) {
      await prisma.$executeRaw`
        INSERT INTO epc_access_grants (id, "tenantId", "userId", scope)
        SELECT gen_random_uuid()::text, ${tenantId}, ${user.id}, unnest(${scopes}::text[])
        ON CONFLICT ("userId", scope) DO NOTHING
      `;
    }

    return { data: { user: { id: user.id, name: user.name, email: user.email, role: user.role } }, status: 201 };
  } catch (err: any) {
    if (err?.code === 'P2002') return { error: 'A user with this email already exists.', status: 409 };
    return { error: err instanceof Error ? err.message : 'Unable to create user.', status: 500 };
  }
}

// ─── Update EPC scopes for a user ────────────────────────────────────────────

export async function updateEpcScopes(tenantId: string, userId: string, body: unknown) {
  const { scopes } = body as { scopes: string[] };

  const user = await prisma.user.findFirst({ where: { id: userId, tenantId }, select: { id: true } });
  if (!user) return { error: 'User not found.', status: 404 };

  try {
    // Delete all existing grants for this user, then insert new ones
    await prisma.$executeRaw`DELETE FROM epc_access_grants WHERE "userId" = ${userId}`;

    if (scopes?.length) {
      await prisma.$executeRaw`
        INSERT INTO epc_access_grants (id, "tenantId", "userId", scope)
        SELECT gen_random_uuid()::text, ${tenantId}, ${userId}, unnest(${scopes}::text[])
        ON CONFLICT ("userId", scope) DO NOTHING
      `;
    }

    return { data: { success: true } };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update scopes.', status: 500 };
  }
}

// ─── Update user role ─────────────────────────────────────────────────────────

export async function updateEpcUserRole(tenantId: string, userId: string, body: unknown) {
  const { isAdmin } = body as { isAdmin: boolean };

  const user = await prisma.user.findFirst({ where: { id: userId, tenantId }, select: { id: true } });
  if (!user) return { error: 'User not found.', status: 404 };

  await prisma.user.update({
    where: { id: userId },
    data: { role: isAdmin ? 'admin' : 'sales_rep' },
  });

  return { data: { success: true } };
}

// ─── Delete EPC user ──────────────────────────────────────────────────────────

export async function deleteEpcUser(tenantId: string, userId: string, requesterId: string) {
  if (userId === requesterId) return { error: 'You cannot delete your own account.', status: 400 };

  const user = await prisma.user.findFirst({ where: { id: userId, tenantId }, select: { id: true } });
  if (!user) return { error: 'User not found.', status: 404 };

  await prisma.user.delete({ where: { id: userId } });
  return { data: { success: true } };
}

// ─── Get scopes for a user ────────────────────────────────────────────────────

export async function getEpcScopes(userId: string): Promise<string[]> {
  const user = await prisma.user.findFirst({ where: { id: userId }, select: { role: true } });
  if (user?.role === 'admin') return EPC_SCOPES.map((s) => s.key);

  const rows = await prisma.$queryRaw<{ scope: string }[]>`
    SELECT scope FROM epc_access_grants WHERE "userId" = ${userId}
  `;
  return rows.map((r) => r.scope);
}
