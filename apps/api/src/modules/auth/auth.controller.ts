import { Request, Response } from 'express';
import { z } from 'zod';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { UserRole } from '@bd-crm/shared';
import * as authService from './auth.service';
import { prisma } from '@bd-crm/database';

const logoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = path.resolve(process.cwd(), 'uploads', 'logos');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `${(req as any).user!.tenantId}${ext}`);
  },
});

export const logoUpload = multer({
  storage: logoStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(png|jpeg|gif|svg\+xml|webp)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only image files are allowed (png, jpg, gif, svg, webp)'));
  },
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const registerTenantSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).regex(/[A-Z]/, 'Must contain uppercase').regex(/[0-9]/, 'Must contain number'),
  name: z.string().min(2),
  companyName: z.string().min(2),
});

const registerUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).regex(/[A-Z]/, 'Must contain uppercase').regex(/[0-9]/, 'Must contain number'),
  name: z.string().min(2),
  role: z.nativeEnum(UserRole).default(UserRole.SALES_REP),
});

export async function login(req: Request, res: Response): Promise<void> {
  const parse = loginSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(422).json({ error: parse.error.errors[0]?.message ?? 'Validation failed' });
    return;
  }

  const result = await authService.loginUser(parse.data.email, parse.data.password);
  if (!result) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  res.cookie('refreshToken', result.refreshToken, {
    httpOnly: true,
    secure: process.env['NODE_ENV'] === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/v1/auth',
  });

  res.json({ user: result.user, tokens: { accessToken: result.accessToken, refreshToken: result.refreshToken, expiresIn: 86400 } });
}

export async function registerTenant(req: Request, res: Response): Promise<void> {
  const parse = registerTenantSchema.safeParse(req.body);
  if (!parse.success) {
    const first = parse.error.errors[0];
    res.status(422).json({ error: first?.message ?? 'Validation failed', field: first?.path.join('.') });
    return;
  }

  const result = await authService.registerTenant(parse.data.email, parse.data.password, parse.data.name, parse.data.companyName);
  if (!result) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  res.status(201).json({ success: true, data: result });
}

export async function registerUser(req: Request, res: Response): Promise<void> {
  if (!req.user || req.user.role !== UserRole.ADMIN) {
    res.status(403).json({ error: 'Only admins can create users' });
    return;
  }

  const parse = registerUserSchema.safeParse(req.body);
  if (!parse.success) {
    const first = parse.error.errors[0];
    res.status(422).json({ error: first?.message ?? 'Validation failed', field: first?.path.join('.') });
    return;
  }

  const user = await authService.registerUser(parse.data.email, parse.data.password, parse.data.name, parse.data.role, req.user.tenantId);
  if (!user) {
    res.status(409).json({ error: 'User with this email already exists' });
    return;
  }

  res.status(201).json({ success: true, data: user });
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.['refreshToken'] ?? req.body?.refreshToken;
  if (!token) {
    res.status(401).json({ error: 'Refresh token required' });
    return;
  }

  const accessToken = await authService.refreshAccessToken(token);
  if (!accessToken) {
    res.status(401).json({ error: 'Invalid or expired refresh token' });
    return;
  }

  res.json({ accessToken, expiresIn: 86400 });
}

export async function logout(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.['refreshToken'] ?? req.body?.refreshToken;
  if (token) await authService.logoutUser(token);
  res.clearCookie('refreshToken', { path: '/api/v1/auth' });
  res.json({ success: true });
}

export async function me(req: Request, res: Response): Promise<void> {
  const user = await authService.getMe(req.user!.userId);
  if (!user) { res.status(404).json({ error: 'User not found' }); return; }
  res.json(user);
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  const { name } = req.body as { name?: string };
  if (!name?.trim()) { res.status(422).json({ error: 'name is required' }); return; }
  const user = await authService.updateProfile(req.user!.userId, { name: name.trim() });
  res.json(user);
}

export async function changePassword(req: Request, res: Response): Promise<void> {
  const { currentPassword, newPassword } = req.body as { currentPassword?: string; newPassword?: string };
  if (!currentPassword || !newPassword) { res.status(422).json({ error: 'currentPassword and newPassword are required' }); return; }
  if (newPassword.length < 8) { res.status(422).json({ error: 'New password must be at least 8 characters' }); return; }
  const result = await authService.changePassword(req.user!.userId, currentPassword, newPassword);
  if (!result.success) { res.status(400).json({ error: result.error }); return; }
  res.json({ success: true });
}

export async function listTeamMembers(req: Request, res: Response): Promise<void> {
  if (!['admin', 'manager'].includes(req.user!.role)) { res.status(403).json({ error: 'Access denied' }); return; }
  const users = await authService.listTeamMembers(req.user!.tenantId);
  res.json(users);
}

export async function updateUserRole(req: Request, res: Response): Promise<void> {
  if (req.user!.role !== UserRole.ADMIN) { res.status(403).json({ error: 'Admin only' }); return; }
  const { role } = req.body as { role?: string };
  if (!role || !Object.values(UserRole).includes(role as UserRole)) { res.status(422).json({ error: 'Invalid role' }); return; }
  if (req.params['id'] === req.user!.userId) { res.status(400).json({ error: 'Cannot change your own role' }); return; }
  const user = await authService.updateUserRole(req.params['id']!, req.user!.tenantId, role as UserRole);
  if (!user) { res.status(404).json({ error: 'User not found' }); return; }
  res.json(user);
}

export async function deleteUser(req: Request, res: Response): Promise<void> {
  if (req.user!.role !== UserRole.ADMIN) { res.status(403).json({ error: 'Admin only' }); return; }
  if (req.params['id'] === req.user!.userId) { res.status(400).json({ error: 'Cannot delete yourself' }); return; }
  const ok = await authService.deleteUser(req.params['id']!, req.user!.tenantId);
  if (!ok) { res.status(404).json({ error: 'User not found' }); return; }
  res.json({ success: true });
}

export async function toggleUserActive(req: Request, res: Response): Promise<void> {
  if (req.user!.role !== UserRole.ADMIN) { res.status(403).json({ error: 'Admin only' }); return; }
  if (req.params['id'] === req.user!.userId) { res.status(400).json({ error: 'Cannot deactivate yourself' }); return; }
  const { isActive } = req.body as { isActive?: boolean };
  if (typeof isActive !== 'boolean') { res.status(422).json({ error: 'isActive (boolean) is required' }); return; }
  const user = await authService.toggleUserActive(req.params['id']!, req.user!.tenantId, isActive);
  if (!user) { res.status(404).json({ error: 'User not found' }); return; }
  res.json(user);
}

export async function getTenant(req: Request, res: Response): Promise<void> {
  const tenant = await authService.getTenant(req.user!.tenantId);
  if (!tenant) { res.status(404).json({ error: 'Tenant not found' }); return; }
  res.json(tenant);
}

export async function updateTenant(req: Request, res: Response): Promise<void> {
  if (req.user!.role !== UserRole.ADMIN) { res.status(403).json({ error: 'Admin only' }); return; }
  const { name, logoUrl, primaryColor } = req.body as { name?: string; logoUrl?: string | null; primaryColor?: string | null };
  if (name !== undefined && !name.trim()) { res.status(422).json({ error: 'name cannot be empty' }); return; }
  if (primaryColor !== undefined && primaryColor !== null && !/^#[0-9a-fA-F]{6}$/.test(primaryColor)) {
    res.status(422).json({ error: 'primaryColor must be a valid hex color (e.g. #6366f1)' }); return;
  }
  const tenant = await authService.updateTenant(req.user!.tenantId, {
    ...(name !== undefined && { name: name.trim() }),
    ...(logoUrl !== undefined && { logoUrl: logoUrl || null }),
    ...(primaryColor !== undefined && { primaryColor: primaryColor || null }),
  });
  res.json(tenant);
}

export async function uploadLogo(req: Request, res: Response): Promise<void> {
  if (req.user!.role !== UserRole.ADMIN) { res.status(403).json({ error: 'Admin only' }); return; }
  const file = (req as any).file as Express.Multer.File | undefined;
  if (!file) { res.status(422).json({ error: 'No file uploaded' }); return; }
  const base = (process.env['API_URL'] ?? 'http://localhost:4000').replace(/\/$/, '');
  const logoUrl = `${base}/uploads/logos/${file.filename}`;
  await prisma.tenant.update({ where: { id: req.user!.tenantId }, data: { logoUrl } });
  res.json({ logoUrl });
}
