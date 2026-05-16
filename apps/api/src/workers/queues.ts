import { Queue } from 'bullmq';
import { redis } from '../lib/redis';

const connection = redis;

export const taskReminderQueue = new Queue('task-reminders', { connection });
export const importQueue = new Queue('lead-imports', { connection });
export const emailQueue = new Queue('emails', { connection });
