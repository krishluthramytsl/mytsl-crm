import { prisma } from '@bd-crm/database';

export async function getIcpConfig(tenantId: string) {
  return prisma.icpConfig.findUnique({ where: { tenantId } });
}

export async function upsertIcpConfig(
  tenantId: string,
  data: { industries?: string[]; companySizes?: string[]; locations?: string[]; techKeywords?: string[] }
) {
  return prisma.icpConfig.upsert({
    where: { tenantId },
    update: data,
    create: { tenantId, ...data },
  });
}

export async function scoreLeadAgainstIcp(tenantId: string, lead: {
  industry?: string | null;
  location?: string | null;
  country?: string | null;
  company?: string | null;
}): Promise<number> {
  const config = await getIcpConfig(tenantId);
  if (!config) return 50;

  let score = 0;
  let factors = 0;

  if (config.industries.length > 0 && lead.industry) {
    factors++;
    const matches = config.industries.some(
      (i) => lead.industry!.toLowerCase().includes(i.toLowerCase())
    );
    if (matches) score += 25;
  }

  if (config.locations.length > 0 && (lead.location || lead.country)) {
    factors++;
    const haystack = `${lead.location ?? ''} ${lead.country ?? ''}`.toLowerCase();
    const matches = config.locations.some((l) => haystack.includes(l.toLowerCase()));
    if (matches) score += 25;
  }

  if (factors === 0) return 50;
  return Math.round((score / (factors * 25)) * 100);
}

export async function rescoreAllLeads(tenantId: string): Promise<void> {
  const leads = await prisma.lead.findMany({
    where: { tenantId, isDeleted: false },
    select: { id: true, industry: true, location: true, country: true, company: true },
    take: 500,
  });

  for (const lead of leads) {
    const score = await scoreLeadAgainstIcp(tenantId, lead);
    await prisma.lead.update({ where: { id: lead.id }, data: { score } });
  }
}
