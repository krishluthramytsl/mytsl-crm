import 'dotenv/config';
import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { prisma } from '@bd-crm/database';
import { logger } from './lib/logger';
import './workers/email.worker';
import './workers/sequence.worker';
import './workers/sdr.worker';
import { apiRateLimiter, aiRateLimiter, scraperRateLimiter, emailRateLimiter, paidApiRateLimiter } from './middleware/rateLimiter';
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
import templatesRoutes from './modules/templates/templates.routes';
import emailRoutes from './modules/email/email.routes';
import trackingRoutes from './modules/email/tracking.routes';
import sequencesRoutes from './modules/sequences/sequences.routes';
import webhookRoutes from './modules/webhooks/webhook.routes';
import analyticsRoutes from './modules/analytics/analytics.routes';
import workflowRoutes from './modules/workflows/workflow.routes';
import quotesRoutes from './modules/quotes/quotes.routes';
import signaturesRoutes from './modules/signatures/signatures.routes';
import billingRoutes from './modules/billing/billing.routes';
import epcRoutes from './modules/epc/epc.routes';
import propertiesRoutes from './modules/properties/properties.routes';
import customFieldsRoutes from './modules/custom-fields/custom-fields.routes';
import companiesRoutes from './modules/companies/companies.routes';
import contactsRoutes from './modules/contacts/contacts.routes';
import attachmentsRoutes from './modules/attachments/attachments.routes';
import productsRoutes from './modules/products/products.routes';
import goalsRoutes from './modules/goals/goals.routes';
import voiceRoutes from './modules/voice/vapi.routes';
import whatsappRoutes from './modules/whatsapp/whatsapp.routes';
import attendanceRoutes from './modules/attendance/attendance.routes';
import apiCostRoutes from './modules/billing/api-costs.routes';
import { blogsRouter, publicBlogsRouter } from './modules/blogs/blogs.routes';

const app = express();
const PORT = parseInt(process.env['PORT'] ?? '4000', 10);

// ─── Security & parsing ───────────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
}));
app.disable('x-powered-by');
app.use(cors({
  origin: process.env['CORS_ORIGIN'] ?? 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());

// Flatten array query params to prevent HTTP Parameter Pollution
app.use((req, _res, next) => {
  for (const key of Object.keys(req.query)) {
    if (Array.isArray(req.query[key])) {
      req.query[key] = (req.query[key] as string[]).at(-1) ?? '';
    }
  }
  next();
});

// Strip null bytes from request body to block null-byte injection
app.use((req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    const strip = (obj: any): any => {
      if (typeof obj === 'string') return obj.replace(/\0/g, '');
      if (Array.isArray(obj)) return obj.map(strip);
      if (obj && typeof obj === 'object') {
        for (const k of Object.keys(obj)) obj[k] = strip(obj[k]);
      }
      return obj;
    };
    req.body = strip(req.body);
  }
  next();
});

// ─── Static files (logo uploads) ──────────────────────────────────────────────
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

// ─── Public blog feed for the website (site-key auth, own limiter) ────────────
app.use('/public', publicBlogsRouter);

// ─── Rate limiting ────────────────────────────────────────────────────────────
app.use('/api', apiRateLimiter);

// Paid external API guard (must come before the broad /api/v1/scraper limiter)
app.use('/api/v1/scraper/maps', paidApiRateLimiter);
app.use('/api/v1/scraper/justdial', paidApiRateLimiter);
app.use('/api/v1/scraper/indiamart', paidApiRateLimiter);

// Per-tenant module limiters
app.use('/api/v1/ai', aiRateLimiter);
app.use('/api/v1/scraper', scraperRateLimiter);
app.use('/api/v1/email', emailRateLimiter);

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
app.use('/api/v1/templates', templatesRoutes);
app.use('/api/v1/email', emailRoutes);
app.use('/track', trackingRoutes);
app.use('/api/v1/sequences', sequencesRoutes);
app.use('/api/v1/webhooks', webhookRoutes);
app.use('/api/v1/epc', epcRoutes);
app.use('/api/v1/properties', propertiesRoutes);
app.use('/api/v1/custom-fields', customFieldsRoutes);
app.use('/api/v1/companies', companiesRoutes);
app.use('/api/v1/contacts', contactsRoutes);
app.use('/api/v1/attachments', attachmentsRoutes);
app.use('/api/v1/products', productsRoutes);
app.use('/api/v1/goals', goalsRoutes);
app.use('/api/v1/voice', voiceRoutes);
app.use('/api/v1/whatsapp', whatsappRoutes);
app.use('/api/v1/attendance', attendanceRoutes);
app.use('/api/v1/billing/api-costs', apiCostRoutes);
app.use('/api/v1/blogs', blogsRouter);

// Widget chat (public — no auth)
app.post('/api/v1/widget/:tenantId/chat', async (req, res) => {
  const { tenantId } = req.params as { tenantId: string };
  const { message, history = [], visitorData = {} } = req.body as { message: string; history: any[]; visitorData: any };

  if (!message?.trim()) { res.status(422).json({ error: 'message required' }); return; }

  const geminiKey = process.env['GEMINI_API_KEY'];
  if (!geminiKey) { res.json({ reply: "Hi! I'm your sales assistant. How can I help you today?", visitorData, leadCreated: false }); return; }

  const tenant = await import('@bd-crm/database').then(({ prisma }) =>
    prisma.tenant.findUnique({ where: { id: tenantId }, select: { name: true } })
  );
  const companyName = tenant?.name ?? 'our company';

  try {
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const model = new GoogleGenerativeAI(geminiKey).getGenerativeModel({ model: 'gemini-2.5-flash' });

    const systemPrompt = `You are a friendly sales qualification chatbot for ${companyName}. Your job is to have a natural conversation and gradually collect: visitor's name, company, email, and main challenge/need. Be conversational, not robotic. Never ask for all info at once. Once you have name + email + need, say you'll have someone reach out. Return JSON: {"reply":"your message","collected":{"name":"","company":"","email":"","need":""},"shouldCreateLead":false}. Only set shouldCreateLead:true when you have name AND email AND need. Merge new info with existing: ${JSON.stringify(visitorData)}`;

    const chatHistory = history.map((h: any) => `${h.role}: ${h.content}`).join('\n');
    const result = await model.generateContent(`${systemPrompt}\n\nConversation so far:\n${chatHistory}\n\nVisitor: ${message}`);

    const text = result.response.text().trim().replace(/^```json\n?/, '').replace(/\n?```$/, '');
    const parsed = JSON.parse(text);
    const newVisitorData = { ...visitorData, ...parsed.collected };

    let leadCreated = false;
    if (parsed.shouldCreateLead && newVisitorData.email && newVisitorData.name) {
      const [firstName, ...rest] = (newVisitorData.name as string).split(' ');
      const { prisma } = await import('@bd-crm/database');
      const existing = await prisma.lead.findFirst({ where: { tenantId, email: newVisitorData.email } });
      if (!existing) {
        await prisma.lead.create({
          data: {
            tenantId,
            firstName: firstName ?? '',
            lastName: rest.join(' ') || '',
            email: newVisitorData.email,
            company: newVisitorData.company || undefined,
            notes: newVisitorData.need ? `Chatbot: ${newVisitorData.need}` : undefined,
            source: 'website',
            status: 'new',
          },
        });
        leadCreated = true;
      }
    }

    res.json({ reply: parsed.reply, visitorData: newVisitorData, leadCreated });
  } catch (err: any) {
    res.json({ reply: "Thanks for reaching out! Our team will be happy to help. Could you share your name and email?", visitorData, leadCreated: false });
  }
});
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/workflows', workflowRoutes);
app.use('/api/v1/quotes', quotesRoutes);
app.use('/api/v1/signatures', signaturesRoutes);
app.use('/api/v1/billing', billingRoutes);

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

process.on('unhandledRejection', (reason: unknown) => {
  logger.error('Unhandled Promise Rejection (server kept alive)', { reason });
});

start();
