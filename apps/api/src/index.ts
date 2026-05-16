import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { prisma } from '@bd-crm/database';
import { logger } from './lib/logger';
import { apiRateLimiter } from './middleware/rateLimiter';
import { swaggerSpec } from './lib/swagger';

import authRoutes from './modules/auth/auth.routes';
import leadsRoutes from './modules/leads/leads.routes';
import activitiesRoutes from './modules/activities/activities.routes';
import tasksRoutes from './modules/tasks/tasks.routes';
import dealsRoutes from './modules/deals/deals.routes';
import tagsRoutes from './modules/tags/tags.routes';
import dashboardRoutes from './modules/dashboard/dashboard.routes';
import importRoutes from './modules/import/import.routes';
import scraperRoutes from './modules/scraper/scraper.routes';
import aiRoutes from './modules/ai/ai.routes';
import formsRoutes from './modules/forms/forms.routes';

const app = express();
const PORT = parseInt(process.env['PORT'] ?? '4000', 10);

// ─── Security & parsing ───────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env['CORS_ORIGIN'] ?? 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ─── Rate limiting ────────────────────────────────────────────────────────────
app.use('/api', apiRateLimiter);

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), env: process.env['NODE_ENV'] });
});

// ─── Swagger docs ─────────────────────────────────────────────────────────────
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'BD CRM API Docs',
  customCss: '.swagger-ui .topbar { display: none }',
}));
app.get('/api-docs.json', (_req, res) => res.json(swaggerSpec));

// ─── API v1 routes ────────────────────────────────────────────────────────────
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/leads', leadsRoutes);
app.use('/api/v1/activities', activitiesRoutes);
app.use('/api/v1/tasks', tasksRoutes);
app.use('/api/v1/deals', dealsRoutes);
app.use('/api/v1/tags', tagsRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/import', importRoutes);
app.use('/api/v1/scraper', scraperRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/forms', formsRoutes);

// ─── 404 handler ──────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ─── Global error handler ─────────────────────────────────────────────────────
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error('Unhandled error', { error: err.message, stack: err.stack });
  res.status(500).json({ error: process.env['NODE_ENV'] === 'production' ? 'Internal server error' : err.message });
});

// ─── Start ────────────────────────────────────────────────────────────────────
async function start() {
  try {
    await prisma.$connect();
    logger.info('Database connected');

    app.listen(PORT, () => {
      logger.info(`BD CRM API running on http://localhost:${PORT}`);
      logger.info(`Environment: ${process.env['NODE_ENV'] ?? 'development'}`);
    });
  } catch (err) {
    logger.error('Failed to start server', err);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await prisma.$disconnect();
  process.exit(0);
});

start();
