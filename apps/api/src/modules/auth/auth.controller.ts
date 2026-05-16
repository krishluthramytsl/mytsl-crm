import { Request, Response } from 'express';
import { z } from 'zod';
import { UserRole } from '@bd-crm/shared';
import * as authService from './auth.service';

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
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json(user);
}
