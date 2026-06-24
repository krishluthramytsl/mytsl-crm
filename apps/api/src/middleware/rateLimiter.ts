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

// Per-tenant AI limiter: 20 AI calls per hour
export const aiRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  skip: skipRateLimit,
  keyGenerator: (req) => `ai:${req.user?.tenantId ?? req.ip ?? 'unknown'}`,
  message: { error: 'AI request limit reached. Maximum 20 AI calls per hour.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Per-tenant scraper limiter: 30 scrape requests per hour
export const scraperRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  skip: skipRateLimit,
  keyGenerator: (req) => `scraper:${req.user?.tenantId ?? req.ip ?? 'unknown'}`,
  message: { error: 'Scraper limit reached. Maximum 30 scrape operations per hour.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Per-tenant email limiter: 100 emails per hour
export const emailRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 100,
  skip: skipRateLimit,
  keyGenerator: (req) => `email:${req.user?.tenantId ?? req.ip ?? 'unknown'}`,
  message: { error: 'Email sending limit reached. Maximum 100 emails per hour.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Strict limiter for password changes: 3 per hour per IP
export const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  skip: skipRateLimit,
  message: { error: 'Too many password change attempts. Try again in 1 hour.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Paid external API guard: 10 per hour per tenant (Google Maps, etc.)
export const paidApiRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  skip: skipRateLimit,
  keyGenerator: (req) => `paid:${req.user?.tenantId ?? req.ip ?? 'unknown'}`,
  message: { error: 'Paid API limit reached. Maximum 10 calls per hour to prevent unexpected billing.' },
  standardHeaders: true,
  legacyHeaders: false,
});
