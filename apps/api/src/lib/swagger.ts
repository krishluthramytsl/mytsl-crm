import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'BD CRM API',
      version: '1.0.0',
      description: 'Business Development CRM — REST API documentation',
    },
    servers: [
      { url: 'http://localhost:4000/api/v1', description: 'Development' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            field: { type: 'string' },
          },
        },
        Pagination: {
          type: 'object',
          properties: {
            data: { type: 'array', items: {} },
            total: { type: 'integer' },
            page: { type: 'integer' },
            limit: { type: 'integer' },
            totalPages: { type: 'integer' },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            email: { type: 'string' },
            name: { type: 'string' },
            role: { type: 'string', enum: ['admin', 'manager', 'sales_rep'] },
            tenantId: { type: 'string' },
            isActive: { type: 'boolean' },
            lastLoginAt: { type: 'string', nullable: true },
            createdAt: { type: 'string' },
            updatedAt: { type: 'string' },
          },
        },
        Lead: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            tenantId: { type: 'string' },
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            email: { type: 'string', nullable: true },
            phone: { type: 'string', nullable: true },
            company: { type: 'string', nullable: true },
            title: { type: 'string', nullable: true },
            industry: { type: 'string', nullable: true },
            source: { type: 'string', enum: ['manual', 'csv_import', 'scraper', 'referral', 'website', 'linkedin', 'cold_outreach', 'other'] },
            status: { type: 'string', enum: ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'] },
            score: { type: 'integer', minimum: 0, maximum: 100 },
            tags: { type: 'array', items: { type: 'string' } },
            notes: { type: 'string', nullable: true },
            website: { type: 'string', nullable: true },
            linkedinUrl: { type: 'string', nullable: true },
            location: { type: 'string', nullable: true },
            country: { type: 'string', nullable: true },
            createdAt: { type: 'string' },
            updatedAt: { type: 'string' },
          },
        },
        CreateLead: {
          type: 'object',
          required: ['firstName', 'lastName'],
          properties: {
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string' },
            company: { type: 'string' },
            title: { type: 'string' },
            industry: { type: 'string' },
            source: { type: 'string', enum: ['manual', 'csv_import', 'scraper', 'referral', 'website', 'linkedin', 'cold_outreach', 'other'] },
            status: { type: 'string', enum: ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'] },
            score: { type: 'integer' },
            tags: { type: 'array', items: { type: 'string' } },
            notes: { type: 'string' },
            website: { type: 'string' },
            linkedinUrl: { type: 'string' },
            location: { type: 'string' },
            country: { type: 'string' },
          },
        },
        Activity: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            leadId: { type: 'string' },
            userId: { type: 'string' },
            type: { type: 'string', enum: ['email_sent', 'email_received', 'call_made', 'call_received', 'note', 'meeting', 'stage_change', 'task_created', 'task_completed', 'file_uploaded'] },
            subject: { type: 'string' },
            body: { type: 'string', nullable: true },
            outcome: { type: 'string', nullable: true },
            duration: { type: 'integer', nullable: true },
            createdAt: { type: 'string' },
          },
        },
        Task: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            leadId: { type: 'string' },
            userId: { type: 'string' },
            title: { type: 'string' },
            description: { type: 'string', nullable: true },
            dueDate: { type: 'string', nullable: true },
            isCompleted: { type: 'boolean' },
            priority: { type: 'string', enum: ['low', 'medium', 'high'] },
            createdAt: { type: 'string' },
          },
        },
        Deal: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            leadId: { type: 'string' },
            title: { type: 'string' },
            value: { type: 'number' },
            currency: { type: 'string' },
            stage: { type: 'string', enum: ['discovery', 'proposal', 'negotiation', 'closed_won', 'closed_lost'] },
            probability: { type: 'integer' },
            expectedCloseDate: { type: 'string', nullable: true },
            createdAt: { type: 'string' },
          },
        },
        Tag: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            color: { type: 'string' },
            usageCount: { type: 'integer' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'Auth', description: 'Authentication — login, register, token refresh' },
      { name: 'Leads', description: 'Lead management — CRUD, filters, bulk operations' },
      { name: 'Activities', description: 'Activity timeline — emails, calls, notes' },
      { name: 'Tasks', description: 'Task management with reminders' },
      { name: 'Deals', description: 'Deal pipeline management' },
      { name: 'Tags', description: 'Tag management' },
      { name: 'Dashboard', description: 'Dashboard metrics' },
    ],
    paths: {
      // ── Auth ──────────────────────────────────────────────────────────────
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Login',
          security: [],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', example: 'admin@demo.bdcrm.com' }, password: { type: 'string', example: 'Admin123!' } } } } },
          },
          responses: {
            200: { description: 'Login successful — returns user + tokens' },
            401: { description: 'Invalid credentials' },
          },
        },
      },
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Register new tenant + admin user',
          security: [],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['email', 'password', 'name', 'companyName'], properties: { email: { type: 'string' }, password: { type: 'string' }, name: { type: 'string' }, companyName: { type: 'string' } } } } },
          },
          responses: {
            201: { description: 'Tenant + admin user created' },
            409: { description: 'Email already exists' },
          },
        },
      },
      '/auth/refresh': {
        post: {
          tags: ['Auth'],
          summary: 'Refresh access token',
          security: [],
          responses: { 200: { description: 'New access token' }, 401: { description: 'Invalid refresh token' } },
        },
      },
      '/auth/logout': {
        post: {
          tags: ['Auth'],
          summary: 'Logout — invalidates refresh token',
          responses: { 200: { description: 'Logged out' } },
        },
      },
      '/auth/me': {
        get: {
          tags: ['Auth'],
          summary: 'Get current user',
          responses: { 200: { description: 'Current user', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } } },
        },
      },

      // ── Leads ─────────────────────────────────────────────────────────────
      '/leads': {
        get: {
          tags: ['Leads'],
          summary: 'List leads with filters',
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 25, maximum: 50 } },
            { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Search name, email, company, phone' },
            { name: 'status', in: 'query', schema: { type: 'string' }, description: 'Comma-separated: new,contacted,qualified' },
            { name: 'source', in: 'query', schema: { type: 'string' } },
            { name: 'tags', in: 'query', schema: { type: 'string' }, description: 'Comma-separated tag names' },
            { name: 'scoreMin', in: 'query', schema: { type: 'integer' } },
            { name: 'scoreMax', in: 'query', schema: { type: 'integer' } },
            { name: 'assignedTo', in: 'query', schema: { type: 'string' } },
            { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['name', 'score', 'createdAt', 'updatedAt'] } },
            { name: 'sortOrder', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } },
          ],
          responses: { 200: { description: 'Paginated leads list' } },
        },
        post: {
          tags: ['Leads'],
          summary: 'Create lead',
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateLead' } } } },
          responses: { 201: { description: 'Lead created', content: { 'application/json': { schema: { $ref: '#/components/schemas/Lead' } } } }, 422: { description: 'Validation error' } },
        },
      },
      '/leads/stats': {
        get: {
          tags: ['Leads'],
          summary: 'Get lead statistics',
          responses: { 200: { description: 'Lead stats by status, source, score range' } },
        },
      },
      '/leads/bulk': {
        post: {
          tags: ['Leads'],
          summary: 'Bulk operations on leads',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', properties: { action: { type: 'string', enum: ['assign', 'status', 'tag', 'delete'] }, ids: { type: 'array', items: { type: 'string' } }, assignedTo: { type: 'string' }, status: { type: 'string' }, tag: { type: 'string' } } } } },
          },
          responses: { 200: { description: 'Bulk operation successful' } },
        },
      },
      '/leads/{id}': {
        get: {
          tags: ['Leads'],
          summary: 'Get lead by ID (includes activities, tasks, deals, contacts)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Lead detail', content: { 'application/json': { schema: { $ref: '#/components/schemas/Lead' } } } }, 404: { description: 'Not found' } },
        },
        put: {
          tags: ['Leads'],
          summary: 'Update lead',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateLead' } } } },
          responses: { 200: { description: 'Updated lead' }, 404: { description: 'Not found' } },
        },
        delete: {
          tags: ['Leads'],
          summary: 'Soft delete lead',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Deleted' }, 404: { description: 'Not found' } },
        },
      },
      '/leads/{id}/assign': {
        put: {
          tags: ['Leads'],
          summary: 'Assign lead to user',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { assignedTo: { type: 'string' } } } } } },
          responses: { 200: { description: 'Lead assigned' } },
        },
      },
      '/leads/{id}/stage': {
        put: {
          tags: ['Leads'],
          summary: 'Update lead status/stage',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { status: { type: 'string', enum: ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'] } } } } } },
          responses: { 200: { description: 'Stage updated' } },
        },
      },

      // ── Activities ────────────────────────────────────────────────────────
      '/activities': {
        post: {
          tags: ['Activities'],
          summary: 'Log an activity',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['leadId', 'type', 'subject'], properties: { leadId: { type: 'string' }, type: { type: 'string', enum: ['email_sent', 'email_received', 'call_made', 'call_received', 'note', 'meeting'] }, subject: { type: 'string' }, body: { type: 'string' }, outcome: { type: 'string' }, duration: { type: 'integer', description: 'Duration in minutes' } } } } },
          },
          responses: { 201: { description: 'Activity created' } },
        },
      },
      '/activities/recent': {
        get: {
          tags: ['Activities'],
          summary: 'Get recent activities across all leads',
          responses: { 200: { description: 'Recent activities' } },
        },
      },
      '/activities/lead/{leadId}': {
        get: {
          tags: ['Activities'],
          summary: 'Get activities for a specific lead',
          parameters: [
            { name: 'leadId', in: 'path', required: true, schema: { type: 'string' } },
            { name: 'type', in: 'query', schema: { type: 'string' } },
            { name: 'page', in: 'query', schema: { type: 'integer' } },
            { name: 'limit', in: 'query', schema: { type: 'integer' } },
          ],
          responses: { 200: { description: 'Paginated activities' } },
        },
      },
      '/activities/{id}': {
        delete: {
          tags: ['Activities'],
          summary: 'Delete activity',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Deleted' }, 404: { description: 'Not found' } },
        },
      },

      // ── Tasks ─────────────────────────────────────────────────────────────
      '/tasks': {
        get: {
          tags: ['Tasks'],
          summary: 'List tasks',
          parameters: [
            { name: 'filter', in: 'query', schema: { type: 'string', enum: ['overdue', 'today', 'upcoming', 'completed', 'all'] } },
            { name: 'leadId', in: 'query', schema: { type: 'string' } },
            { name: 'page', in: 'query', schema: { type: 'integer' } },
            { name: 'limit', in: 'query', schema: { type: 'integer' } },
          ],
          responses: { 200: { description: 'Paginated tasks' } },
        },
        post: {
          tags: ['Tasks'],
          summary: 'Create task',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['leadId', 'title'], properties: { leadId: { type: 'string' }, title: { type: 'string' }, description: { type: 'string' }, dueDate: { type: 'string', format: 'date-time' }, priority: { type: 'string', enum: ['low', 'medium', 'high'] }, assignedTo: { type: 'string' } } } } },
          },
          responses: { 201: { description: 'Task created' } },
        },
      },
      '/tasks/{id}': {
        put: {
          tags: ['Tasks'],
          summary: 'Update task',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Updated task' } },
        },
      },
      '/tasks/{id}/complete': {
        post: {
          tags: ['Tasks'],
          summary: 'Mark task as complete',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Task completed' } },
        },
      },

      // ── Deals ─────────────────────────────────────────────────────────────
      '/deals': {
        get: {
          tags: ['Deals'],
          summary: 'List deals',
          parameters: [
            { name: 'stage', in: 'query', schema: { type: 'string', enum: ['discovery', 'proposal', 'negotiation', 'closed_won', 'closed_lost'] } },
            { name: 'leadId', in: 'query', schema: { type: 'string' } },
            { name: 'assignedTo', in: 'query', schema: { type: 'string' } },
          ],
          responses: { 200: { description: 'Deals list' } },
        },
        post: {
          tags: ['Deals'],
          summary: 'Create deal',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object', required: ['leadId', 'title'], properties: { leadId: { type: 'string' }, title: { type: 'string' }, value: { type: 'number' }, currency: { type: 'string', default: 'USD' }, stage: { type: 'string' }, probability: { type: 'integer' }, expectedCloseDate: { type: 'string' }, assignedTo: { type: 'string' } } } } },
          },
          responses: { 201: { description: 'Deal created' } },
        },
      },
      '/deals/pipeline': {
        get: {
          tags: ['Deals'],
          summary: 'Get pipeline summary grouped by stage',
          responses: { 200: { description: 'Pipeline by stage with count + total value' } },
        },
      },
      '/deals/{id}': {
        get: { tags: ['Deals'], summary: 'Get deal by ID', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Deal detail' } } },
        put: { tags: ['Deals'], summary: 'Update deal', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Updated deal' } } },
        delete: { tags: ['Deals'], summary: 'Delete deal', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Deleted' } } },
      },
      '/deals/{id}/stage': {
        put: {
          tags: ['Deals'],
          summary: 'Move deal to a different stage',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { stage: { type: 'string', enum: ['discovery', 'proposal', 'negotiation', 'closed_won', 'closed_lost'] } } } } } },
          responses: { 200: { description: 'Stage updated' } },
        },
      },

      // ── Tags ──────────────────────────────────────────────────────────────
      '/tags': {
        get: { tags: ['Tags'], summary: 'List all tags', responses: { 200: { description: 'Tags list sorted by usage' } } },
        post: {
          tags: ['Tags'],
          summary: 'Create tag',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['name'], properties: { name: { type: 'string' }, color: { type: 'string', description: 'Hex color e.g. #6366f1' } } } } } },
          responses: { 201: { description: 'Tag created' } },
        },
      },
      '/tags/{name}': {
        delete: { tags: ['Tags'], summary: 'Delete tag by name', parameters: [{ name: 'name', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Deleted' } } },
      },

      // ── Dashboard ─────────────────────────────────────────────────────────
      '/dashboard': {
        get: {
          tags: ['Dashboard'],
          summary: 'Get dashboard metrics',
          description: 'Returns total leads, pipeline value, tasks due today, leads over time, pipeline by stage, top sources, recent activities',
          responses: { 200: { description: 'Dashboard metrics object' } },
        },
      },
    },
  },
  apis: [],
};

export const swaggerSpec = swaggerJsdoc(options);
