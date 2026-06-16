import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '@bd-crm/database';
import { AuthPayload } from '../../middleware/auth';
import { UserRole } from '@bd-crm/shared';

const ACCESS_EXPIRY = '24h';
const REFRESH_EXPIRY = '7d';
const REFRESH_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;

function signAccess(payload: AuthPayload): string {
  const secret = process.env['JWT_SECRET'];
  if (!secret) throw new Error('JWT_SECRET not configured');
  return jwt.sign(payload, secret, { expiresIn: ACCESS_EXPIRY });
}

function signRefresh(userId: string): string {
  const secret = process.env['JWT_REFRESH_SECRET'];
  if (!secret) throw new Error('JWT_REFRESH_SECRET not configured');
  return jwt.sign({ userId }, secret, { expiresIn: REFRESH_EXPIRY });
}

export async function loginUser(email: string, password: string) {
  const user = await prisma.user.findFirst({
    where: { email, isActive: true },
    include: { tenant: true },
  });

  if (!user || !(await bcrypt.compare(password, user.password))) return null;

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  const payload: AuthPayload = { userId: user.id, tenantId: user.tenantId, role: user.role as UserRole, email: user.email };
  const accessToken = signAccess(payload);
  const refreshToken = signRefresh(user.id);

  await prisma.refreshToken.create({
    data: { token: refreshToken, userId: user.id, tenantId: user.tenantId, expiresAt: new Date(Date.now() + REFRESH_EXPIRY_MS) },
  });

  const { password: _pw, ...userPublic } = user;
  return { user: userPublic, accessToken, refreshToken };
}

export async function registerTenant(email: string, password: string, name: string, companyName: string) {
  const existing = await prisma.tenant.findFirst({ where: { users: { some: { email } } } });
  if (existing) return null;

  const hashed = await bcrypt.hash(password, 12);

  const tenant = await prisma.tenant.create({ data: { name: companyName } });
  const user = await prisma.user.create({
    data: { email, password: hashed, name, role: 'admin', tenantId: tenant.id },
  });

  const { password: _pw, ...userPublic } = user;
  return { user: userPublic, tenant };
}

export async function registerUser(email: string, password: string, name: string, role: UserRole, tenantId: string) {
  const existing = await prisma.user.findFirst({ where: { email, tenantId } });
  if (existing) return null;

  const hashed = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({ data: { email, password: hashed, name, role, tenantId } });

  const { password: _pw, ...userPublic } = user;
  return userPublic;
}

export async function refreshAccessToken(refreshToken: string) {
  const secret = process.env['JWT_REFRESH_SECRET'];
  if (!secret) throw new Error('JWT_REFRESH_SECRET not configured');

  let decoded: { userId: string };
  try {
    decoded = jwt.verify(refreshToken, secret) as { userId: string };
  } catch {
    return null;
  }

  const stored = await prisma.refreshToken.findUnique({ where: { token: refreshToken } });
  if (!stored || stored.expiresAt < new Date()) return null;

  const user = await prisma.user.findUnique({ where: { id: decoded.userId, isActive: true } });
  if (!user) return null;

  const payload: AuthPayload = { userId: user.id, tenantId: user.tenantId, role: user.role as UserRole, email: user.email };
  return signAccess(payload);
}

export async function logoutUser(refreshToken: string): Promise<void> {
  await prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
}

export async function getMe(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, role: true, tenantId: true, isActive: true, lastLoginAt: true, createdAt: true, updatedAt: true },
  });
}

export async function updateProfile(userId: string, data: { name: string }) {
  return prisma.user.update({
    where: { id: userId },
    data: { name: data.name },
    select: { id: true, email: true, name: true, role: true, tenantId: true, isActive: true, lastLoginAt: true, createdAt: true, updatedAt: true },
  });
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { success: false, error: 'User not found' };
  const valid = await bcrypt.compare(currentPassword, user.password);
  if (!valid) return { success: false, error: 'Current password is incorrect' };
  const hashed = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({ where: { id: userId }, data: { password: hashed } });
  return { success: true };
}

export async function listTeamMembers(tenantId: string) {
  return prisma.user.findMany({
    where: { tenantId },
    select: { id: true, email: true, name: true, role: true, isActive: true, lastLoginAt: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  });
}

export async function updateUserRole(userId: string, tenantId: string, role: UserRole) {
  const user = await prisma.user.findFirst({ where: { id: userId, tenantId } });
  if (!user) return null;
  return prisma.user.update({
    where: { id: userId },
    data: { role },
    select: { id: true, email: true, name: true, role: true, isActive: true },
  });
}

export async function toggleUserActive(userId: string, tenantId: string, isActive: boolean) {
  const user = await prisma.user.findFirst({ where: { id: userId, tenantId } });
  if (!user) return null;
  return prisma.user.update({
    where: { id: userId },
    data: { isActive },
    select: { id: true, email: true, name: true, role: true, isActive: true },
  });
}

export async function deleteUser(userId: string, tenantId: string) {
  const user = await prisma.user.findFirst({ where: { id: userId, tenantId } });
  if (!user) return false;
  await prisma.user.delete({ where: { id: userId } });
  return true;
}

export async function getTenant(tenantId: string) {
  return prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, name: true, domain: true, plan: true, logoUrl: true, primaryColor: true, createdAt: true },
  });
}

export async function updateTenant(tenantId: string, data: { name?: string; logoUrl?: string | null; primaryColor?: string | null }) {
  return prisma.tenant.update({
    where: { id: tenantId },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.logoUrl !== undefined && { logoUrl: data.logoUrl }),
      ...(data.primaryColor !== undefined && { primaryColor: data.primaryColor }),
    },
    select: { id: true, name: true, domain: true, plan: true, logoUrl: true, primaryColor: true, createdAt: true },
  });
}
