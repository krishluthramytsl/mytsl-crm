import { Router } from 'express';
import type { Request, Response } from 'express';
import { prisma } from '@bd-crm/database';
import { authenticate } from '../../middleware/auth';

const router = Router();

router.get('/', authenticate, async (req: Request, res: Response) => {
  const { search, page = '1', limit = '25' } = req.query as Record<string, string>;
  const take = Math.min(parseInt(limit) || 25, 100);
  const skip = (Math.max(parseInt(page) || 1, 1) - 1) * take;

  const where: any = { tenantId: req.user!.tenantId };
  if (search) {
    where.OR = [
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search, mode: 'insensitive' } },
      { title: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [contacts, total] = await prisma.$transaction([
    prisma.contact.findMany({
      where,
      skip,
      take,
      orderBy: { lead: { createdAt: 'desc' } },
      include: { lead: { select: { id: true, firstName: true, lastName: true, company: true } } },
    }),
    prisma.contact.count({ where }),
  ]);

  res.json({ success: true, data: contacts, total, page: parseInt(page) || 1, totalPages: Math.ceil(total / take) });
});

router.get('/:id', authenticate, async (req: Request, res: Response) => {
  const contact = await prisma.contact.findFirst({
    where: { id: req.params['id'], tenantId: req.user!.tenantId },
    include: {
      lead: {
        select: {
          id: true, firstName: true, lastName: true, company: true, email: true, phone: true, status: true, score: true,
          activities: { orderBy: { createdAt: 'desc' }, take: 10, include: { user: { select: { name: true } } } },
          deals: { orderBy: { updatedAt: 'desc' } },
          contacts: true,
        },
      },
    },
  });
  if (!contact) { res.status(404).json({ success: false, error: 'Not found' }); return; }
  res.json({ success: true, ...contact });
});

router.put('/:id', authenticate, async (req: Request, res: Response) => {
  const { firstName, lastName, email, phone, title, isPrimary } = req.body;
  const contact = await prisma.contact.findFirst({ where: { id: req.params['id'], tenantId: req.user!.tenantId } });
  if (!contact) { res.status(404).json({ success: false, error: 'Not found' }); return; }
  const updated = await prisma.contact.update({
    where: { id: req.params['id'] },
    data: { ...(firstName && { firstName }), ...(lastName && { lastName }), ...(email !== undefined && { email }), ...(phone !== undefined && { phone }), ...(title !== undefined && { title }), ...(isPrimary !== undefined && { isPrimary }) },
  });
  res.json({ success: true, ...updated });
});

export default router;
