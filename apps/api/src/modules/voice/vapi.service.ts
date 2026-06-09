import axios from 'axios';
import { prisma } from '@bd-crm/database';
import { logger } from '../../lib/logger';
import { summarizeCall } from './transcription.service';

const VAPI_BASE_URL = 'https://api.vapi.ai';

function getClient() {
  const apiKey = process.env['VAPI_API_KEY'];
  const phoneNumberId = process.env['VAPI_PHONE_NUMBER_ID'];
  if (!apiKey) throw new Error('VAPI_API_KEY not configured');
  if (!phoneNumberId) throw new Error('VAPI_PHONE_NUMBER_ID not configured');
  return {
    apiKey,
    phoneNumberId,
    http: axios.create({
      baseURL: VAPI_BASE_URL,
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    }),
  };
}

function buildAssistant(leadName: string, company: string | null) {
  return {
    name: 'BD CRM Outreach Agent',
    firstMessage: `Hi, this is the BD CRM assistant calling on behalf of our team — is this ${leadName}?`,
    model: {
      provider: 'google',
      model: 'gemini-2.5-flash',
      messages: [
        {
          role: 'system',
          content: `You are a friendly, concise sales development rep calling ${leadName}${company ? ` from ${company}` : ''}.
Goals, in order:
1. Confirm you're speaking with the right person and briefly introduce why you're calling.
2. Qualify: ask about their budget range, timeline, and main pain point — one question at a time, listen, don't interrogate.
3. If they show interest, offer to book a short meeting with the team and confirm a day/time that works for them.
4. Keep the call under 5 minutes. Be polite if they want to end the call, thank them, and hang up gracefully.
Never make up pricing or commitments — just gather information and offer to schedule a follow-up.`,
        },
      ],
    },
    voice: { provider: 'playht', voiceId: 'jennifer' },
    endCallMessage: 'Thanks so much for your time — have a great day!',
  };
}

export async function startOutboundCall(opts: {
  tenantId: string;
  userId: string;
  leadId: string;
}): Promise<{ id: string; vapiCallId: string | null; status: string }> {
  const lead = await prisma.lead.findFirst({
    where: { id: opts.leadId, tenantId: opts.tenantId, isDeleted: false },
    select: { id: true, firstName: true, lastName: true, phone: true, company: true },
  });
  if (!lead) throw new Error('Lead not found');
  if (!lead.phone) throw new Error('Lead has no phone number on file');

  const { phoneNumberId, http } = getClient();
  const leadName = `${lead.firstName} ${lead.lastName}`.trim();

  const call = await prisma.voiceCall.create({
    data: {
      tenantId: opts.tenantId,
      leadId: lead.id,
      userId: opts.userId,
      phoneNumber: lead.phone,
      status: 'queued',
    },
  });

  try {
    const apiUrl = process.env['API_URL'] ?? 'http://localhost:4000';
    const { data } = await http.post('/call', {
      phoneNumberId,
      customer: { number: lead.phone, name: leadName },
      assistant: buildAssistant(leadName, lead.company),
      assistantOverrides: {
        server: { url: `${apiUrl}/api/v1/voice/webhook` },
        metadata: { voiceCallId: call.id, tenantId: opts.tenantId },
      },
    });

    const updated = await prisma.voiceCall.update({
      where: { id: call.id },
      data: { vapiCallId: data?.id ?? null, status: data?.status ?? 'queued', startedAt: new Date() },
    });
    return { id: updated.id, vapiCallId: updated.vapiCallId, status: updated.status };
  } catch (err: any) {
    await prisma.voiceCall.update({ where: { id: call.id }, data: { status: 'failed' } });
    logger.error('Vapi outbound call failed', err?.response?.data ?? err);
    throw new Error(err?.response?.data?.message ?? 'Failed to start call via Vapi');
  }
}

export async function listCalls(tenantId: string, leadId?: string) {
  return prisma.voiceCall.findMany({
    where: { tenantId, ...(leadId ? { leadId } : {}) },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { lead: { select: { firstName: true, lastName: true, company: true } } },
  });
}

export async function getCall(tenantId: string, id: string) {
  const call = await prisma.voiceCall.findFirst({
    where: { id, tenantId },
    include: { lead: { select: { firstName: true, lastName: true, company: true, phone: true } } },
  });
  if (!call) throw new Error('Call not found');
  return call;
}

interface VapiWebhookMessage {
  type?: string;
  call?: { id?: string; status?: string; startedAt?: string; endedAt?: string };
  status?: string;
  endedReason?: string;
  transcript?: string;
  recordingUrl?: string;
  durationSeconds?: number;
  artifact?: { transcript?: string; recordingUrl?: string };
}

export async function handleVapiWebhook(body: { message?: VapiWebhookMessage }): Promise<void> {
  const message = body.message;
  if (!message) return;

  const vapiCallId = message.call?.id;
  if (!vapiCallId) return;

  const call = await prisma.voiceCall.findUnique({ where: { vapiCallId } });
  if (!call) {
    logger.warn(`Vapi webhook received for unknown call ${vapiCallId}`);
    return;
  }

  const type = message.type ?? '';

  if (type === 'status-update' && message.status) {
    await prisma.voiceCall.update({ where: { id: call.id }, data: { status: message.status } });
    return;
  }

  if (type === 'end-of-call-report' || type === 'transcript' || type === 'hang') {
    const transcript = message.transcript ?? message.artifact?.transcript ?? null;
    const recordingUrl = message.recordingUrl ?? message.artifact?.recordingUrl ?? null;

    await prisma.voiceCall.update({
      where: { id: call.id },
      data: {
        status: 'ended',
        transcript: transcript ?? call.transcript,
        recordingUrl: recordingUrl ?? call.recordingUrl,
        duration: message.durationSeconds ?? call.duration,
        endedAt: new Date(),
      },
    });

    if (transcript) {
      await summarizeCall(call.id);
    }
  }
}
