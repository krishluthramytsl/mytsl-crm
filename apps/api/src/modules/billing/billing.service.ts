import { prisma } from '@bd-crm/database';

export const PLANS = {
  free:       { name: 'Free',       leadLimit: 100,  price: 0,    features: ['100 leads', '1 user', 'Basic CRM'] },
  starter:    { name: 'Starter',    leadLimit: 1000, price: 999,  features: ['1,000 leads', '3 users', 'Email sequences', 'Scraper'] },
  growth:     { name: 'Growth',     leadLimit: 10000,price: 2999, features: ['10,000 leads', '10 users', 'AI features', 'Analytics', 'Workflows'] },
  enterprise: { name: 'Enterprise', leadLimit: -1,   price: -1,   features: ['Unlimited leads', 'Unlimited users', 'White-label', 'Dedicated support'] },
} as const;

export type PlanKey = keyof typeof PLANS;

export async function getSubscription(tenantId: string) {
  let sub = await prisma.subscription.findUnique({ where: { tenantId } });
  if (!sub) {
    sub = await prisma.subscription.create({
      data: { tenantId, plan: 'free', status: 'active', trialEndsAt: new Date(Date.now() + 14 * 86400_000) },
    });
  }
  return sub;
}

export async function getUsage(tenantId: string) {
  const [leadCount, userCount] = await Promise.all([
    prisma.lead.count({ where: { tenantId, isDeleted: false } }),
    prisma.user.count({ where: { tenantId, isActive: true } }),
  ]);
  return { leadCount, userCount };
}

export async function checkLeadLimit(tenantId: string): Promise<{ allowed: boolean; current: number; limit: number; plan: string }> {
  const [sub, leadCount] = await Promise.all([
    getSubscription(tenantId),
    prisma.lead.count({ where: { tenantId, isDeleted: false } }),
  ]);
  const plan  = PLANS[sub.plan as PlanKey] ?? PLANS.free;
  const limit = plan.leadLimit;
  return { allowed: limit === -1 || leadCount < limit, current: leadCount, limit, plan: sub.plan };
}

export async function upgradePlan(tenantId: string, plan: PlanKey) {
  return prisma.subscription.upsert({
    where:  { tenantId },
    update: { plan, status: 'active', updatedAt: new Date() },
    create: { tenantId, plan, status: 'active' },
  });
}

export async function getBillingStatus(tenantId: string) {
  const [sub, usage] = await Promise.all([getSubscription(tenantId), getUsage(tenantId)]);
  const plan    = PLANS[sub.plan as PlanKey] ?? PLANS.free;
  const inTrial = sub.trialEndsAt ? sub.trialEndsAt > new Date() : false;
  const trialDaysLeft = sub.trialEndsAt ? Math.max(0, Math.ceil((sub.trialEndsAt.getTime() - Date.now()) / 86400_000)) : 0;

  return {
    subscription: sub,
    plan:    { key: sub.plan, ...plan },
    usage,
    inTrial,
    trialDaysLeft,
    leadUsagePct: plan.leadLimit === -1 ? 0 : Math.min(100, Math.round((usage.leadCount / plan.leadLimit) * 100)),
  };
}
