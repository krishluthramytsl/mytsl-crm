import { prisma } from '@bd-crm/database';
import { logger } from '../../lib/logger';
import { emailQueue } from '../../workers/queues';
import { personalise } from '../email/bulkEmail.service';
import { scoreLeadAgainstIcp } from '../leads/icp.service';

export interface SdrRunResult {
  tenantId: string;
  leadsProcessed: number;
  emailsQueued: number;
  skipped: number;
  log: string[];
  startedAt: Date;
  completedAt: Date;
}

export async function runSdrAgent(tenantId: string): Promise<SdrRunResult> {
  const startedAt = new Date();
  const log: string[] = [];
  let emailsQueued = 0;
  let skipped = 0;

  log.push(`[${new Date().toISOString()}] AI SDR Agent started for tenant ${tenantId}`);

  const geminiKey = process.env['GEMINI_API_KEY'];
  if (!geminiKey) {
    log.push('❌ GEMINI_API_KEY not set — agent cannot write emails');
    return { tenantId, leadsProcessed: 0, emailsQueued: 0, skipped: 0, log, startedAt, completedAt: new Date() };
  }

  // Get uncontacted leads ordered by score
  const leads = await prisma.lead.findMany({
    where: { tenantId, status: 'new', isDeleted: false, email: { not: null } },
    orderBy: { score: 'desc' },
    take: 10,
    select: { id: true, firstName: true, lastName: true, email: true, company: true, title: true, industry: true, score: true, source: true, location: true },
  });

  log.push(`Found ${leads.length} uncontacted leads with emails`);

  const adminUser = await prisma.user.findFirst({ where: { tenantId, role: 'admin' } });
  if (!adminUser) { log.push('❌ No admin user found'); return { tenantId, leadsProcessed: leads.length, emailsQueued, skipped, log, startedAt, completedAt: new Date() }; }

  const { GoogleGenerativeAI } = await import('@google/generative-ai');
  const model = new GoogleGenerativeAI(geminiKey).getGenerativeModel({ model: 'gemini-2.5-flash' });

  for (const lead of leads) {
    if ((lead.score ?? 0) < 50) {
      log.push(`⏭️ Skipped ${lead.firstName} ${lead.lastName} (score ${lead.score} < 50)`);
      skipped++;
      continue;
    }

    try {
      // Write personalised email using Gemini
      const result = await model.generateContent(`
Write a short cold outreach email for this lead. Return ONLY JSON: {"subject":"...","body":"..."}
Name: ${lead.firstName} ${lead.lastName}
Company: ${lead.company ?? 'their company'}
Title: ${lead.title ?? 'unknown'}
Industry: ${lead.industry ?? 'unknown'}
Location: ${lead.location ?? 'unknown'}
Tone: direct and concise. Goal: schedule a 15-min call. Max 4 sentences. No fluff.`);

      const text = result.response.text().trim().replace(/^```json\n?/, '').replace(/\n?```$/, '');
      const { subject, body } = JSON.parse(text);

      // Create email log + queue
      const emailLog = await prisma.emailLog.create({
        data: {
          tenantId, leadId: lead.id, userId: adminUser.id,
          subject: personalise(subject, lead as any),
          toEmail: lead.email!,
          status: 'queued',
        },
      });
      await emailQueue.add('send-email', { logId: emailLog.id, body: personalise(body, lead as any) }, { attempts: 3 });

      // Update lead status to contacted
      await prisma.lead.update({ where: { id: lead.id }, data: { status: 'contacted' } });

      // Log activity
      await prisma.activity.create({
        data: {
          tenantId, leadId: lead.id, userId: adminUser.id,
          type: 'email_sent',
          subject: `AI SDR: Sent cold email — "${personalise(subject, lead as any)}"`,
          body: personalise(body, lead as any),
        },
      });

      log.push(`✅ Emailed ${lead.firstName} ${lead.lastName} at ${lead.company} (score ${lead.score})`);
      emailsQueued++;

      // Small delay between API calls
      await new Promise((r) => setTimeout(r, 1500));
    } catch (err: any) {
      log.push(`❌ Failed for ${lead.firstName} ${lead.lastName}: ${err.message}`);
      skipped++;
    }
  }

  const completedAt = new Date();
  log.push(`\n✅ SDR run complete — ${emailsQueued} emails queued, ${skipped} skipped`);
  logger.info(`SDR Agent: ${emailsQueued} emails queued for tenant ${tenantId}`);

  return { tenantId, leadsProcessed: leads.length, emailsQueued, skipped, log, startedAt, completedAt };
}
