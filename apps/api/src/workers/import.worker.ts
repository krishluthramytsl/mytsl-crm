import { Worker } from 'bullmq';
import { prisma } from '@bd-crm/database';
import { redis } from '../lib/redis';
import { logger } from '../lib/logger';
import { processImportFile } from '../modules/import/import.service';

export function startImportWorker() {
  const worker = new Worker(
    'lead-imports',
    async (job) => {
      const { importId } = job.data as { importId: string };
      logger.info(`Processing import: ${importId}`);

      await prisma.leadImport.update({
        where: { id: importId },
        data: { status: 'processing' },
      });

      try {
        const result = await processImportFile(importId);

        await prisma.leadImport.update({
          where: { id: importId },
          data: {
            status: 'completed',
            successRows: result.success,
            skippedRows: result.skipped,
            errorRows: result.errors.length,
            errorReport: result.errors as any,
            completedAt: new Date(),
          },
        });

        logger.info(`Import complete: ${importId} — success: ${result.success}, errors: ${result.errors.length}`);
      } catch (err) {
        await prisma.leadImport.update({
          where: { id: importId },
          data: { status: 'failed', completedAt: new Date() },
        });
        throw err;
      }
    },
    { connection: redis }
  );

  worker.on('failed', (job, err) => {
    logger.error(`Import job failed: ${job?.id}`, err);
  });

  return worker;
}
