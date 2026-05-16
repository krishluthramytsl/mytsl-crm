import { Worker } from 'bullmq';
import { redis } from '../utils/redis';
import { prisma } from '../utils/prisma';
import { processImportFile } from '../services/import.service';
import { logger } from '../utils/logger';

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
