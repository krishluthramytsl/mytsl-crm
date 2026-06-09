import rateLimit from 'express-rate-limit';
import { RATE_LIMITS } from '@bd-crm/shared';

const skipRateLimit = () => process.env['DISABLE_RATE_LIMIT'] === '1';

export const loginRateLimiter = rateLimit({
  windowMs: RATE_LIMITS.LOGIN_WINDOW_MS,
  max: RATE_LIMITS.LOGIN_MAX,
  skip: skipRateLimit,
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const apiRateLimiter = rateLimit({
  windowMs: RATE_LIMITS.API_WINDOW_MS,
  max: RATE_LIMITS.API_MAX,
  skip: skipRateLimit,
  message: { error: 'Too many requests. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const importRateLimiter = rateLimit({
  windowMs: RATE_LIMITS.IMPORT_WINDOW_MS,
  max: RATE_LIMITS.IMPORT_MAX,
  skip: skipRateLimit,
  keyGenerator: (req) => req.user?.tenantId ?? req.ip ?? 'unknown',
  message: { error: 'Import limit reached. Maximum 3 imports per hour.' },
  standardHeaders: true,
  legacyHeaders: false,
});
