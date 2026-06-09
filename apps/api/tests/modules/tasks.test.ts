import { req, registerAndLogin, uid, TestCtx } from '../helpers';

let ctx: TestCtx;
let leadId: string;
let taskId: string;

beforeAll(async () => {
  ctx = await registerAndLogin();
  const lead = await req('POST', '/api/v1/leads', {
    token: ctx.token,
    body: { firstName: 'Task', lastName: 'Lead', email: `tasklead-${uid()}@test.com` },
  });
  leadId = lead.body.id;
});

describe('TASKS', () => {
  describe('POST /tasks — create', () => {
    it('creates task with all fields', async () => {
      const r = await req('POST', '/api/v1/tasks', {
        token: ctx.token,
        body: {
          leadId,
          title: 'Follow up call',
          description: 'Call CEO to discuss pricing',
          dueDate: '2026-12-31T10:00:00Z',
          priority: 'high',
          assignedTo: ctx.userId,
        },
      });
      expect(r.status).toBe(201);
      expect(r.body.id).toBeDefined();
      taskId = r.body.id;
    });

    it('creates task with only title', async () => {
      const r = await req('POST', '/api/v1/tasks', {
        token: ctx.token,
        body: { title: 'Quick Task', leadId, assignedTo: ctx.userId },
      });
      expect(r.status).toBe(201);
    });

    it('rejects missing title', async () => {
      const r = await req('POST', '/api/v1/tasks', {
        token: ctx.token,
        body: { leadId },
      });
      expect(r.status).toBeGreaterThanOrEqual(400);
    });

    it('returns 401 without token', async () => {
      const r = await req('POST', '/api/v1/tasks', {
        body: { title: 'No Auth', leadId },
      });
      expect(r.status).toBe(401);
    });
  });

  describe('GET /tasks — list', () => {
    it('lists all tasks', async () => {
      const r = await req('GET', '/api/v1/tasks', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('filters tasks by leadId', async () => {
      const r = await req('GET', `/api/v1/tasks?leadId=${leadId}`, { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('filters tasks by filter=overdue', async () => {
      const r = await req('GET', '/api/v1/tasks?filter=overdue', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('filters tasks by filter=today', async () => {
      const r = await req('GET', '/api/v1/tasks?filter=today', { token: ctx.token });
      expect(r.status).toBe(200);
    });

    it('returns 401 without token', async () => {
      const r = await req('GET', '/api/v1/tasks');
      expect(r.status).toBe(401);
    });
  });

  describe('GET /tasks/:id', () => {
    it('returns task by ID', async () => {
      const r = await req('GET', `/api/v1/tasks/${taskId}`, { token: ctx.token });
      expect(r.status).toBe(200);
      expect(r.body.id).toBe(taskId);
    });

    it('returns 404 for unknown ID', async () => {
      const r = await req('GET', '/api/v1/tasks/unknown-task-id', { token: ctx.token });
      expect(r.status).toBe(404);
    });
  });

  describe('PUT /tasks/:id — update', () => {
    it('updates task title and priority', async () => {
      const r = await req('PUT', `/api/v1/tasks/${taskId}`, {
        token: ctx.token,
        body: { title: 'Updated Task', priority: 'medium' },
      });
      expect(r.status).toBe(200);
      expect(r.body.title).toBe('Updated Task');
    });
  });

  describe('POST /tasks/:id/complete', () => {
    it('marks task as complete', async () => {
      const r = await req('POST', `/api/v1/tasks/${taskId}/complete`, {
        token: ctx.token,
      });
      expect(r.status).toBe(200);
      expect(r.body.isCompleted).toBe(true);
    });
  });

  describe('DELETE /tasks/:id', () => {
    it('deletes a task', async () => {
      const t = await req('POST', '/api/v1/tasks', {
        token: ctx.token,
        body: { title: 'Delete Me', leadId, assignedTo: ctx.userId },
      });
      const del = await req('DELETE', `/api/v1/tasks/${t.body.id}`, { token: ctx.token });
      expect(del.status).toBe(200);
    });
  });
});
