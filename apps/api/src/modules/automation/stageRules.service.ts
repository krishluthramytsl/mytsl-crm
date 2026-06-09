import { prisma } from '@bd-crm/database';
import { logger } from '../../lib/logger';

/**
 * Auto Stage Mover — checks if a lead should be moved to a new deal stage
 * based on their email engagement. Called after open/click tracking events.
 */
export async function checkAndAutoMoveStage(leadId: string, tenantId: string, event: 'opened' | 'clicked'): Promise<void> {
  try {
    // Count how many times this lead has opened emails
    const openCount = await prisma.emailLog.count({
      where: { leadId, tenantId, openedAt: { not: null } },
    });

    const clickCount = await prisma.emailLog.count({
      where: { leadId, tenantId, clickedAt: { not: null } },
    });

    // Find active deals for this lead still in discovery
    const deals = await prisma.deal.findMany({
      where: { leadId, tenantId, stage: 'discovery' },
    });

    if (!deals.length) return;

    // Rule: 2+ opens → move to proposal
    if (openCount >= 2 && event === 'opened') {
      for (const deal of deals) {
        await prisma.deal.update({ where: { id: deal.id }, data: { stage: 'proposal' } });
        await prisma.activity.create({
          data: {
            tenantId,
            leadId,
            userId: deal.assignedTo ?? (await prisma.user.findFirst({ where: { tenantId, role: 'admin' } }))!.id,
            type: 'stage_change',
            subject: `Auto-moved deal "${deal.title}" to Proposal (${openCount} email opens)`,
          },
        });
      }
      logger.info(`Auto-moved ${deals.length} deal(s) for lead ${leadId} to proposal`);
    }

    // Rule: click → move to negotiation if already in proposal
    if (event === 'clicked' && clickCount >= 1) {
      const proposalDeals = await prisma.deal.findMany({
        where: { leadId, tenantId, stage: 'proposal' },
      });
      for (const deal of proposalDeals) {
        await prisma.deal.update({ where: { id: deal.id }, data: { stage: 'negotiation' } });
        await prisma.activity.create({
          data: {
            tenantId,
            leadId,
            userId: deal.assignedTo ?? (await prisma.user.findFirst({ where: { tenantId, role: 'admin' } }))!.id,
            type: 'stage_change',
            subject: `Auto-moved deal "${deal.title}" to Negotiation (clicked email link)`,
          },
        });
      }
    }
  } catch (err) {
    logger.error('Auto stage mover failed', err);
  }
}
