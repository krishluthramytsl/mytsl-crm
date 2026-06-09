import path from 'path';
import fs from 'fs';
import { prisma } from '@bd-crm/database';

export async function listAttachments(tenantId: string, filter: { leadId?: string; dealId?: string }) {
  return prisma.attachment.findMany({
    where: { tenantId, ...filter },
    include: { uploadedBy: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createAttachment(tenantId: string, userId: string, data: {
  leadId?: string; dealId?: string;
  name: string; originalName: string; url: string; size: number; mimeType: string;
}) {
  return prisma.attachment.create({
    data: { tenantId, uploadedById: userId, ...data },
    include: { uploadedBy: { select: { id: true, name: true } } },
  });
}

export async function deleteAttachment(id: string, tenantId: string): Promise<{ filePath: string } | null> {
  const record = await prisma.attachment.findFirst({ where: { id, tenantId } });
  if (!record) return null;
  await prisma.attachment.delete({ where: { id } });
  const filePath = path.join(process.cwd(), 'uploads', 'attachments', path.basename(record.url));
  return { filePath };
}
