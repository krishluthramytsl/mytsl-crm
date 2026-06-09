import { prisma } from '@bd-crm/database';
import { personalise } from '../email/bulkEmail.service';
import { emailQueue } from '../../workers/queues';
import { logger } from '../../lib/logger';

export interface SequenceStep {
  id: string;
  type: 'email' | 'wait';
  // email step
  templateId?: string;
  subject?: string;
  body?: string;
  // wait step
  days?: number;
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────

export async function listSequences(tenantId: string) {
  const seqs = await prisma.sequence.findMany({
    where: { tenantId },
    orderBy: { updatedAt: 'desc' },
    include: { _count: { select: { enrollments: true } } },
  });
  return seqs.map((s) => ({ ...s, enrollmentCount: s._count.enrollments }));
}

export async function getSequence(id: string, tenantId: string) {
  return prisma.sequence.findFirst({ where: { id, tenantId } });
}

export async function createSequence(tenantId: string, data: { name: string; steps: SequenceStep[] }) {
  return prisma.sequence.create({ data: { tenantId, name: data.name, steps: data.steps as any } });
}

export async function updateSequence(id: string, tenantId: string, data: Partial<{ name: string; steps: SequenceStep[]; isActive: boolean }>) {
  const existing = await prisma.sequence.findFirst({ where: { id, tenantId } });
  if (!existing) return null;
  return prisma.sequence.update({ where: { id }, data: { ...data, steps: data.steps ? (data.steps as any) : undefined } });
}

export async function deleteSequence(id: string, tenantId: string) {
  const existing = await prisma.sequence.findFirst({ where: { id, tenantId } });
  if (!existing) return false;
  await prisma.sequence.delete({ where: { id } });
  return true;
}

// ─── Enrollment ───────────────────────────────────────────────────────────────

export async function enrollLeads(sequenceId: string, tenantId: string, userId: string, leadIds: string[]) {
  const sequence = await prisma.sequence.findFirst({ where: { id: sequenceId, tenantId } });
  if (!sequence) throw new Error('Sequence not found');

  const steps = sequence.steps as SequenceStep[];
  if (!steps.length) throw new Error('Sequence has no steps');

  // Find first wait step at beginning to set nextRunAt; otherwise schedule immediately
  const firstStep = steps[0];
  const nextRunAt = firstStep?.type === 'wait'
    ? new Date(Date.now() + (firstStep.days ?? 1) * 24 * 60 * 60 * 1000)
    : new Date();

  const results = await Promise.allSettled(
    leadIds.map((leadId) =>
      prisma.sequenceEnrollment.upsert({
        where: { sequenceId_leadId: { sequenceId, leadId } },
        update: { status: 'active', currentStep: 0, nextRunAt, updatedAt: new Date() },
        create: { tenantId, sequenceId, leadId, userId, currentStep: 0, status: 'active', nextRunAt },
      })
    )
  );

  const enrolled = results.filter((r) => r.status === 'fulfilled').length;
  return { enrolled, skipped: leadIds.length - enrolled };
}

export async function unenrollLead(sequenceId: string, leadId: string, tenantId: string) {
  return prisma.sequenceEnrollment.updateMany({
    where: { sequenceId, leadId, tenantId },
    data: { status: 'stopped' },
  });
}

export async function getEnrollments(sequenceId: string, tenantId: string) {
  return prisma.sequenceEnrollment.findMany({
    where: { sequenceId, tenantId },
    include: { lead: { select: { id: true, firstName: true, lastName: true, company: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

// ─── Worker logic (called by sequence.worker.ts every 30 min) ─────────────────

export async function processSequences(): Promise<void> {
  const now = new Date();
  const due = await prisma.sequenceEnrollment.findMany({
    where: { status: 'active', nextRunAt: { lte: now } },
    include: {
      sequence: true,
      lead: { select: { id: true, firstName: true, lastName: true, email: true, company: true, title: true, industry: true } },
    },
    take: 200,
  });

  for (const enrollment of due) {
    try {
      await processEnrollment(enrollment);
    } catch (err) {
      logger.error(`Sequence enrollment ${enrollment.id} failed`, err);
    }
  }
}

async function processEnrollment(enrollment: any) {
  const steps = enrollment.sequence.steps as SequenceStep[];
  let stepIndex = enrollment.currentStep;

  // Skip past wait steps
  while (stepIndex < steps.length && steps[stepIndex]?.type === 'wait') {
    stepIndex++;
  }

  if (stepIndex >= steps.length) {
    await prisma.sequenceEnrollment.update({ where: { id: enrollment.id }, data: { status: 'completed' } });
    return;
  }

  const step = steps[stepIndex]!;

  if (step.type === 'email') {
    if (!enrollment.lead.email) {
      // Skip this step, move to next
    } else {
      const subject = personalise(step.subject ?? '', enrollment.lead);
      const body = step.body ?? '';

      const log = await prisma.emailLog.create({
        data: {
          tenantId: enrollment.tenantId,
          leadId: enrollment.lead.id,
          userId: enrollment.userId,
          templateId: step.templateId,
          subject,
          toEmail: enrollment.lead.email,
          status: 'queued',
        },
      });

      await emailQueue.add('send-email', { logId: log.id }, { attempts: 3 });
    }
  }

  // Advance to next step
  const nextStepIndex = stepIndex + 1;

  if (nextStepIndex >= steps.length) {
    await prisma.sequenceEnrollment.update({ where: { id: enrollment.id }, data: { status: 'completed', currentStep: nextStepIndex } });
    return;
  }

  const nextStep = steps[nextStepIndex]!;
  const nextRunAt = nextStep.type === 'wait'
    ? new Date(Date.now() + (nextStep.days ?? 1) * 24 * 60 * 60 * 1000)
    : new Date(Date.now() + 60_000); // 1 min delay for back-to-back email steps

  await prisma.sequenceEnrollment.update({
    where: { id: enrollment.id },
    data: { currentStep: nextStepIndex, nextRunAt },
  });
}
