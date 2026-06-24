import { Router } from 'express';
import {
  login, registerTenant, registerUser, refresh, logout, me,
  updateProfile, changePassword,
  listTeamMembers, updateUserRole, toggleUserActive, deleteUser,
  getTenant, updateTenant, uploadLogo, logoUpload,
} from './auth.controller';
import { authenticate } from '../../middleware/auth';
import { loginRateLimiter, passwordResetLimiter } from '../../middleware/rateLimiter';

const router = Router();

// Public
router.post('/login', loginRateLimiter, login);
router.post('/register', registerTenant);
router.post('/refresh', refresh);
router.post('/logout', logout);

// Own profile
router.get('/me', authenticate, me);
router.put('/profile', authenticate, updateProfile);
router.put('/password', authenticate, passwordResetLimiter, changePassword);

// Team management
router.get('/users', authenticate, listTeamMembers);
router.post('/users', authenticate, registerUser);
router.put('/users/:id/role', authenticate, updateUserRole);
router.put('/users/:id/active', authenticate, toggleUserActive);
router.delete('/users/:id', authenticate, deleteUser);

// Tenant / workspace
router.get('/tenant', authenticate, getTenant);
router.put('/tenant', authenticate, updateTenant);
router.post('/tenant/logo', authenticate, logoUpload.single('logo'), uploadLogo);

export default router;
