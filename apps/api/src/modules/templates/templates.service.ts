import { prisma } from '@bd-crm/database';

export async function listTemplates(tenantId: string) {
  return prisma.emailTemplate.findMany({
    where: { tenantId },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function getTemplate(id: string, tenantId: string) {
  return prisma.emailTemplate.findFirst({ where: { id, tenantId } });
}

export async function createTemplate(tenantId: string, data: { name: string; subject: string; body: string; tags?: string[] }) {
  return prisma.emailTemplate.create({
    data: { tenantId, name: data.name, subject: data.subject, body: data.body, tags: data.tags ?? [] },
  });
}

export async function updateTemplate(id: string, tenantId: string, data: Partial<{ name: string; subject: string; body: string; tags: string[] }>) {
  const existing = await prisma.emailTemplate.findFirst({ where: { id, tenantId } });
  if (!existing) return null;
  return prisma.emailTemplate.update({ where: { id }, data });
}

export async function deleteTemplate(id: string, tenantId: string) {
  const existing = await prisma.emailTemplate.findFirst({ where: { id, tenantId } });
  if (!existing) return false;
  await prisma.emailTemplate.delete({ where: { id } });
  return true;
}
