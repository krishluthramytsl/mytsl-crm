import { prisma } from '@bd-crm/database';
import { logger } from '../../lib/logger';
import { personalise } from '../email/bulkEmail.service';
import { emailQueue } from '../../workers/queues';

export interface WorkflowNode {
  id: string;
  type: 'trigger' | 'action' | 'wait';
  data: {
    label: string;
    nodeType: string;
    config: Record<string, any>;
  };
  position: { x: number; y: number };
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────

export async function listWorkflows(tenantId: string) {
  const wfs = await prisma.workflow.findMany({
    where: { tenantId },
    orderBy: { updatedAt: 'desc' },
    include: { _count: { select: { executions: true } } },
  });
  return wfs.map((w) => ({ ...w, executionCount: w._count.executions }));
}

export async function getWorkflow(id: string, tenantId: string) {
  return prisma.workflow.findFirst({ where: { id, tenantId } });
}

export async function createWorkflow(tenantId: string, data: { name: string; nodes?: WorkflowNode[]; edges?: WorkflowEdge[] }) {
  return prisma.workflow.create({
    data: { tenantId, name: data.name, nodes: (data.nodes ?? []) as any, edges: (data.edges ?? []) as any },
  });
}

export async function updateWorkflow(id: string, tenantId: string, data: Partial<{ name: string; nodes: WorkflowNode[]; edges: WorkflowEdge[]; isActive: boolean }>) {
  const existing = await prisma.workflow.findFirst({ where: { id, tenantId } });
  if (!existing) return null;
  return prisma.workflow.update({ where: { id }, data: { ...data, nodes: data.nodes as any, edges: data.edges as any } });
}

export async function deleteWorkflow(id: string, tenantId: string) {
  const existing = await prisma.workflow.findFirst({ where: { id, tenantId } });
  if (!existing) return false;
  await prisma.workflow.delete({ where: { id } });
  return true;
}

export async function getExecutions(workflowId: string, tenantId: string) {
  return prisma.workflowExecution.findMany({
    where: { workflowId, tenantId },
    orderBy: { startedAt: 'desc' },
    take: 50,
    include: { workflow: { select: { name: true } } },
  });
}

// ─── Execution engine ─────────────────────────────────────────────────────────

export async function executeWorkflow(workflowId: string, tenantId: string, trigger: string, leadId?: string): Promise<void> {
  const workflow = await prisma.workflow.findFirst({ where: { id: workflowId, tenantId, isActive: true } });
  if (!workflow) return;

  const nodes = workflow.nodes as WorkflowNode[];
  const edges = workflow.edges as WorkflowEdge[];
  const log: string[] = [];

  const execution = await prisma.workflowExecution.create({
    data: { workflowId, tenantId, leadId, trigger, status: 'running' },
  });

  try {
    // Find trigger node
    const triggerNode = nodes.find((n) => n.type === 'trigger');
    if (!triggerNode) throw new Error('No trigger node found');

    // Build adjacency map
    const next = new Map<string, string[]>();
    for (const edge of edges) {
      if (!next.has(edge.source)) next.set(edge.source, []);
      next.get(edge.source)!.push(edge.target);
    }

    // Execute BFS from trigger
    const queue: string[] = [triggerNode.id];
    const visited = new Set<string>();

    while (queue.length > 0) {
      const nodeId = queue.shift()!;
      if (visited.has(nodeId)) continue;
      visited.add(nodeId);

      const node = nodes.find((n) => n.id === nodeId);
      if (!node || node.type === 'trigger') {
        const children = next.get(nodeId) ?? [];
        queue.push(...children);
        continue;
      }

      const result = await executeNode(node, tenantId, leadId, log);
      if (result === 'stop') break;

      const children = next.get(nodeId) ?? [];
      queue.push(...children);
    }

    await prisma.workflowExecution.update({
      where: { id: execution.id },
      data: { status: 'completed', completedAt: new Date(), log: log as any },
    });
  } catch (err: any) {
    log.push(`ERROR: ${err.message}`);
    await prisma.workflowExecution.update({
      where: { id: execution.id },
      data: { status: 'failed', completedAt: new Date(), log: log as any },
    });
    logger.error(`Workflow ${workflowId} execution failed`, err);
  }
}

async function executeNode(node: WorkflowNode, tenantId: string, leadId: string | undefined, log: string[]): Promise<'continue' | 'stop'> {
  const { nodeType, config } = node.data;

  switch (nodeType) {
    case 'send_email': {
      if (!leadId) { log.push('send_email: no leadId, skipped'); break; }
      const lead = await prisma.lead.findFirst({ where: { id: leadId, tenantId }, select: { email: true, firstName: true, lastName: true, company: true, title: true, industry: true } });
      if (!lead?.email) { log.push('send_email: lead has no email, skipped'); break; }
      const emailLog = await prisma.emailLog.create({
        data: { tenantId, leadId, userId: config.userId ?? (await prisma.user.findFirst({ where: { tenantId, role: 'admin' } }))!.id, templateId: config.templateId, subject: personalise(config.subject ?? 'Hello', lead as any), toEmail: lead.email, status: 'queued' },
      });
      await emailQueue.add('send-email', { logId: emailLog.id }, { attempts: 3 });
      log.push(`send_email: queued to ${lead.email}`);
      break;
    }

    case 'create_task': {
      if (!leadId) { log.push('create_task: no leadId, skipped'); break; }
      const adminUser = await prisma.user.findFirst({ where: { tenantId, role: 'admin' } });
      if (!adminUser) break;
      await prisma.task.create({
        data: { tenantId, leadId, userId: adminUser.id, title: config.title ?? 'Follow up', priority: config.priority ?? 'medium', dueDate: config.daysFromNow ? new Date(Date.now() + config.daysFromNow * 86400000) : undefined },
      });
      log.push(`create_task: "${config.title}" created`);
      break;
    }

    case 'move_stage': {
      if (!leadId || !config.status) { log.push('move_stage: missing config, skipped'); break; }
      await prisma.lead.update({ where: { id: leadId }, data: { status: config.status } });
      log.push(`move_stage: lead moved to ${config.status}`);
      break;
    }

    case 'add_tag': {
      if (!leadId || !config.tag) { log.push('add_tag: missing config, skipped'); break; }
      const lead = await prisma.lead.findFirst({ where: { id: leadId, tenantId } });
      if (lead && !lead.tags.includes(config.tag)) {
        await prisma.lead.update({ where: { id: leadId }, data: { tags: [...lead.tags, config.tag] } });
        log.push(`add_tag: added "${config.tag}"`);
      }
      break;
    }

    case 'wait': {
      // For now, log and continue — full async delay would need a BullMQ delayed job
      log.push(`wait: ${config.days ?? 1} day(s) — continued synchronously in test mode`);
      break;
    }

    case 'webhook': {
      if (!config.url) { log.push('webhook: no URL, skipped'); break; }
      try {
        const axios = (await import('axios')).default;
        await axios.post(config.url, { tenantId, leadId, trigger: 'workflow', nodeId: node.id }, { timeout: 10000 });
        log.push(`webhook: fired to ${config.url}`);
      } catch (err: any) {
        log.push(`webhook: failed — ${err.message}`);
      }
      break;
    }

    default:
      log.push(`unknown node type: ${nodeType}`);
  }

  return 'continue';
}

// ─── Trigger dispatcher (called from other modules) ───────────────────────────

export async function triggerWorkflows(tenantId: string, trigger: string, leadId?: string): Promise<void> {
  const activeWorkflows = await prisma.workflow.findMany({
    where: { tenantId, isActive: true },
  });

  for (const wf of activeWorkflows) {
    const nodes = wf.nodes as WorkflowNode[];
    const triggerNode = nodes.find((n) => n.type === 'trigger');
    if (!triggerNode) continue;
    if (triggerNode.data.nodeType === trigger) {
      executeWorkflow(wf.id, tenantId, trigger, leadId).catch((err) => logger.error(`Workflow trigger failed`, err));
    }
  }
}
