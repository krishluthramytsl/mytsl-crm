import { prisma } from '@bd-crm/database';

export async function listSignatures(tenantId: string, leadId?: string) {
  return prisma.signature.findMany({
    where: { tenantId, ...(leadId && { leadId }) },
    include: { lead: { select: { firstName: true, lastName: true, company: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getSignature(tenantId: string, id: string) {
  return prisma.signature.findFirst({
    where: { id, tenantId },
    include: { lead: { select: { id: true, firstName: true, lastName: true, email: true, company: true } } },
  });
}

export async function getSignatureByToken(token: string) {
  return prisma.signature.findUnique({ where: { token } });
}

export async function createSignature(tenantId: string, data: {
  leadId: string; title: string; signerName: string; signerEmail: string; quoteId?: string;
}) {
  return prisma.signature.create({
    data: { tenantId, ...data },
    include: { lead: { select: { firstName: true, lastName: true, company: true } } },
  });
}

export async function sendSignatureRequest(tenantId: string, id: string, userId: string) {
  const sig = await prisma.signature.findFirst({
    where: { id, tenantId },
    include: { lead: true },
  });
  if (!sig) return null;

  const updated = await prisma.signature.update({
    where: { id },
    data: { status: 'sent', sentAt: new Date() },
  });

  await prisma.activity.create({
    data: {
      tenantId, leadId: sig.leadId, userId,
      type: 'email_sent',
      subject: `Signature request sent: ${sig.title}`,
      body: `E-signature request sent to ${sig.signerName} (${sig.signerEmail}).`,
    },
  });

  return { ...updated, signUrl: `${process.env['APP_URL'] ?? 'http://localhost:3000'}/sign/${sig.token}` };
}

export async function recordView(token: string, ipAddress?: string, userAgent?: string) {
  const sig = await prisma.signature.findUnique({ where: { token } });
  if (!sig || sig.status === 'signed' || sig.status === 'declined') return sig;
  if (!sig.viewedAt) {
    return prisma.signature.update({
      where: { token },
      data: { status: 'viewed', viewedAt: new Date(), ipAddress, userAgent },
    });
  }
  return sig;
}

export async function recordSignature(token: string, signatureData: string, ipAddress?: string) {
  const sig = await prisma.signature.findUnique({ where: { token } });
  if (!sig || sig.status === 'signed' || sig.status === 'declined') return null;

  const updated = await prisma.signature.update({
    where: { token },
    data: { status: 'signed', signedAt: new Date(), signatureData, ipAddress },
  });

  await prisma.activity.create({
    data: {
      tenantId: sig.tenantId, leadId: sig.leadId, userId: sig.tenantId,
      type: 'note',
      subject: `Document signed: ${sig.title}`,
      body: `${sig.signerName} signed "${sig.title}" on ${new Date().toLocaleDateString()}.`,
    },
  });

  return updated;
}

export async function recordDecline(token: string, reason?: string) {
  const sig = await prisma.signature.findUnique({ where: { token } });
  if (!sig || sig.status === 'signed' || sig.status === 'declined') return null;

  const updated = await prisma.signature.update({
    where: { token },
    data: { status: 'declined', declinedAt: new Date(), declineReason: reason },
  });

  await prisma.activity.create({
    data: {
      tenantId: sig.tenantId, leadId: sig.leadId, userId: sig.tenantId,
      type: 'note',
      subject: `Document declined: ${sig.title}`,
      body: `${sig.signerName} declined to sign "${sig.title}".${reason ? ` Reason: ${reason}` : ''}`,
    },
  });

  return updated;
}

export async function deleteSignature(tenantId: string, id: string) {
  const existing = await prisma.signature.findFirst({ where: { id, tenantId } });
  if (!existing) return null;
  return prisma.signature.delete({ where: { id } });
}

export async function getSignatureStats(tenantId: string) {
  const [total, sent, viewed, signed, declined] = await Promise.all([
    prisma.signature.count({ where: { tenantId } }),
    prisma.signature.count({ where: { tenantId, status: 'sent' } }),
    prisma.signature.count({ where: { tenantId, status: 'viewed' } }),
    prisma.signature.count({ where: { tenantId, status: 'signed' } }),
    prisma.signature.count({ where: { tenantId, status: 'declined' } }),
  ]);
  return { total, sent, viewed, signed, declined };
}
