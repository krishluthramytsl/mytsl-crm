import axios from 'axios';
import { prisma } from '@bd-crm/database';
import { logger } from '../../lib/logger';

function getClient() {
  const accountSid = process.env['TWILIO_ACCOUNT_SID'];
  const authToken = process.env['TWILIO_AUTH_TOKEN'];
  const fromNumber = process.env['TWILIO_WHATSAPP_NUMBER'];
  if (!accountSid) throw new Error('TWILIO_ACCOUNT_SID not configured');
  if (!authToken) throw new Error('TWILIO_AUTH_TOKEN not configured');
  if (!fromNumber) throw new Error('TWILIO_WHATSAPP_NUMBER not configured');

  return {
    fromNumber,
    http: axios.create({
      baseURL: `https://api.twilio.com/2010-04-01/Accounts/${accountSid}`,
      auth: { username: accountSid, password: authToken },
    }),
  };
}

function toWhatsAppAddress(number: string): string {
  return number.startsWith('whatsapp:') ? number : `whatsapp:${number}`;
}

export async function sendWhatsAppMessage(opts: {
  tenantId: string;
  userId: string;
  leadId: string;
  message: string;
}): Promise<{ activityId: string; sid: string }> {
  const lead = await prisma.lead.findFirst({
    where: { id: opts.leadId, tenantId: opts.tenantId, isDeleted: false },
    select: { id: true, phone: true },
  });
  if (!lead) throw new Error('Lead not found');
  if (!lead.phone) throw new Error('Lead has no phone number on file');

  const { fromNumber, http } = getClient();

  try {
    const params = new URLSearchParams({
      From: toWhatsAppAddress(fromNumber),
      To: toWhatsAppAddress(lead.phone),
      Body: opts.message,
    });
    const { data } = await http.post('/Messages.json', params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });

    const activity = await prisma.activity.create({
      data: {
        tenantId: opts.tenantId,
        leadId: lead.id,
        userId: opts.userId,
        type: 'whatsapp_sent',
        subject: 'WhatsApp message sent',
        body: opts.message,
      },
    });

    return { activityId: activity.id, sid: data?.sid };
  } catch (err: any) {
    logger.error('Twilio WhatsApp send failed', err?.response?.data ?? err);
    throw new Error(err?.response?.data?.message ?? 'Failed to send WhatsApp message via Twilio');
  }
}

interface TwilioInboundPayload {
  From?: string;
  To?: string;
  Body?: string;
  MessageSid?: string;
}

function stripWhatsAppPrefix(address: string): string {
  return address.replace(/^whatsapp:/, '');
}

export async function handleInboundMessage(payload: TwilioInboundPayload): Promise<void> {
  const from = payload.From ? stripWhatsAppPrefix(payload.From) : null;
  const body = payload.Body ?? '';
  if (!from || !body) return;

  const lead = await prisma.lead.findFirst({
    where: { phone: from, isDeleted: false },
    select: { id: true, tenantId: true, assignedTo: true },
  });

  if (!lead) {
    logger.warn(`WhatsApp message received from unknown number ${from}`);
    return;
  }

  const owner = lead.assignedTo
    ?? (await prisma.user.findFirst({ where: { tenantId: lead.tenantId, role: 'admin' }, select: { id: true } }))?.id;
  if (!owner) return;

  await prisma.activity.create({
    data: {
      tenantId: lead.tenantId,
      leadId: lead.id,
      userId: owner,
      type: 'whatsapp_received',
      subject: 'WhatsApp reply received',
      body,
    },
  });
}
