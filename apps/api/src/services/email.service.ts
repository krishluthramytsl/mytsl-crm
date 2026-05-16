import nodemailer from 'nodemailer';
import { logger } from '../utils/logger';

function createTransport() {
  if (process.env['SENDGRID_API_KEY']) {
    return nodemailer.createTransport({
      host: 'smtp.sendgrid.net',
      port: 587,
      auth: {
        user: 'apikey',
        pass: process.env['SENDGRID_API_KEY'],
      },
    });
  }

  return nodemailer.createTransport({
    jsonTransport: true,
  });
}

const transport = createTransport();
const FROM = process.env['EMAIL_FROM'] ?? 'noreply@bdcrm.local';

export async function sendTaskReminderEmail(opts: {
  to: string;
  userName: string;
  taskTitle: string;
  dueDate: Date;
  leadName: string;
  company: string;
  reminderType: '24h' | '1h';
}): Promise<void> {
  const timeLabel = opts.reminderType === '24h' ? '24 hours' : '1 hour';
  const subject = `Reminder: "${opts.taskTitle}" is due in ${timeLabel}`;
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #6366f1;">Task Reminder</h2>
      <p>Hi ${opts.userName},</p>
      <p>Your task <strong>${opts.taskTitle}</strong> is due in <strong>${timeLabel}</strong>.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
        <tr>
          <td style="padding: 8px; font-weight: bold; color: #555;">Lead</td>
          <td style="padding: 8px;">${opts.leadName}</td>
        </tr>
        <tr>
          <td style="padding: 8px; font-weight: bold; color: #555;">Company</td>
          <td style="padding: 8px;">${opts.company}</td>
        </tr>
        <tr>
          <td style="padding: 8px; font-weight: bold; color: #555;">Due Date</td>
          <td style="padding: 8px;">${opts.dueDate.toLocaleString()}</td>
        </tr>
      </table>
      <p style="color: #888; font-size: 12px;">BD CRM — you're on it.</p>
    </div>
  `;

  try {
    await transport.sendMail({ from: FROM, to: opts.to, subject, html });
  } catch (err) {
    logger.error('Failed to send task reminder email', err);
  }
}

export async function sendOverdueDigest(opts: {
  to: string;
  userName: string;
  tasks: Array<{ title: string; leadName: string; dueDate: Date }>;
}): Promise<void> {
  const subject = `You have ${opts.tasks.length} overdue task${opts.tasks.length > 1 ? 's' : ''}`;
  const taskRows = opts.tasks
    .map(
      (t) =>
        `<tr><td style="padding:8px">${t.title}</td><td style="padding:8px">${t.leadName}</td><td style="padding:8px;color:red">${t.dueDate.toLocaleDateString()}</td></tr>`
    )
    .join('');

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #ef4444;">Overdue Tasks</h2>
      <p>Hi ${opts.userName}, you have overdue tasks that need attention:</p>
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr style="background: #f3f4f6;">
            <th style="padding:8px; text-align:left">Task</th>
            <th style="padding:8px; text-align:left">Lead</th>
            <th style="padding:8px; text-align:left">Due</th>
          </tr>
        </thead>
        <tbody>${taskRows}</tbody>
      </table>
    </div>
  `;

  try {
    await transport.sendMail({ from: FROM, to: opts.to, subject, html });
  } catch (err) {
    logger.error('Failed to send overdue digest', err);
  }
}
