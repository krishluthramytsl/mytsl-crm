import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { enrichLead, enrichBatch } from './enrichment.service';
import { writeEmail, type EmailTone, type EmailGoal } from './aiEmail.service';
import { prisma } from '@bd-crm/database';
import { upsertIcpConfig, getIcpConfig, rescoreAllLeads } from '../leads/icp.service';
import { checkDuplicate } from '../leads/deduplication.service';
import { logGeminiCost } from '../../lib/apiCostLogger';

const router = Router();
router.use(authenticate);

// Enrich single lead
router.post('/leads/:id/enrich', async (req: Request, res: Response) => {
  try {
    const result = await enrichLead(req.params['id']!, req.user!.tenantId);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Batch enrich
router.post('/leads/enrich/batch', async (req: Request, res: Response) => {
  const { leadIds } = req.body as { leadIds: string[] };
  if (!Array.isArray(leadIds) || leadIds.length === 0) { res.status(422).json({ error: 'leadIds array is required' }); return; }
  if (leadIds.length > 50) { res.status(422).json({ error: 'Max 50 leads per batch' }); return; }
  const results = await enrichBatch(leadIds, req.user!.tenantId);
  res.json(results);
});

// ICP config
router.get('/icp', async (req: Request, res: Response) => {
  const config = await getIcpConfig(req.user!.tenantId);
  res.json(config ?? {});
});

router.put('/icp', async (req: Request, res: Response) => {
  const config = await upsertIcpConfig(req.user!.tenantId, req.body);
  res.json(config);
});

router.post('/icp/rescore', async (req: Request, res: Response) => {
  rescoreAllLeads(req.user!.tenantId).catch(() => {});
  res.json({ message: 'Rescoring all leads in background' });
});

// AI SDR Agent (Feature 38)
router.post('/sdr/run', async (req: Request, res: Response) => {
  const { runSdrAgent } = await import('./sdr.service');
  try {
    const result = await runSdrAgent(req.user!.tenantId);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// CRM AI Assistant — natural language query
router.post('/query', async (req: Request, res: Response) => {
  const { query } = req.body as { query?: string };
  if (!query?.trim()) { res.status(422).json({ error: 'query is required' }); return; }

  const geminiKey = process.env['GEMINI_API_KEY'];
  if (!geminiKey) { res.status(400).json({ error: 'GEMINI_API_KEY not configured' }); return; }

  try {
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const model = new GoogleGenerativeAI(geminiKey).getGenerativeModel({ model: 'gemini-2.5-flash' });

    const plan = await model.generateContent(`
You are a CRM query assistant. Analyze the user query and return ONLY valid JSON (no markdown).

User query: "${query.replace(/"/g, "'")}"

Return JSON:
{
  "intent": "leads|deals|tasks|activities|dashboard|unknown",
  "summary": "brief human-readable description of what is being fetched",
  "params": {
    "status": "new|contacted|qualified|proposal|won|lost (for leads only, optional)",
    "stage": "discovery|proposal|negotiation|closed_won|closed_lost (for deals only, optional)",
    "filter": "overdue|today|upcoming|completed|all (for tasks only, optional)",
    "search": "search term (for leads only, optional)",
    "tags": "comma-separated tags (optional)",
    "scoreMin": 0,
    "location": "city or country (optional)"
  }
}

Examples:
- "show hot leads" → {"intent":"leads","summary":"Hot leads","params":{"tags":"hot"}}
- "deals in proposal" → {"intent":"deals","summary":"Proposal deals","params":{"stage":"proposal"}}
- "overdue tasks" → {"intent":"tasks","summary":"Overdue tasks","params":{"filter":"overdue"}}
- "won deals" → {"intent":"deals","summary":"Closed won deals","params":{"stage":"closed_won"}}
- "leads from bangalore" → {"intent":"leads","summary":"Leads from Bangalore","params":{"search":"bangalore"}}
- "qualified leads" → {"intent":"leads","summary":"Qualified leads","params":{"status":"qualified"}}
`);

    logGeminiCost(req.user!.tenantId, req.user!.userId, 'ai/query', { query }).catch(() => {});

    let planJson: any;
    try {
      planJson = JSON.parse(plan.response.text().trim().replace(/^```json\n?/, '').replace(/\n?```$/, ''));
    } catch { res.status(400).json({ error: 'Failed to parse query plan' }); return; }

    const { intent, summary, params = {} } = planJson;
    const tenantId = req.user!.tenantId;
    let results: any[] = [];
    let total = 0;

    if (intent === 'leads') {
      const where: any = { tenantId, isDeleted: false };
      if (params.status) where.status = params.status;
      if (params.search) where.OR = [
        { firstName: { contains: params.search, mode: 'insensitive' } },
        { lastName: { contains: params.search, mode: 'insensitive' } },
        { company: { contains: params.search, mode: 'insensitive' } },
        { location: { contains: params.search, mode: 'insensitive' } },
        { country: { contains: params.search, mode: 'insensitive' } },
      ];
      if (params.tags) where.tags = { hasSome: params.tags.split(',').map((t: string) => t.trim()) };
      if (params.scoreMin) where.score = { gte: Number(params.scoreMin) };
      const { prisma } = await import('@bd-crm/database');
      results = await prisma.lead.findMany({ where, take: 10, orderBy: { score: 'desc' }, select: { id: true, firstName: true, lastName: true, company: true, status: true, score: true, email: true, location: true, source: true } });
      total = results.length;
    } else if (intent === 'deals') {
      const where: any = { tenantId };
      if (params.stage) where.stage = params.stage;
      const { prisma } = await import('@bd-crm/database');
      results = await prisma.deal.findMany({ where, take: 10, orderBy: { value: 'desc' }, include: { lead: { select: { firstName: true, lastName: true, company: true } } } });
      total = results.length;
    } else if (intent === 'tasks') {
      const { prisma } = await import('@bd-crm/database');
      const now = new Date();
      const todayStart = new Date(now); todayStart.setHours(0,0,0,0);
      const todayEnd = new Date(now); todayEnd.setHours(23,59,59,999);
      const where: any = { tenantId };
      const f = params.filter ?? 'all';
      if (f === 'overdue') { where.isCompleted = false; where.dueDate = { lt: now }; }
      else if (f === 'today') { where.isCompleted = false; where.dueDate = { gte: todayStart, lte: todayEnd }; }
      else if (f === 'upcoming') { where.isCompleted = false; where.dueDate = { gte: now }; }
      else if (f === 'completed') { where.isCompleted = true; }
      results = await prisma.task.findMany({ where, take: 10, orderBy: { dueDate: 'asc' }, include: { lead: { select: { firstName: true, lastName: true, company: true } } } });
      total = results.length;
    } else if (intent === 'dashboard') {
      const { prisma } = await import('@bd-crm/database');
      const [leadCount, dealValue, tasksDue] = await Promise.all([
        prisma.lead.count({ where: { tenantId, isDeleted: false } }),
        prisma.deal.aggregate({ where: { tenantId, stage: { notIn: ['closed_won', 'closed_lost'] } }, _sum: { value: true } }),
        prisma.task.count({ where: { tenantId, isCompleted: false, dueDate: { lt: new Date() } } }),
      ]);
      results = [{ totalLeads: leadCount, pipelineValue: Number(dealValue._sum.value ?? 0), overdueTasks: tasksDue }];
      total = 1;
    }

    res.json({ intent, summary, results, total });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Multilingual translate
router.post('/translate', async (req: Request, res: Response) => {
  const { text, targetLanguage } = req.body as { text?: string; targetLanguage?: string };
  if (!text || !targetLanguage) { res.status(422).json({ error: 'text and targetLanguage are required' }); return; }
  try {
    const key = process.env['GEMINI_API_KEY'];
    if (!key) throw new Error('GEMINI_API_KEY not configured');
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const model = new GoogleGenerativeAI(key).getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent(
      `Translate the following text to ${targetLanguage}. Return only the translated text, no explanation:\n\n${text}`
    );
    logGeminiCost(req.user!.tenantId, req.user!.userId, 'ai/translate', { targetLanguage }).catch(() => {});
    res.json({ translated: result.response.text().trim(), targetLanguage });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// AI cold email writer
router.post('/write-email', async (req: Request, res: Response) => {
  const { leadId, tone, goal } = req.body as { leadId?: string; tone?: string; goal?: string };
  if (!leadId || !tone || !goal) { res.status(422).json({ error: 'leadId, tone, and goal are required' }); return; }
  try {
    const result = await writeEmail(leadId, req.user!.tenantId, tone as EmailTone, goal as EmailGoal);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// AI Proposal Generator (Feature 48)
router.post('/leads/:id/proposal', async (req: Request, res: Response) => {
  const geminiKey = process.env['GEMINI_API_KEY'];
  if (!geminiKey) { res.status(400).json({ error: 'GEMINI_API_KEY not configured' }); return; }

  const lead = await prisma.lead.findFirst({
    where: { id: req.params['id']!, tenantId: req.user!.tenantId },
    select: { firstName: true, lastName: true, company: true, title: true, industry: true, email: true, website: true, location: true, notes: true },
  });
  if (!lead) { res.status(404).json({ error: 'Lead not found' }); return; }

  const tenant = await prisma.tenant.findUnique({ where: { id: req.user!.tenantId }, select: { name: true } });
  const user = await prisma.user.findUnique({ where: { id: req.user!.userId }, select: { name: true, email: true } });
  const today = new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });

  try {
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const model = new GoogleGenerativeAI(geminiKey).getGenerativeModel({ model: 'gemini-2.5-flash' });

    const result = await model.generateContent(`
Create a professional business proposal for the following. Return ONLY a JSON with one key "sections": array of {title, content}.

Seller: ${tenant?.name ?? 'Our Company'}
Seller Contact: ${user?.name ?? 'Sales Team'} (${user?.email ?? ''})
Date: ${today}

Prospect: ${lead.firstName} ${lead.lastName}, ${lead.title ?? ''} at ${lead.company ?? 'their company'}
Industry: ${lead.industry ?? 'unknown'}
Location: ${lead.location ?? ''}
Notes from discovery: ${lead.notes ?? 'None provided'}

Include these sections:
1. Executive Summary (2 paragraphs personalised to their business)
2. Understanding Your Challenges (3 pain points based on industry/notes)
3. Our Proposed Solution (specific features of BD CRM relevant to them)
4. Investment (mention Starter ₹999/mo, Growth ₹2999/mo, Enterprise custom — recommend one)
5. Why Choose Us (3 differentiators)
6. Next Steps (clear CTA)
`);

    const text = result.response.text().trim().replace(/^```json\n?/, '').replace(/\n?```$/, '');
    const { sections } = JSON.parse(text);
    logGeminiCost(req.user!.tenantId, req.user!.userId, 'ai/proposal', { leadId: req.params['id'] }).catch(() => {});

    res.json({ sections, meta: { lead: `${lead.firstName} ${lead.lastName}`, company: lead.company, date: today, preparedBy: user?.name, preparedFor: lead.company } });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Sales Coach AI (Feature 56)
router.get('/coach/:userId', async (req: Request, res: Response) => {
  const geminiKey = process.env['GEMINI_API_KEY'];
  if (!geminiKey) { res.status(400).json({ error: 'GEMINI_API_KEY not configured' }); return; }

  const userId = req.params['userId']!;
  const tenantId = req.user!.tenantId;
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [user, activities, tasks, deals] = await Promise.all([
    prisma.user.findFirst({ where: { id: userId, tenantId }, select: { name: true, role: true } }),
    prisma.activity.findMany({ where: { userId, tenantId, createdAt: { gte: weekAgo } }, select: { type: true, subject: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 30 }),
    prisma.task.findMany({ where: { userId, tenantId }, select: { isCompleted: true, priority: true, dueDate: true }, take: 20 }),
    prisma.deal.findMany({ where: { assignedTo: userId, tenantId }, select: { stage: true, value: true } }),
  ]);

  if (!user) { res.status(404).json({ error: 'User not found' }); return; }

  const activitySummary = activities.map(a => `${a.type}: ${a.subject}`).join('\n');
  const tasksOverdue = tasks.filter(t => !t.isCompleted && t.dueDate && new Date(t.dueDate) < new Date()).length;
  const tasksCompleted = tasks.filter(t => t.isCompleted).length;
  const pipelineValue = deals.filter(d => !['closed_won', 'closed_lost'].includes(d.stage)).reduce((s, d) => s + Number(d.value), 0);
  const dealsWon = deals.filter(d => d.stage === 'closed_won').length;

  try {
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const model = new GoogleGenerativeAI(geminiKey).getGenerativeModel({ model: 'gemini-2.5-flash' });

    const result = await model.generateContent(`
You are an expert sales coach. Analyze this sales rep's week and provide coaching.

Rep: ${user.name} (${user.role})
Activities this week: ${activities.length} (${activitySummary || 'none'})
Tasks: ${tasksCompleted} completed, ${tasksOverdue} overdue
Pipeline: ${deals.length} deals, ₹${pipelineValue.toLocaleString()} value
Deals won: ${dealsWon}

Provide coaching in JSON:
{
  "score": 0-100,
  "highlights": ["2-3 things they did well"],
  "improvements": ["2-3 specific things to improve"],
  "thisWeekFocus": "one specific action to prioritize this week",
  "motivationalNote": "one encouraging sentence"
}
`);

    const text = result.response.text().trim().replace(/^```json\n?/, '').replace(/\n?```$/, '');
    logGeminiCost(req.user!.tenantId, req.user!.userId, 'ai/coach', { targetUserId: req.params['userId'] }).catch(() => {});
    res.json({ ...JSON.parse(text), rep: user.name, weekSummary: { activities: activities.length, tasksCompleted, tasksOverdue, dealsWon, pipelineValue } });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Win/Loss AI Analysis (Feature 47)
router.post('/deals/:id/analyze', async (req: Request, res: Response) => {
  const geminiKey = process.env['GEMINI_API_KEY'];
  if (!geminiKey) { res.status(400).json({ error: 'GEMINI_API_KEY not configured' }); return; }

  const deal = await prisma.deal.findFirst({
    where: { id: req.params['id']!, tenantId: req.user!.tenantId },
    include: {
      lead: { select: { firstName: true, lastName: true, company: true, industry: true, score: true, source: true, location: true } },
    },
  });
  if (!deal) { res.status(404).json({ error: 'Deal not found' }); return; }

  const activities = await prisma.activity.findMany({
    where: { leadId: deal.leadId, tenantId: req.user!.tenantId },
    orderBy: { createdAt: 'asc' },
    select: { type: true, subject: true, createdAt: true },
    take: 30,
  });

  const timeline = activities.map(a => `${a.type}: "${a.subject}" (${a.createdAt.toISOString().slice(0, 10)})`).join('\n');
  const outcome = deal.stage === 'closed_won' ? 'WON' : 'LOST';

  try {
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    const model = new GoogleGenerativeAI(geminiKey).getGenerativeModel({ model: 'gemini-2.5-flash' });

    const result = await model.generateContent(`
Analyze this CRM deal and explain why it was ${outcome}.

Deal: "${deal.title}"
Value: ${deal.currency} ${Number(deal.value).toLocaleString()}
Lead: ${deal.lead.firstName} ${deal.lead.lastName} at ${deal.lead.company ?? 'unknown'} (${deal.lead.industry ?? 'unknown industry'})
Lead Score: ${deal.lead.score}/100
Source: ${deal.lead.source}
Location: ${deal.lead.location ?? 'unknown'}

Activity timeline:
${timeline || 'No activities logged'}

Provide exactly 3 key reasons for the ${outcome} outcome. Be specific and actionable.
Respond in JSON only: {"outcome":"${outcome}","reasons":["reason 1","reason 2","reason 3"],"recommendation":"one sentence on what to do differently next time"}`
    );

    const text = result.response.text().trim().replace(/^```json\n?/, '').replace(/\n?```$/, '');
    const analysis = JSON.parse(text);

    // Log as activity
    await prisma.activity.create({
      data: {
        tenantId: req.user!.tenantId,
        leadId: deal.leadId,
        userId: req.user!.userId,
        type: 'note',
        subject: `AI Analysis: Deal ${outcome} — ${deal.title}`,
        body: `Reasons:\n${analysis.reasons.map((r: string, i: number) => `${i + 1}. ${r}`).join('\n')}\n\nRecommendation: ${analysis.recommendation}`,
      },
    });

    logGeminiCost(req.user!.tenantId, req.user!.userId, 'ai/deals/analyze', { dealId: req.params['id'] }).catch(() => {});
    res.json(analysis);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Duplicate check
router.post('/leads/check-duplicate', async (req: Request, res: Response) => {
  const { email, phone, firstName, lastName } = req.body as { email?: string; phone?: string; firstName: string; lastName: string };
  if (!firstName || !lastName) { res.status(422).json({ error: 'firstName and lastName are required' }); return; }
  const result = await checkDuplicate(req.user!.tenantId, { email, phone, firstName, lastName });
  res.json(result);
});

export default router;
