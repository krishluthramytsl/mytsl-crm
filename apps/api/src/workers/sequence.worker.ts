import { Queue, Worker } from 'bullmq';
import { redis } from '../lib/redis';
import { logger } from '../lib/logger';
import { processSequences } from '../modules/sequences/sequences.service';

const sequenceQueue = new Queue('sequence-processor', { connection: redis });

// Schedule a repeatable job every 30 minutes
sequenceQueue.add(
  'process',
  {},
  { repeat: { every: 30 * 60 * 1000 }, jobId: 'sequence-tick' }
).catch(() => {});

export const sequenceWorker = new Worker(
  'sequence-processor',
  async () => {
    logger.info('Processing sequence enrollments...');
    await processSequences();
  },
  { connection: redis, concurrency: 1 }
);

sequenceWorker.on('completed', () => logger.info('Sequence processing done'));
sequenceWorker.on('failed', (_, err) => logger.error('Sequence processing failed', err));
