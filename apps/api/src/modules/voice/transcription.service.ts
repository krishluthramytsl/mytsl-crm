import { GoogleGenerativeAI } from '@google/generative-ai';
import { prisma } from '@bd-crm/database';
import { logger } from '../../lib/logger';

interface CallSummary {
  summary: string[];
  actionItems: string[];
}

async function summarizeTranscript(transcript: string): Promise<CallSummary | null> {
  const key = process.env['GEMINI_API_KEY'];
  if (!key) return null;

  const model = new GoogleGenerativeAI(key).getGenerativeModel({ model: 'gemini-2.5-flash' });
  const prompt = `Summarize this sales call transcript in exactly 3 short bullet points, and extract any concrete action items (follow-ups, things to send, meetings to book).

Transcript:
${transcript}

Respond in this exact JSON format (no markdown, no extra text):
{"summary":["point 1","point 2","point 3"],"actionItems":["action 1","action 2"]}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim().replace(/^```json\n?/, '').replace(/\n?```$/, '');
    const parsed = JSON.parse(text);
    return { summary: parsed.summary ?? [], actionItems: parsed.actionItems ?? [] };
  } catch (err) {
    logger.error('Call transcript summarization failed', err);
    return null;
  }
}

export async function summarizeCall(voiceCallId: string): Promise<void> {
  const call = await prisma.voiceCall.findUnique({ where: { id: voiceCallId } });
  if (!call || !call.transcript) return;

  const result = await summarizeTranscript(call.transcript);
  if (!result) return;

  const summaryText = result.summary.map((s) => `• ${s}`).join('\n');

  await prisma.$transaction([
    prisma.voiceCall.update({
      where: { id: call.id },
      data: { summary: summaryText, actionItems: result.actionItems },
    }),
    prisma.activity.create({
      data: {
        tenantId: call.tenantId,
        leadId: call.leadId,
        userId: call.userId,
        type: 'call_made',
        subject: 'AI voice call completed',
        body: `${summaryText}\n\nTranscript:\n${call.transcript}`.slice(0, 8000),
        duration: call.duration,
      },
    }),
  ]);

  if (result.actionItems.length > 0) {
    const dueDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await prisma.task.createMany({
      data: result.actionItems.map((item) => ({
        tenantId: call.tenantId,
        userId: call.userId,
        leadId: call.leadId,
        title: item.slice(0, 200),
        priority: 'medium' as const,
        dueDate,
      })),
    });
  }
}
