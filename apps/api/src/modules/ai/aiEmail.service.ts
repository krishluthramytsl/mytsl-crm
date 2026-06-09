import { GoogleGenerativeAI } from '@google/generative-ai';
import { prisma } from '@bd-crm/database';
import { logger } from '../../lib/logger';

function getClient() {
  const key = process.env['GEMINI_API_KEY'];
  if (!key) throw new Error('GEMINI_API_KEY not configured');
  return new GoogleGenerativeAI(key);
}

export type EmailTone = 'formal' | 'casual' | 'direct';
export type EmailGoal = 'book_demo' | 'schedule_call' | 'get_reply' | 'send_quote';

const GOAL_LABELS: Record<EmailGoal, string> = {
  book_demo:     'book a product demo',
  schedule_call: 'schedule a discovery call',
  get_reply:     'get a reply to start a conversation',
  send_quote:    'send a pricing quote and get approval',
};

const TONE_LABELS: Record<EmailTone, string> = {
  formal:  'professional and formal',
  casual:  'friendly and conversational',
  direct:  'concise and direct — no fluff',
};

export async function writeEmail(leadId: string, tenantId: string, tone: EmailTone, goal: EmailGoal) {
  const lead = await prisma.lead.findFirst({
    where: { id: leadId, tenantId, isDeleted: false },
    select: { firstName: true, lastName: true, company: true, title: true, industry: true, location: true },
  });
  if (!lead) throw new Error('Lead not found');

  const genAI = getClient();
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  const context = [
    `Name: ${lead.firstName} ${lead.lastName}`,
    lead.title    ? `Title: ${lead.title}`       : null,
    lead.company  ? `Company: ${lead.company}`   : null,
    lead.industry ? `Industry: ${lead.industry}` : null,
    lead.location ? `Location: ${lead.location}` : null,
  ].filter(Boolean).join('\n');

  const prompt = `Write a cold outreach email for the following prospect.

Prospect info:
${context}

Tone: ${TONE_LABELS[tone]}
Goal: ${GOAL_LABELS[goal]}

Rules:
- Subject line: punchy, under 60 characters, no emoji
- Body: 3–5 sentences max
- Personalise using their name, company, industry where relevant
- End with a clear single call-to-action
- No generic phrases like "I hope this email finds you well"
- No placeholder brackets like [Your Name]
- Sign off with "Best," only

Respond in this exact JSON format (no markdown, no extra text):
{"subject":"...","body":"..."}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const json = JSON.parse(text.replace(/^```json\n?/, '').replace(/\n?```$/, ''));
    return { subject: json.subject as string, body: json.body as string };
  } catch (err) {
    logger.error('AI email writer failed', err);
    throw new Error('Failed to generate email — check GEMINI_API_KEY');
  }
}
