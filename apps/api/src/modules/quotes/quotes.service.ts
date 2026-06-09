import { prisma } from '@bd-crm/database';
import { Prisma } from '@bd-crm/database';
const Decimal = Prisma.Decimal;

export interface QuoteItem {
  description: string;
  qty: number;
  rate: number;
  amount: number;
}

function calcTotals(items: QuoteItem[], taxRate: number) {
  const subtotal = items.reduce((s, i) => s + i.qty * i.rate, 0);
  const total = subtotal + subtotal * (taxRate / 100);
  return { subtotal, total };
}

export async function listQuotes(tenantId: string, leadId?: string) {
  return prisma.quote.findMany({
    where: { tenantId, ...(leadId && { leadId }) },
    include: { lead: { select: { firstName: true, lastName: true, company: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getQuote(tenantId: string, id: string) {
  return prisma.quote.findFirst({
    where: { id, tenantId },
    include: { lead: { select: { id: true, firstName: true, lastName: true, company: true, email: true } } },
  });
}

export async function createQuote(tenantId: string, data: {
  leadId: string; title: string; items: QuoteItem[];
  taxRate?: number; currency?: string; notes?: string;
}) {
  const taxRate = data.taxRate ?? 0;
  const { subtotal, total } = calcTotals(data.items, taxRate);
  return prisma.quote.create({
    data: {
      tenantId, leadId: data.leadId, title: data.title,
      items: data.items as any,
      subtotal: new Decimal(subtotal), taxRate: new Decimal(taxRate), total: new Decimal(total),
      currency: data.currency ?? 'INR',
      notes: data.notes,
    },
    include: { lead: { select: { firstName: true, lastName: true, company: true } } },
  });
}

export async function updateQuote(tenantId: string, id: string, data: {
  title?: string; items?: QuoteItem[]; taxRate?: number; currency?: string; notes?: string; status?: string;
}) {
  const existing = await prisma.quote.findFirst({ where: { id, tenantId } });
  if (!existing) return null;

  const items = data.items ?? (existing.items as QuoteItem[]);
  const taxRate = data.taxRate ?? Number(existing.taxRate);
  const { subtotal, total } = calcTotals(items, taxRate);

  return prisma.quote.update({
    where: { id },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.items !== undefined && { items: data.items as any }),
      ...(data.taxRate !== undefined && { taxRate: new Decimal(taxRate) }),
      ...(data.currency !== undefined && { currency: data.currency }),
      ...(data.notes !== undefined && { notes: data.notes }),
      ...(data.status !== undefined && { status: data.status }),
      subtotal: new Decimal(subtotal),
      total: new Decimal(total),
    },
    include: { lead: { select: { firstName: true, lastName: true, company: true } } },
  });
}

export async function deleteQuote(tenantId: string, id: string) {
  const existing = await prisma.quote.findFirst({ where: { id, tenantId } });
  if (!existing) return null;
  return prisma.quote.delete({ where: { id } });
}

export async function sendQuote(tenantId: string, id: string, userId: string) {
  const quote = await prisma.quote.findFirst({
    where: { id, tenantId },
    include: { lead: { select: { id: true, firstName: true, lastName: true, email: true } } },
  });
  if (!quote) return null;

  const updated = await prisma.quote.update({
    where: { id },
    data: { status: 'sent', sentAt: new Date() },
  });

  await prisma.activity.create({
    data: {
      tenantId, leadId: quote.lead.id, userId,
      type: 'email_sent',
      subject: `Quote sent: ${quote.title}`,
      body: `Quote #${id.slice(-6).toUpperCase()} for ${quote.currency} ${Number(quote.total).toLocaleString()} sent to ${quote.lead.email ?? quote.lead.firstName}.`,
    },
  });

  return updated;
}

export async function createPaymentLink(tenantId: string, id: string) {
  const quote = await prisma.quote.findFirst({
    where: { id, tenantId },
    include: { lead: { select: { firstName: true, lastName: true, email: true } } },
  });
  if (!quote) return null;

  const keyId     = process.env['RAZORPAY_KEY_ID'];
  const keySecret = process.env['RAZORPAY_KEY_SECRET'];

  if (!keyId || !keySecret) {
    return { configured: false, message: 'Razorpay not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to your .env file.' };
  }

  const credentials = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const body = {
    amount: Math.round(Number(quote.total) * 100),
    currency: quote.currency,
    description: quote.title,
    customer: {
      name:  quote.lead ? `${quote.lead.firstName} ${quote.lead.lastName}` : undefined,
      email: quote.lead?.email ?? undefined,
    },
    notify: { email: !!quote.lead?.email },
    reminder_enable: true,
    notes: { quoteId: id, tenantId },
    callback_url: `${process.env['API_URL'] ?? 'http://localhost:4000'}/api/v1/quotes/${id}/payment-callback`,
    callback_method: 'get',
  };

  const response = await fetch('https://api.razorpay.com/v1/payment_links', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Basic ${credentials}` },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const err: any = await response.json();
    throw new Error(err?.error?.description ?? 'Razorpay API error');
  }

  const data: any = await response.json();
  return { configured: true, paymentUrl: data.short_url, paymentLinkId: data.id };
}

export async function getQuoteStats(tenantId: string) {
  const [total, sent, accepted, declined] = await Promise.all([
    prisma.quote.count({ where: { tenantId } }),
    prisma.quote.count({ where: { tenantId, status: 'sent' } }),
    prisma.quote.count({ where: { tenantId, status: 'accepted' } }),
    prisma.quote.count({ where: { tenantId, status: 'declined' } }),
  ]);
  const totalValue = await prisma.quote.aggregate({ where: { tenantId, status: 'accepted' }, _sum: { total: true } });
  return { total, sent, accepted, declined, acceptedValue: Number(totalValue._sum.total ?? 0) };
}
