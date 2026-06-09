import { Worker } from 'bullmq';
import nodemailer from 'nodemailer';
import { prisma } from '@bd-crm/database';
import { redis } from '../lib/redis';
import { logger } from '../lib/logger';

const FROM = process.env['EMAIL_FROM'] ?? 'noreply@bdcrm.local';

function createTransport() {
  if (process.env['SENDGRID_API_KEY']) {
    return nodemailer.createTransport({
      host: 'smtp.sendgrid.net',
      port: 587,
      auth: { user: 'apikey', pass: process.env['SENDGRID_API_KEY'] },
    });
  }
  return nodemailer.createTransport({ jsonTransport: true });
}

const transport = createTransport();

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

      const reminderType = job.name === 'reminder-24h' ? '24 hours' : '1 hour';
      const leadName = `${task.lead.firstName} ${task.lead.lastName}`;
      const html = `<p>Hi ${task.user.name},</p><p>Reminder: <strong>${task.title}</strong> is due in ${reminderType}.</p><p>Lead: ${leadName} (${task.lead.company ?? ''})</p>`;

      await transport.sendMail({
        from: FROM,
        to: task.user.email,
        subject: `Task Reminder: ${task.title} (due in ${reminderType})`,
        html,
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
