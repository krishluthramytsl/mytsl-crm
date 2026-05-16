import { Request, Response } from 'express';
import { z } from 'zod';
import { LeadStatus, LeadSource, UserRole } from '@bd-crm/shared';
import * as leadsService from '../services/leads.service';

const createLeadSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  company: z.string().optional(),
  title: z.string().optional(),
  industry: z.string().optional(),
  source: z.nativeEnum(LeadSource).optional(),
  status: z.nativeEnum(LeadStatus).optional(),
  score: z.number().int().min(0).max(100).optional(),
  assignedTo: z.string().optional(),
  tags: z.array(z.string()).optional(),
  notes: z.string().optional(),
  website: z.string().url().optional().or(z.literal('')),
  linkedinUrl: z.string().url().optional().or(z.literal('')),
  location: z.string().optional(),
  country: z.string().optional(),
}).refine((d) => d.email || d.phone, {
  message: 'At least one of email or phone is required',
});

const updateLeadSchema = createLeadSchema.partial().refine(
  (d) => {
    if (d.email !== undefined || d.phone !== undefined) return d.email || d.phone;
    return true;
  },
  { message: 'At least one of email or phone is required' }
);

const filtersSchema = z.object({
  status: z.string().optional(),
  source: z.string().optional(),
  industry: z.string().optional(),
  scoreMin: z.coerce.number().optional(),
  scoreMax: z.coerce.number().optional(),
  assignedTo: z.string().optional(),
  tags: z.string().optional(),
  search: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(25),
  sortBy: z.enum(['name', 'score', 'createdAt', 'updatedAt']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export async function list(req: Request, res: Response): Promise<void> {
  const parse = filtersSchema.safeParse(req.query);
  if (!parse.success) {
    res.status(422).json({ error: 'Invalid query parameters' });
    return;
  }

  const filters = {
    ...parse.data,
    tags: parse.data.tags?.split(',').filter(Boolean),
    status: parse.data.status?.split(',') as any,
    source: parse.data.source?.split(',') as any,
  };

  const result = await leadsService.listLeads(
    req.user!.tenantId,
    filters,
    req.user!.userId,
    req.user!.role
  );
  res.json(result);
}

export async function getById(req: Request, res: Response): Promise<void> {
  const lead = await leadsService.getLeadById(req.params['id']!, req.user!.tenantId);
  if (!lead) {
    res.status(404).json({ error: 'Lead not found' });
    return;
  }
  if (req.user!.role === UserRole.SALES_REP && lead.assignedTo !== req.user!.userId) {
    res.status(403).json({ error: 'Access denied' });
    return;
  }
  res.json(lead);
}

export async function create(req: Request, res: Response): Promise<void> {
  const parse = createLeadSchema.safeParse(req.body);
  if (!parse.success) {
    const first = parse.error.errors[0];
    res.status(422).json({ error: first?.message ?? 'Validation failed', field: first?.path.join('.') });
    return;
  }

  const lead = await leadsService.createLead(parse.data, req.user!.tenantId);
  res.status(201).json(lead);
}

export async function update(req: Request, res: Response): Promise<void> {
  const parse = updateLeadSchema.safeParse(req.body);
  if (!parse.success) {
    const first = parse.error.errors[0];
    res.status(422).json({ error: first?.message ?? 'Validation failed', field: first?.path.join('.') });
    return;
  }

  const lead = await leadsService.updateLead(req.params['id']!, req.user!.tenantId, parse.data);
  if (!lead) {
    res.status(404).json({ error: 'Lead not found' });
    return;
  }
  res.json(lead);
}

export async function remove(req: Request, res: Response): Promise<void> {
  const lead = await leadsService.softDeleteLead(req.params['id']!, req.user!.tenantId);
  if (!lead) {
    res.status(404).json({ error: 'Lead not found' });
    return;
  }
  res.json({ success: true });
}

export async function assign(req: Request, res: Response): Promise<void> {
  const { assignedTo } = req.body as { assignedTo: string };
  if (!assignedTo) {
    res.status(422).json({ error: 'assignedTo is required' });
    return;
  }

  try {
    const lead = await leadsService.assignLead(req.params['id']!, req.user!.tenantId, assignedTo);
    if (!lead) { res.status(404).json({ error: 'Lead not found' }); return; }
    res.json(lead);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
}

export async function updateStage(req: Request, res: Response): Promise<void> {
  const { status } = req.body as { status: string };
  if (!Object.values(LeadStatus).includes(status as LeadStatus)) {
    res.status(422).json({ error: 'Invalid status', field: 'status' });
    return;
  }

  const lead = await leadsService.updateLeadStage(
    req.params['id']!,
    req.user!.tenantId,
    status,
    req.user!.userId
  );
  if (!lead) { res.status(404).json({ error: 'Lead not found' }); return; }
  res.json(lead);
}

export async function stats(req: Request, res: Response): Promise<void> {
  const result = await leadsService.getLeadStats(req.user!.tenantId);
  res.json(result);
}

export async function bulk(req: Request, res: Response): Promise<void> {
  const { action, ids, assignedTo, status, tag } = req.body as {
    action: string;
    ids: string[];
    assignedTo?: string;
    status?: string;
    tag?: string;
  };

  if (!Array.isArray(ids) || ids.length === 0) {
    res.status(422).json({ error: 'ids array is required' });
    return;
  }

  try {
    switch (action) {
      case 'assign':
        if (!assignedTo) { res.status(422).json({ error: 'assignedTo required' }); return; }
        await leadsService.bulkAssign(ids, req.user!.tenantId, assignedTo);
        break;
      case 'status':
        if (!status) { res.status(422).json({ error: 'status required' }); return; }
        await leadsService.bulkUpdateStatus(ids, req.user!.tenantId, status);
        break;
      case 'tag':
        if (!tag) { res.status(422).json({ error: 'tag required' }); return; }
        await leadsService.bulkAddTag(ids, req.user!.tenantId, tag);
        break;
      case 'delete':
        await leadsService.bulkDelete(ids, req.user!.tenantId);
        break;
      default:
        res.status(422).json({ error: 'Invalid bulk action' });
        return;
    }
    res.json({ success: true, count: ids.length });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
}
