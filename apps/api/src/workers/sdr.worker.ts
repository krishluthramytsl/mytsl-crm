import { Queue, Worker } from 'bullmq';
import { redis } from '../lib/redis';
import { logger } from '../lib/logger';
import { runSdrAgent } from '../modules/ai/sdr.service';
import { prisma } from '@bd-crm/database';

export const sdrQueue = new Queue('sdr-agent', { connection: redis });

// Schedule daily at 9am for all active tenants
sdrQueue.add('daily-run', {}, {
  repeat: { pattern: '0 9 * * *' },
  jobId: 'sdr-daily',
}).catch(() => {});

export const sdrWorker = new Worker(
  'sdr-agent',
  async (job) => {
    const tenantId = job.data?.tenantId;

    if (tenantId) {
      // Manual run for specific tenant
      const result = await runSdrAgent(tenantId);
      logger.info(`SDR manual run for ${tenantId}: ${result.emailsQueued} emails queued`);
      return result;
    }

    // Scheduled run — process all active tenants
    const tenants = await prisma.tenant.findMany({ where: { isActive: true }, select: { id: true, name: true } });
    logger.info(`SDR daily run: processing ${tenants.length} tenants`);
    for (const tenant of tenants) {
      await runSdrAgent(tenant.id);
    }
  },
  { connection: redis, concurrency: 1 }
);

sdrWorker.on('failed', (_, err) => logger.error('SDR agent failed', err));
