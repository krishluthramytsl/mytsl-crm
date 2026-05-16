import { Worker } from 'bullmq';
import { redis } from '../utils/redis';
import { prisma } from '../utils/prisma';
import { sendTaskReminderEmail } from '../services/email.service';
import { logger } from '../utils/logger';

export function startTaskReminderWorker() {
  const worker = new Worker(
    'task-reminders',
    async (job) => {
      const { taskId } = job.data as { taskId: string };

      const task = await prisma.task.findUnique({
        where: { id: taskId },
        include: {
          user: { select: { email: true, name: true } },
          lead: { select: { firstName: true, lastName: true, company: true } },
        },
      });

      if (!task || task.isCompleted) return;

      await sendTaskReminderEmail({
        to: task.user.email,
        userName: task.user.name,
        taskTitle: task.title,
        dueDate: task.dueDate!,
        leadName: `${task.lead.firstName} ${task.lead.lastName}`,
        company: task.lead.company ?? '',
        reminderType: job.name === 'reminder-24h' ? '24h' : '1h',
      });

      logger.info(`Task reminder sent: ${taskId} (${job.name})`);
    },
    { connection: redis }
  );

  worker.on('failed', (job, err) => {
    logger.error(`Task reminder job failed: ${job?.id}`, err);
  });

  return worker;
}
