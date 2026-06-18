import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { leadsToCsv } from '@/lib/lead-export';
import type { Lead } from '@/lib/lead-types';

export const runtime = 'nodejs';

type EmailRequest = {
  to?: string;
  bulk?: boolean;
  attachCsv?: boolean;
  subject: string;
  body: string;
  leads: Lead[];
};

type Recipient = { email: string; name: string };

function smtpConfig() {
  const host = process.env['SMTP_HOST'];
  const port = Number(process.env['SMTP_PORT'] || 587);
  const user = process.env['SMTP_USER'];
  const pass = process.env['SMTP_PASS'];
  const from = process.env['SMTP_FROM'] || user;
  if (!host || !user || !pass || !from) return null;
  return { host, port, secure: port === 465, auth: { user, pass }, from };
}

function encodeHeader(value: string) {
  return value.replace(/\r?\n/g, ' ').trim();
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function leadRecipientName(lead: Lead) {
  return (lead.contactPersonName || lead.companyName || 'Client').trim();
}

function recipientsFromRequest(body: EmailRequest): Recipient[] {
  if (body.bulk) {
    const seen = new Set<string>();
    return body.leads
      .map((lead) => ({ email: lead.emailAddress.trim(), name: leadRecipientName(lead) }))
      .filter((recipient) => {
        const key = recipient.email.toLowerCase();
        if (!validEmail(recipient.email) || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }
  return body.to && validEmail(body.to) ? [{ email: body.to.trim(), name: 'Client' }] : [];
}

function personalizedBody(body: string, recipient: Recipient) {
  return body.replace(/\[Client Name\]/g, recipient.name || 'Client');
}

function friendlyEmailError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error || 'Email sending failed.');
  if (/daily user sending limit exceeded|550-5\.4\.5/i.test(message)) return 'Gmail daily sending limit exceeded.';
  if (/invalid login|application-specific password|required|535-5\.7\.8|username and password not accepted/i.test(message)) return 'Gmail rejected the SMTP login. Use a Gmail App Password in SMTP_PASS.';
  return message;
}

async function sendWithSmtp(config: NonNullable<ReturnType<typeof smtpConfig>>, body: EmailRequest, recipient: Recipient) {
  const transporter = nodemailer.createTransport({ host: config.host, port: config.port, secure: config.secure, auth: config.auth, connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000 });
  await transporter.sendMail({
    from: config.from,
    to: recipient.email,
    subject: encodeHeader(body.subject),
    text: personalizedBody(body.body, recipient),
    attachments: body.attachCsv === false ? [] : [{ filename: 'mytsl-crm-leads.csv', content: leadsToCsv(body.leads), contentType: 'text/csv' }],
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as EmailRequest;
    const config = smtpConfig();
    if (!body.subject?.trim() || !body.body?.trim()) return NextResponse.json({ error: 'Subject and message are required.' }, { status: 400 });
    if (!Array.isArray(body.leads) || !body.leads.length) return NextResponse.json({ error: 'Generate leads before sending email.' }, { status: 400 });
    const recipients = recipientsFromRequest(body);
    if (!recipients.length) return NextResponse.json({ error: body.bulk ? 'Generated leads do not have valid email addresses.' : 'Enter a valid recipient email address.' }, { status: 400 });
    if (body.bulk && recipients.length > 200) return NextResponse.json({ error: 'Bulk email is limited to 200 recipients at a time.' }, { status: 400 });
    const sent: string[] = [];
    const failed: Array<{ email: string; error: string }> = [];
    for (const recipient of recipients) {
      try {
        if (!config) throw new Error('SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and SMTP_FROM in .env.local.');
        await sendWithSmtp(config, body, recipient);
        sent.push(recipient.email);
      } catch (error) {
        failed.push({ email: recipient.email, error: friendlyEmailError(error) });
      }
    }
    if (!sent.length) return NextResponse.json({ error: failed[0]?.error || 'Email sending failed.', failed }, { status: 500 });
    return NextResponse.json({ ok: true, sent: sent.length, sentEmails: sent, failed });
  } catch (error) {
    return NextResponse.json({ error: friendlyEmailError(error) }, { status: 500 });
  }
}
