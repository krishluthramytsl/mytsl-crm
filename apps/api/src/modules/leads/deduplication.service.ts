import { prisma } from '@bd-crm/database';

function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i]![j] = a[i - 1] === b[j - 1]
        ? dp[i - 1]![j - 1]!
        : 1 + Math.min(dp[i - 1]![j]!, dp[i]![j - 1]!, dp[i - 1]![j - 1]!);
    }
  }
  return dp[m]![n]!;
}

export interface DuplicateResult {
  isDuplicate: boolean;
  matchedLeadId?: string;
  matchType?: 'email' | 'phone' | 'name';
  confidence: number;
}

export async function checkDuplicate(
  tenantId: string,
  data: { email?: string; phone?: string; firstName: string; lastName: string }
): Promise<DuplicateResult> {
  // Exact email match
  if (data.email) {
    const match = await prisma.lead.findFirst({
      where: { tenantId, email: data.email, isDeleted: false },
      select: { id: true },
    });
    if (match) return { isDuplicate: true, matchedLeadId: match.id, matchType: 'email', confidence: 1.0 };
  }

  // Exact phone match
  if (data.phone) {
    const clean = data.phone.replace(/\D/g, '');
    const match = await prisma.lead.findFirst({
      where: { tenantId, isDeleted: false, phone: { contains: clean.slice(-8) } },
      select: { id: true },
    });
    if (match) return { isDuplicate: true, matchedLeadId: match.id, matchType: 'phone', confidence: 0.95 };
  }

  // Fuzzy name match
  const fullName = `${data.firstName} ${data.lastName}`.toLowerCase();
  const candidates = await prisma.lead.findMany({
    where: {
      tenantId,
      isDeleted: false,
      firstName: { startsWith: data.firstName.slice(0, 2), mode: 'insensitive' },
    },
    select: { id: true, firstName: true, lastName: true },
    take: 20,
  });

  for (const c of candidates) {
    const candidateName = `${c.firstName} ${c.lastName}`.toLowerCase();
    const dist = levenshtein(fullName, candidateName);
    if (dist <= 2) {
      return { isDuplicate: true, matchedLeadId: c.id, matchType: 'name', confidence: 1 - dist * 0.1 };
    }
  }

  return { isDuplicate: false, confidence: 0 };
}
