import { Router } from 'express';
import { login, registerTenant, registerUser, refresh, logout, me } from './auth.controller';
import { authenticate } from '../../middleware/auth';
import { loginRateLimiter } from '../../middleware/rateLimiter';

const router = Router();

router.post('/login', loginRateLimiter, login);
router.post('/register', registerTenant);
router.post('/users', authenticate, registerUser);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', authenticate, me);

export default router;
