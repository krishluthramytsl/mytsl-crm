import { prisma } from '../utils/prisma';

export async function listTags(tenantId: string) {
  return prisma.tag.findMany({
    where: { tenantId },
    orderBy: { usageCount: 'desc' },
  });
}

export async function createTag(tenantId: string, name: string, color?: string) {
  return prisma.tag.upsert({
    where: { tenantId_name: { tenantId, name } },
    update: {},
    create: { tenantId, name, color: color ?? '#6366f1' },
  });
}

export async function deleteTag(tenantId: string, name: string) {
  const tag = await prisma.tag.findFirst({ where: { tenantId, name } });
  if (!tag) return null;

  await prisma.tag.delete({ where: { id: tag.id } });
  return tag;
}

export async function syncTagCounts(tenantId: string): Promise<void> {
  const tags = await prisma.tag.findMany({ where: { tenantId } });

  await Promise.all(
    tags.map(async (tag) => {
      const count = await prisma.lead.count({
        where: { tenantId, isDeleted: false, tags: { has: tag.name } },
      });
      return prisma.tag.update({ where: { id: tag.id }, data: { usageCount: count } });
    })
  );
}
