import { Router } from 'express';
import type { Request, Response } from 'express';
import { prisma } from '@bd-crm/database';
import { authenticate } from '../../middleware/auth';

const router = Router();

router.get('/', authenticate, async (req: Request, res: Response) => {
  const { search, industry, page = '1', limit = '25' } = req.query as Record<string, string>;
  const take = Math.min(parseInt(limit) || 25, 100);
  const skip = (Math.max(parseInt(page) || 1, 1) - 1) * take;

  const where: any = { tenantId: req.user!.tenantId };
  if (industry) where.industry = { contains: industry, mode: 'insensitive' };
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { domain: { contains: search, mode: 'insensitive' } },
      { location: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [companies, total] = await prisma.$transaction([
    prisma.company.findMany({ where, skip, take, orderBy: { updatedAt: 'desc' } }),
    prisma.company.count({ where }),
  ]);

  const companiesWithLeads = await Promise.all(
    companies.map(async (c) => {
      const leadCount = await prisma.lead.count({
        where: { tenantId: req.user!.tenantId, company: { contains: c.name, mode: 'insensitive' }, isDeleted: false },
      });
      return { ...c, leadCount };
    })
  );

  res.json({ success: true, data: companiesWithLeads, total, page: parseInt(page) || 1, totalPages: Math.ceil(total / take) });
});

router.get('/:id', authenticate, async (req: Request, res: Response) => {
  const company = await prisma.company.findFirst({ where: { id: req.params['id'], tenantId: req.user!.tenantId } });
  if (!company) { res.status(404).json({ success: false, error: 'Not found.' }); return; }

  const leads = await prisma.lead.findMany({
    where: { tenantId: req.user!.tenantId, company: { contains: company.name, mode: 'insensitive' }, isDeleted: false },
    include: {
      deals: { orderBy: { updatedAt: 'desc' } },
      contacts: true,
      activities: { orderBy: { createdAt: 'desc' }, take: 5, include: { user: { select: { name: true } } } },
      assignedUser: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const allDeals = leads.flatMap(l => l.deals);
  const allContacts = leads.flatMap(l => l.contacts);
  const allActivities = leads.flatMap(l => l.activities.map(a => ({ ...a, leadName: `${l.firstName} ${l.lastName}` })));
  allActivities.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const pipelineValue = allDeals.filter(d => !['closed_won','closed_lost'].includes(d.stage)).reduce((s, d) => s + Number(d.value), 0);
  const wonRevenue    = allDeals.filter(d => d.stage === 'closed_won').reduce((s, d) => s + Number(d.value), 0);
  const activeDeals   = allDeals.filter(d => !['closed_won','closed_lost'].includes(d.stage)).length;

  res.json({
    success: true, ...company,
    leads: leads.map(l => ({ id: l.id, firstName: l.firstName, lastName: l.lastName, title: l.title, status: l.status, score: l.score, assignedUser: l.assignedUser })),
    deals: allDeals,
    contacts: allContacts,
    recentActivities: allActivities.slice(0, 20),
    stats: { leadCount: leads.length, dealCount: allDeals.length, activeDeals, pipelineValue, wonRevenue, contactCount: allContacts.length },
  });
});

export default router;
