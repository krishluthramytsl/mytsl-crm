# BD CRM — Developer Setup Guide
> For a fresh Windows PC with nothing installed. Follow every step in order.

---

## TOOLS REQUIRED

| Tool | Version | Used for | Why |
|------|---------|----------|-----|
| **Node.js** | 22 LTS | Running JS/TS everywhere | Runtime for Next.js + Express |
| **pnpm** | 11+ | Package manager | Faster than npm, handles monorepo workspaces |
| **Git** | Latest | Version control | Clone repo, branch per feature |
| **PostgreSQL** | 16 | Main database | Stores all leads, users, deals, activities |
| **Memurai** | Latest | Redis (Windows) | Job queues, rate limiting, session cache |
| **VS Code** | Latest | Code editor | Recommended IDE |

---

## TOOL SETUP INSTRUCTIONS

### 1. Node.js
**Download**: nodejs.org → LTS version (22.x)
**Install**: Run `.msi` installer, keep all defaults
**Verify**:
```powershell
node --version   # should show v22.x.x
```

---

### 2. pnpm
**Install** (after Node.js):
```powershell
npm install -g pnpm
```
**Verify**:
```powershell
pnpm --version   # should show 11.x.x
```

---

### 3. Git
**Download**: git-scm.com → Download for Windows
**Install**: Keep all defaults. Select "Use Git from Git Bash and also from Windows Command Prompt"
**Configure**:
```powershell
git config --global user.name "Your Name"
git config --global user.email "you@email.com"
```
**Verify**:
```powershell
git --version
```

---

### 4. PostgreSQL 16
**Download**: postgresql.org/download/windows → Click "Download the installer" (EDB)
**Install**:
- Keep all defaults
- Set a password you'll remember (e.g. `MyPass123!`)
- Port: `5432` (default, don't change)
- Stack Builder at end: click Skip/Cancel

**Verify** (check it's running):
```powershell
netstat -an | findstr 5432
# Should show: TCP  0.0.0.0:5432  LISTENING
```

---

### 5. Memurai (Redis for Windows)
**Download**: memurai.com → Download Developer Edition (LTS)
**Install**: Run `.msi` installer, keep all defaults
**Verify** (check it's running):
```powershell
netstat -an | findstr 6379
# Should show: TCP  127.0.0.1:6379  LISTENING
```
> Memurai runs automatically as a Windows service — no need to start it manually.

---

### 6. VS Code (recommended)
**Download**: code.visualstudio.com
**Recommended extensions**:
- Prisma (database schema syntax)
- ESLint
- Tailwind CSS IntelliSense
- Thunder Client (API testing, alternative to Postman)

---

## PROJECT SETUP (after all tools installed)

### Step 1 — Clone the repo
```powershell
git clone <repo-url>
cd bd-crm
```

### Step 2 — Create environment files

**`apps/api/.env`** — create this file:
```env
DATABASE_URL=postgresql://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/bdcrm
JWT_SECRET=any-random-string-minimum-32-characters-long
JWT_REFRESH_SECRET=another-random-string-minimum-32-characters
REDIS_URL=redis://localhost:6379
PORT=4000
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000

# Phase 2 — optional (features won't work without these)
GEMINI_API_KEY=your-gemini-api-key        # AI enrichment, get free at aistudio.google.com
GOOGLE_PLACES_API_KEY=your-places-api-key # Google Maps scraper, get from console.cloud.google.com
```

**`apps/web/.env.local`** — create this file:
```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXTAUTH_SECRET=any-random-string-minimum-32-characters-long
NEXTAUTH_URL=http://localhost:3000
```

**`packages/database/.env`** — create this file:
```env
DATABASE_URL=postgresql://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/bdcrm
```
> Replace `YOUR_POSTGRES_PASSWORD` with what you set during PostgreSQL install.
> If your password contains `@`, encode it as `%40` in the URL.

### Step 3 — Install dependencies
```powershell
pnpm install
```
If prompted about build scripts:
```powershell
pnpm approve-builds
# Press 'a' to select all, then 'y' to approve
```

### Step 4 — Setup database
```powershell
# Generate Prisma client
pnpm --filter @bd-crm/database db:generate

# Run migrations (creates all tables)
pnpm --filter @bd-crm/database db:migrate
# Type "init" when asked for migration name

# Seed demo data
pnpm --filter @bd-crm/database db:seed
```

### Step 5 — Start the project
Open **two PowerShell windows**:

**Window 1 — API:**
```powershell
pnpm --filter @bd-crm/api dev
```

**Window 2 — Frontend:**
```powershell
pnpm --filter @bd-crm/web dev
```

Or start both at once:
```powershell
pnpm dev
```

### Step 6 — Verify everything works
| URL | Expected |
|-----|----------|
| `http://localhost:4000/health` | `{"status":"ok"}` |
| `http://localhost:4000/api-docs` | Swagger UI with all endpoints |
| `http://localhost:3000` | Redirects to login page |

**Login with demo credentials:**
```
Admin:   admin@demo.bdcrm.com  /  Admin123!
Manager: manager@demo.bdcrm.com / Manager123!
Rep:     rep@demo.bdcrm.com    /  Rep123!
```

---

## WHERE EACH TOOL IS USED & WHY

### Node.js
- **Used in**: `apps/api` (Express server) + `apps/web` (Next.js)
- **Why**: JavaScript runtime. Both the frontend and backend are TypeScript/JavaScript, so Node.js executes them.

### pnpm
- **Used in**: Root monorepo — manages all 7 workspace packages
- **Why**: Faster installs than npm, strict dependency isolation, built-in workspace support. `pnpm --filter @bd-crm/api dev` runs scripts in specific packages without `cd`.

### Git
- **Used in**: Version control for the whole project
- **Why**: One branch per feature, PRs for review, GitHub for CI/CD deployment.

### PostgreSQL
- **Used in**: `packages/database/prisma/schema.prisma` defines the schema. All data stored here.
- **Why**: Relational database. Leads, Users, Deals, Activities, Tasks all have relationships (a lead has many activities, belongs to a tenant, etc.). PostgreSQL handles this perfectly with foreign keys and indexes.
- **Tables**: tenants, users, leads, contacts, companies, deals, activities, tasks, email_templates, tags, lead_imports, refresh_tokens

### Memurai (Redis)
- **Used in**: `apps/api/src/lib/redis.ts` — imported by BullMQ workers and rate limiter
- **Why 1 — Job queues (BullMQ)**: CSV imports, task reminder emails, and future email sending all run as background jobs. Redis is the queue storage.
- **Why 2 — Rate limiting**: `express-rate-limit` uses Redis to track API request counts per IP across server restarts.
- **Why 3 — Caching (future)**: Dashboard stats and AI enrichment results will be cached here.

### Prisma ORM
- **Used in**: `packages/database/src/index.ts` — exports `prisma` client used by all API services
- **Why**: Type-safe database queries. Instead of writing raw SQL, you write TypeScript: `prisma.lead.findMany({ where: { tenantId } })`. Prisma generates the SQL, prevents SQL injection, and gives you full TypeScript types.

### Next.js 15
- **Used in**: `apps/web` — the entire frontend
- **Why**: React framework with App Router, server components, built-in API routes (used for NextAuth), and automatic code splitting. SEO-ready for the public-facing pages.

### Tailwind CSS v4
- **Used in**: `apps/web/src/app/globals.css` + all component files
- **Why**: Utility-first CSS. Write `className="text-sm font-bold text-primary"` instead of separate CSS files. Keeps styling close to components, no naming conflicts.

### shadcn/ui
- **Used in**: `apps/web/src/components/ui/` — Button, Input, Sheet, Table, Badge, etc.
- **Why**: Pre-built, accessible React components that use Tailwind. You own the code (not a dependency), so you can customize anything. Saves weeks of building form components, modals, dropdowns from scratch.

### NextAuth.js
- **Used in**: `apps/web/src/lib/auth.ts` + `apps/web/src/app/api/auth/[...nextauth]/route.ts`
- **Why**: Handles login sessions in the browser. Calls our Express API to validate credentials, stores the JWT access token in an encrypted session cookie, and protects routes via middleware.

### JWT (jsonwebtoken)
- **Used in**: `apps/api/src/modules/auth/auth.service.ts` + `apps/api/src/middleware/auth.ts`
- **Why**: Stateless authentication. After login, every API request includes a Bearer token. The server verifies the token signature without hitting the database. Contains: userId, tenantId, role.

### BullMQ
- **Used in**: `apps/api/src/workers/` — task reminders, CSV imports, email queue
- **Why**: Background job processing. CSV imports can have 10,000 rows — you can't do that in an HTTP request (times out). BullMQ puts it in a queue, a worker processes it in the background, and the UI polls for status.

### Zod
- **Used in**: Every controller file — `createLeadSchema.safeParse(req.body)`
- **Why**: Runtime validation. TypeScript types disappear at runtime, so incoming API data is untyped. Zod validates and parses it, returning clean typed objects or detailed error messages.

### React Query (@tanstack/react-query)
- **Used in**: `apps/web/src/hooks/` — useLeads, useDashboard, etc.
- **Why**: Smart data fetching. Handles loading states, error states, caching, background refetching, and automatic cache invalidation after mutations. Without it, you'd write this logic manually in every component.

### Turborepo
- **Used in**: Root `turbo.json` — orchestrates build/dev/lint across all packages
- **Why**: `pnpm dev` at root starts all apps. `turbo build` builds packages in the right order (shared → database → api/web). Caches build outputs so unchanged packages aren't rebuilt.

### Swagger (swagger-jsdoc + swagger-ui-express)
- **Used in**: `apps/api/src/lib/swagger.ts` + mounted at `/api-docs` in `index.ts`
- **Why**: Interactive API documentation. Every endpoint is documented with request/response schemas. New developers can explore and test the API from the browser without Postman.

### Recharts
- **Used in**: `apps/web/src/app/(dashboard)/dashboard/page.tsx`
- **Why**: Charts for the dashboard — leads over time (line chart), pipeline by stage (bar chart). Lightweight, composable, works well with React.

### next-themes
- **Used in**: `apps/web/src/providers.tsx` (ThemeProvider) + `apps/web/src/components/layout/Header.tsx` (toggle)
- **Why**: Handles light/dark/system theme switching with zero flicker. Persists preference in localStorage. Works with Tailwind's `darkMode: 'class'` strategy.

### @dnd-kit/core + @dnd-kit/sortable
- **Used in**: `apps/web/src/components/pipeline/` — KanbanBoard, KanbanColumn, DealCard
- **Why**: Accessible, performant drag-and-drop for the pipeline board. `@dnd-kit/core` provides the drag context and collision detection. `@dnd-kit/sortable` makes each deal card draggable between columns. Chosen over react-beautiful-dnd (unmaintained) and react-dnd (complex setup).

### Cheerio
- **Used in**: `apps/api/src/modules/scraper/website.scraper.ts`, `justdial.scraper.ts`, `indiamart.scraper.ts`
- **Why**: Fast HTML parser for scraping. Parses HTML like jQuery — `$('h2').text()`. Much lighter than Puppeteer for static pages that don't need JavaScript execution.

### Google Places API
- **Used in**: `apps/api/src/modules/scraper/googleMaps.scraper.ts`
- **Why**: Official Google API for searching businesses by keyword + city. Returns name, address, phone, website, rating. Free $200/month credit (~5,000 searches free). Replaced Puppeteer which was blocked by Google's bot detection.

### Gemini API (@google/generative-ai)
- **Used in**: `apps/api/src/modules/ai/enrichment.service.ts`
- **Why**: Free AI API for lead enrichment. Given a company name, Gemini extracts industry, size, revenue range, description, tech stack. Results cached in Redis for 7 days to save API calls. Free tier: 15 req/min, 1M tokens/day.

---

## WHAT HAS BEEN IMPLEMENTED

### Infrastructure
- [x] pnpm monorepo with Turborepo
- [x] `apps/api` — Express backend
- [x] `apps/web` — Next.js 15 frontend
- [x] `packages/database` — Prisma schema + client (shared)
- [x] `packages/shared` — TypeScript types, enums, constants
- [x] `packages/config` — Zod env validation
- [x] `packages/ui` — shared component library placeholder
- [x] Environment variable setup (`.env.example` for both apps)
- [x] `.npmrc` with Prisma hoisting config
- [x] `pnpm-workspace.yaml` with all packages declared
- [x] `turbo.json` with build/dev/lint/test pipelines

### Database
- [x] PostgreSQL connection via Prisma
- [x] Full schema designed and migrated
- [x] `Tenant` model — multi-tenant isolation
- [x] `User` model with roles (admin, manager, sales_rep)
- [x] `RefreshToken` model
- [x] `Lead` model with all fields + soft delete
- [x] `Contact` model
- [x] `Company` model with techStack field
- [x] `Deal` model with stage + probability
- [x] `Activity` model with all activity types
- [x] `Task` model with priority + reminders
- [x] `EmailTemplate` model
- [x] `Tag` model with usage count
- [x] `LeadImport` model with status tracking
- [x] `IcpConfig` model — tenant ideal customer profile config
- [x] `ScraperJob` model — tracks scraper job status + results
- [x] `LeadForm` model — lead capture form builder
- [x] All indexes defined (email, status, tenantId, createdAt, score)
- [x] Demo data seeded (3 users, 5 leads, deals, activities, tasks, tags)
- [x] Migration 1: `init` — all Phase 1 models
- [x] Migration 2: `phase2_lead_gen` — IcpConfig + ScraperJob
- [x] Migration 3: `phase2_forms_scraper` — LeadForm
- [x] `EmailLog` model — tracks every sent email + openedAt + clickedAt + trackingId
- [x] `Sequence` model — multi-step drip campaign definition (steps as JSON)
- [x] `SequenceEnrollment` model — per-lead enrollment state + currentStep + nextRunAt + status
- [x] Migration 4: `phase3_outreach` — **APPLIED** (May 18, 2026)

### Backend API (`apps/api`)
- [x] Express server with helmet, cors, cookie-parser
- [x] API versioning at `/api/v1/`
- [x] Global error handler
- [x] Health check endpoint at `/health`
- [x] Module-based architecture (`src/modules/[feature]/`)
- [x] JWT authentication middleware
- [x] Role-based authorization middleware (admin/manager/sales_rep)
- [x] Tenant scope middleware
- [x] Rate limiting (login: 5/15min, API: 100/min, import: 3/hr)
- [x] Redis connection
- [x] BullMQ queues (task-reminders, lead-imports, emails, sequence-processor)
- [x] Swagger docs at `/api-docs` with all endpoints documented

**Auth module** (`/api/v1/auth`):
- [x] `POST /login` — bcrypt verify, JWT sign, refresh token in httpOnly cookie
- [x] `POST /register` — creates Tenant + admin User atomically
- [x] `POST /users` — admin creates additional users
- [x] `POST /refresh` — refresh access token
- [x] `POST /logout` — invalidate refresh token
- [x] `GET /me` — get current user

**Leads module** (`/api/v1/leads`):
- [x] `GET /leads` — list with filters (status, source, tags, score, search, date, assigned)
- [x] `POST /leads` — create with validation
- [x] `GET /leads/stats` — totals by status, source, score range
- [x] `POST /leads/bulk` — bulk assign/status/tag/delete
- [x] `GET /leads/:id` — full profile (includes activities, tasks, deals, contacts)
- [x] `PUT /leads/:id` — update
- [x] `DELETE /leads/:id` — soft delete
- [x] `PUT /leads/:id/assign` — assign to user
- [x] `PUT /leads/:id/stage` — change status + log activity
- [x] Pagination (max 50 per page)
- [x] Tenant isolation on every query
- [x] Sales rep can only see assigned leads

**Activities module** (`/api/v1/activities`):
- [x] `POST /activities` — log email/call/note/meeting/stage_change
- [x] `GET /activities/recent` — recent across all leads
- [x] `GET /activities/lead/:leadId` — paginated by lead
- [x] `DELETE /activities/:id`

**Tasks module** (`/api/v1/tasks`):
- [x] `GET /tasks` — with filter (overdue/today/upcoming/completed/all)
- [x] `POST /tasks` — create + schedule BullMQ reminder (24h + 1h before due)
- [x] `PUT /tasks/:id` — update
- [x] `POST /tasks/:id/complete` — complete + log activity
- [x] Task reminder worker (BullMQ) — sends email via Nodemailer

**Deals module** (`/api/v1/deals`):
- [x] `GET /deals` — list with stage/leadId/assignedTo filters
- [x] `GET /deals/pipeline` — grouped by stage with total value
- [x] `POST /deals` — create
- [x] `GET /deals/:id`
- [x] `PUT /deals/:id` — update
- [x] `PUT /deals/:id/stage` — move stage
- [x] `DELETE /deals/:id`

**Tags module** (`/api/v1/tags`):
- [x] `GET /tags` — list sorted by usage count
- [x] `POST /tags` — create/upsert
- [x] `DELETE /tags/:name`

**Dashboard module** (`/api/v1/dashboard`):
- [x] `GET /dashboard` — total leads, pipeline value, tasks due today, leads this week, leads over 30 days, pipeline by stage, top sources, recent activities

**Email service**:
- [x] Nodemailer setup with SendGrid (falls back to JSON transport if no API key)
- [x] Task reminder email template (HTML)
- [x] Overdue digest email template (HTML)

**Import service** (backend only):
- [x] CSV/Excel parsing with PapaParse + xlsx
- [x] Field mapping
- [x] Duplicate detection (skip/overwrite/create)
- [x] BullMQ import worker
- [x] LeadImport status tracking (pending → processing → completed/failed)

### Frontend (`apps/web`)
- [x] Next.js 15 App Router setup
- [x] Tailwind CSS v4 with CSS variables for theming
- [x] shadcn/ui components: button, badge, input, card, avatar, tabs, dialog, sheet, dropdown-menu, form, label, select, textarea, table, sonner
- [x] Dark mode CSS variables defined
- [x] Inter + Geist fonts
- [x] React Query provider with 30s stale time
- [x] NextAuth SessionProvider
- [x] Axios instance with JWT auto-attach + 401 redirect
- [x] Route protection middleware (all dashboard routes: /dashboard, /leads, /pipeline, /tasks, /scraper, /forms, /outreach, /automation, /analytics, /settings)
- [x] `cn()` utility (clsx + tailwind-merge)
- [x] `formatCurrency()` utility
- [x] `formatDate()` utility
- [x] `formatRelativeTime()` utility
- [x] `useDebounce()` hook

**Auth pages**:
- [x] `/login` — email/password form, error state, link to register
- [x] `/register` — name/email/password/company form, calls register API

**Dashboard layout**:
- [x] Sidebar with navigation (Dashboard, Leads, Pipeline, Tasks, Outreach, Automation, Analytics, Settings)
- [x] Active route highlighting
- [x] Header with user avatar, name, sign out dropdown
- [x] All routes navigate without 404

**Dashboard page** (`/dashboard`):
- [x] 4 stat cards: Total Leads, Pipeline Value, Tasks Due Today, Added This Week
- [x] Line chart: leads over last 30 days (Recharts)
- [x] Bar chart: pipeline value by stage (Recharts)
- [x] Recent activity feed
- [x] Top lead sources with progress bars
- [x] All data from real API (5min auto-refresh)

**Leads pages**:
- [x] `/leads` — full table with 8 columns
- [x] Search bar with 300ms debounce
- [x] Status filter dropdown
- [x] Source filter dropdown
- [x] Clear filters button
- [x] Pagination (previous/next)
- [x] Row click → lead profile
- [x] Per-row dropdown: View profile / Edit / Delete
- [x] "Add Lead" button → Sheet slide-over
- [x] `LeadForm` — create/edit with all fields, sticky header/footer, scrollable body
- [x] `LeadScore` — color-coded badge (red/yellow/green)
- [x] `LeadStatusBadge` — colored status badges
- [x] `/leads/[id]` — lead profile page
- [x] Profile header: avatar initials, name, title, company, status badge, score
- [x] Contact info grid: email, phone, company, website, LinkedIn, location
- [x] Notes section
- [x] Source + added date + assigned user footer
- [x] Tabs: Activities · Tasks · Deals · Contacts
- [x] Edit button → Sheet slide-over

**Dashboard page** (`/dashboard`):
- [x] 4 stat cards: Total Leads, Pipeline Value, Tasks Due Today, Added This Week
- [x] Line chart: leads over last 30 days (Recharts)
- [x] Bar chart: pipeline value by stage (Recharts)
- [x] Recent activity feed with user avatar + lead name + relative time
- [x] Top lead sources with progress bars
- [x] All data from real API (5min auto-refresh)

**Dark mode**:
- [x] `next-themes` ThemeProvider wrapped around entire app
- [x] Light / Dark / System toggle button in header (Sun/Moon/Monitor icon)
- [x] Theme picker in user dropdown menu (3 buttons: Light / Dark / System)
- [x] Sidebar stays dark navy in both light and dark mode
- [x] Content area switches between light and dark correctly
- [x] Hydration-safe (mounted guard on theme icon)

**Pipeline board** (`/pipeline`):
- [x] 5 Kanban columns: Discovery · Proposal · Negotiation · Closed Won · Closed Lost
- [x] Drag-and-drop deal cards between columns (`@dnd-kit`)
- [x] Optimistic UI — card moves instantly, API persists in background
- [x] Column header: stage name, deal count, total value
- [x] Deal card: lead avatar, name, company, deal title, value, probability bar, drag handle
- [x] Delete deal via card dropdown menu
- [x] "Add Deal" dialog: lead selector, title, value, probability, stage picker
- [x] Pipeline summary in page header: total deals · pipeline value · won value
- [x] `useDeals.ts` hooks: usePipeline, useCreateDeal, useMoveDealStage, useDeleteDeal

**CSV Import** (`/leads/import`):
- [x] Drag-and-drop file upload zone (CSV / Excel / XLS)
- [x] Auto-detect field mappings from column headers
- [x] Per-column mapping Select dropdowns (skip or map to lead field)
- [x] Duplicate action picker: skip / overwrite / create anyway
- [x] Live progress polling during BullMQ processing (2s interval)
- [x] Results screen: imported / skipped / errors with color-coded counts
- [x] Import history list on upload screen
- [x] Import button added to Leads page header
- [x] API: upload, preview, confirm, status, history — all wired

**Tasks page** (`/tasks`):
- [x] Filter tabs: All · Today · Overdue · Upcoming · Completed
- [x] Task rows: complete toggle (circle → checkmark), title (strikethrough when done), lead name link, smart due date label (red = overdue, orange = today, yellow = tomorrow), assigned user, priority badge (color-coded)
- [x] Empty state per filter with contextual message
- [x] "Add Task" dialog: lead selector, title, description, due date, priority
- [x] Pagination for >25 tasks

**Lead profile tasks tab** (updated):
- [x] "Add task" button pre-fills leadId — no need to select lead again
- [x] Complete toggle on each task row
- [x] Priority badge per task

**Dashboard**:
- [x] "Tasks Due Today" stat card links to `/tasks`

**Settings page** (`/settings`) — 6 tabs:
- [x] **Profile tab** — edit display name, email (read-only), role badge
- [x] **Security tab** — change password with current/new/confirm validation
- [x] **Team tab** — list all users with avatar, name, email, role badge; invite dialog (name/email/temp password/role); admin can change role via inline dropdown; admin can deactivate/reactivate users
- [x] **Workspace tab** — edit company/tenant name, view plan badge + created date (admin only)
- [x] **ICP Config tab** — tag-style inputs for industries, company sizes, locations, tech keywords; "Rescore all leads" button triggers background job (admin only)
- [x] **Integrations tab** — Slack webhook info, outbound webhook URL + secret + event checkbox grid (10 events, HMAC-SHA256 signed) (admin only)
- [x] Non-admin users see Profile + Security + Team tabs only

**Auth API** (new settings endpoints):
- [x] `PUT /auth/profile` — update own name
- [x] `PUT /auth/password` — change own password (bcrypt verify current)
- [x] `GET /auth/users` — list team members (admin/manager)
- [x] `PUT /auth/users/:id/role` — change user role (admin only)
- [x] `PUT /auth/users/:id/active` — activate/deactivate user (admin only)
- [x] `GET /auth/tenant` — get tenant info
- [x] `PUT /auth/tenant` — update tenant name (admin only)

**Outreach page** (`/outreach`) — 5 tabs:
- [x] **Templates** — grid of template cards, create/edit dialog with name/subject/body/tags, variable insertion buttons ({{firstName}} etc.), preview toggle, copy button
- [x] **Sequences** — multi-step drip builder, email + wait steps, reorder/remove, enroll dialog (shows current enrollments with status, add new leads), pause/resume sequence
- [x] **AI Writer** — lead selector + tone (formal/casual/direct) + goal (demo/call/reply/quote) → Gemini generates subject+body → copy or save as template; shows best send time hint if ≥3 data points
- [x] **Bulk Send** — checkbox picker for leads with emails, template selector (auto-fills subject/body), send queue → result shows queued/skipped/remaining; stats row (sent/opened/clicked/today); best send time banner
- [x] **History** — paginated log of all sent emails with status badge (queued/sent/failed) + opened/clicked indicators

**Phase 3 API** (new):
- [x] `GET/POST/PUT/:id/DELETE/:id /api/v1/templates` — email template CRUD
- [x] `POST /api/v1/ai/write-email` — Gemini cold email writer (tone + goal)
- [x] `POST /api/v1/ai/translate` — Gemini multilingual translation
- [x] `POST /api/v1/email/send-bulk` — bulk send via BullMQ (100/day limit, personalisation variables)
- [x] `GET /api/v1/email/history` — paginated send history
- [x] `GET /api/v1/email/stats` — open/click/send counts
- [x] `GET /api/v1/email/best-time?leadId=` — smart follow-up timing analysis
- [x] `GET /track/open/:trackingId` — 1x1 pixel open tracker (no auth)
- [x] `GET /track/click/:trackingId?url=...` — click redirect + track (no auth)
- [x] `GET/POST/PUT/:id/DELETE/:id /api/v1/sequences` — sequence CRUD
- [x] `POST /api/v1/sequences/:id/enroll` — enroll leads into sequence
- [x] `GET /api/v1/sequences/:id/enrollments` — view enrolled leads + status
- [x] `POST /api/v1/sequences/:id/unenroll/:leadId` — stop a lead's enrollment
- [x] `GET/PUT /api/v1/webhooks/config` — outbound webhook config

**Phase 4 API (automation)**:
- [x] Auto Stage Mover — 2+ opens → Discovery→Proposal; click → Proposal→Negotiation (fires from tracking routes)
- [x] Slack notifications — hot lead alert, deal stage change, deal won (via `SLACK_WEBHOOK_URL` env)
- [x] Outbound webhooks — 10 events, HMAC-SHA256 signed payloads
- [x] `GET/POST/PUT/:id/DELETE/:id /api/v1/workflows` — workflow CRUD
- [x] `POST /api/v1/workflows/:id/test` — manual test run
- [x] `GET /api/v1/workflows/:id/executions` — execution history + logs

**Phase 5 API (analytics)**:
- [x] `GET /api/v1/analytics/conversion-funnel` — lead status funnel with conversion rates
- [x] `GET /api/v1/analytics/source-performance` — per-source win rate + revenue
- [x] `GET /api/v1/analytics/team-performance` — per-user leaderboard stats
- [x] `GET /api/v1/analytics/activity-breakdown` — by type + daily over 30 days
- [x] `GET /api/v1/analytics/revenue-by-month` — 6-month revenue history
- [x] `GET /api/v1/analytics/revenue-forecast` — Gemini AI forecast (low/likely/high)

**Phase 4/5/6 AI API** (extended):
- [x] `POST /api/v1/ai/sdr/run` — AI SDR Agent: finds uncontacted leads, writes Gemini emails, queues sends, marks contacted
- [x] `POST /api/v1/ai/query` — Cmd+K natural language CRM query (leads/deals/tasks/dashboard)
- [x] `GET /api/v1/ai/coach/:userId` — Sales Coach AI: weekly rep performance analysis
- [x] `POST /api/v1/ai/deals/:id/analyze` — Win/Loss AI Analysis: 3 reasons + recommendation
- [x] `POST /api/v1/ai/leads/:id/proposal` — AI Proposal Generator: branded HTML proposal
- [x] `POST /api/v1/widget/:tenantId/chat` — AI Website Chatbot: qualifies visitors, creates leads
- [x] `GET /api/v1/admin/stats` — Admin Panel: system-wide stats (admin only)
- [x] `POST /api/v1/webhooks/test` — Zapier/Make test webhook

**Background workers** (all started automatically by `apps/api/src/index.ts`):
- [x] `taskReminder.worker` — 24h + 1h reminders before task due date
- [x] `import.worker` — CSV/Excel background processing
- [x] `email.worker` — 10 concurrent, SendGrid + tracking injection
- [x] `sequence.worker` — repeatable every 30min, advances sequence enrollments
- [x] `sdr.worker` — AI SDR Agent, BullMQ cron daily at 9am

**✅ Migration applied** — `20260518131107_phase3_outreach`
Tables added: `email_logs`, `sequences`, `sequence_enrollments`, `workflows`, `workflow_executions`

**Packages installed (Phase 3/4/5)**:
- `@xyflow/react` v12 — React Flow for Workflow Builder (web)
- `@anthropic-ai/sdk` — Claude API, ready for AI SDR Agent (api)
- `xlsx` — client-side Excel export (web)

**New env vars needed** (optional):
```env
SENDGRID_API_KEY=your-key     # enables real email delivery (falls back to JSON log without it)
EMAIL_FROM=you@company.com    # sender address
API_URL=http://localhost:4000 # for open/click tracking pixel URLs
```

**Automation page** (`/automation`):
- [x] **AI SDR Agent panel** — "Run now" button, live log output, stats (emails sent/skipped), daily 9am auto-run
- [x] Workflow list — cards with name, node count, run count, active/draft badge, edit/activate/delete
- [x] React Flow canvas editor — left node palette (5 triggers + 6 actions), drag to canvas, connect with edges
- [x] Right config panel — per-node-type fields (email: template + subject; task: title/days/priority; stage: status picker; tag: name; wait: days; webhook: URL)
- [x] Top bar — workflow name input, save, test run, activate/deactivate, execution history dialog
- [x] Execution history — status badge (completed/failed/running), step-by-step log output

**Analytics page** (`/analytics`):
- [x] **Overview tab** — KPI cards (revenue, leads, win rate, deals won) + monthly revenue bar chart + Gemini AI forecast (low/likely/high)
- [x] **Funnel tab** — lead status horizontal bars (% of total) + stage-to-stage conversion rate badges (green/yellow/red)
- [x] **Sources tab** — pie chart (leads by source) + performance table (total leads, won leads, win rate %, revenue)
- [x] **Activity tab** — daily activity line chart (30 days) + bar chart by activity type
- [x] **Team tab** — leaderboard table (🥇🥈🥉) with per-rep stats + "Coach" button per rep → AI coaching report dialog

**Pipeline page** (`/pipeline`) — updates:
- [x] AI Analysis on closed deals — ⋮ menu → "AI Analysis" → Gemini explains why deal was won/lost (3 reasons + recommendation)

**Header** — global features:
- [x] Cmd+K / Ctrl+K — AI Assistant modal (natural language queries)
- [x] ? button — guided tour for every page
- [x] Welcome modal — shown once on first login

**New pages (Phase 6)**:
- [x] `/widget/[tenantId]` — AI Website Chatbot (public, embeddable via iframe, Gemini-powered)
- [x] `/admin` — Admin Super Panel (admin role only, system-wide stats + tenant table)

**Lead profile** — updates:
- [x] "Generate Proposal" button → AI generates branded HTML proposal → preview + print modal

**Export** (Feature 51):
- [x] Leads page — "Export" button → downloads leads as `.xlsx`
- [x] Pipeline page — "Export" button → downloads deals as `.xlsx`
- [x] `apps/web/src/lib/export.ts` — `exportLeads()`, `exportDeals()`, `exportEmailHistory()`

### React Query Hooks
- [x] `useLeads(filters)` — paginated leads list
- [x] `useLead(id)` — single lead with details
- [x] `useCreateLead()` — create + invalidate cache
- [x] `useUpdateLead(id)` — update + invalidate cache
- [x] `useDeleteLead()` — delete + invalidate cache
- [x] `useLeadStats()` — lead statistics
- [x] `useDashboard()` — dashboard metrics (5min refetch)
- [x] `useDeals(filters)` — deals list
- [x] `usePipeline()` — all deals for kanban
- [x] `useCreateDeal()` — create + invalidate cache
- [x] `useMoveDealStage()` — move stage + invalidate cache
- [x] `useDeleteDeal()` — delete + invalidate cache
- [x] `useUploadFile()` — multipart upload
- [x] `useGetPreview()` — get headers + suggested mappings
- [x] `useConfirmImport()` — confirm mappings + start job
- [x] `useImportStatus()` — poll with auto-refetch while processing
- [x] `useImportHistory()` — list past imports
- [x] `useTasks(filters)` — paginated task list (filter: all/today/overdue/upcoming/completed)
- [x] `useCreateTask()` — create + invalidate tasks + leads cache
- [x] `useCompleteTask()` — complete + invalidate tasks + leads cache
- [x] `useProfile()` — get own user profile
- [x] `useUpdateProfile()` — update name
- [x] `useChangePassword()` — change password
- [x] `useTeamMembers()` — list all tenant users
- [x] `useInviteUser()` — create new team member
- [x] `useUpdateUserRole()` — change user role
- [x] `useToggleUserActive()` — activate/deactivate user
- [x] `useTenant()` — get tenant info
- [x] `useUpdateTenant()` — update tenant name
- [x] `useIcpConfig()` — get ICP config
- [x] `useUpdateIcpConfig()` — update ICP config
- [x] `useRescoreLeads()` — trigger background rescore
- [x] `useWebhookConfig()` — get webhook config
- [x] `useUpdateWebhookConfig()` — save webhook URL + events
- [x] `useTemplates()` — list email templates
- [x] `useCreateTemplate()` — create template
- [x] `useUpdateTemplate()` — update template
- [x] `useDeleteTemplate()` — delete template
- [x] `useWriteEmail()` — AI cold email generation
- [x] `useSendBulk()` — bulk send to selected leads
- [x] `useEmailStats()` — sent/opened/clicked counts
- [x] `useEmailHistory(page)` — paginated send history
- [x] `useBestSendTime(leadId?)` — smart send time suggestion
- [x] `useSequences()` — list sequences
- [x] `useCreateSequence()` — create drip sequence
- [x] `useUpdateSequence()` — update sequence
- [x] `useDeleteSequence()` — delete sequence
- [x] `useEnrollLeads()` — enroll leads into sequence
- [x] `useSequenceEnrollments(sequenceId)` — view enrollment status
- [x] `useUnenrollLead()` — stop a lead's enrollment

---

## PHASE 2 — LEAD GENERATION (implemented)

### Backend — Scraper module (`/api/v1/scraper`)
- [x] `POST /scraper/maps` — Google Maps scraper via Places API, runs as BullMQ job
- [x] `POST /scraper/justdial` — Justdial directory scraper, BullMQ job
- [x] `POST /scraper/indiamart` — IndiaMart B2B scraper, BullMQ job
- [x] `POST /scraper/website` — Extract emails + phones from any URL (cheerio)
- [x] `POST /scraper/tech-stack` — Detect technologies from website (20+ patterns)
- [x] `POST /scraper/find-email` — Find + SMTP-verify email from name + domain
- [x] `GET /scraper/jobs/:id` — Poll scraper job status
- [x] `GET /scraper/jobs` — Job history list

### Backend — AI module (`/api/v1/ai`)
- [x] `POST /ai/leads/:id/enrich` — Gemini AI enriches company info, Redis 7d cache
- [x] `POST /ai/leads/enrich/batch` — Batch enrich up to 50 leads
- [x] `POST /ai/leads/check-duplicate` — Levenshtein fuzzy + exact email/phone match
- [x] `GET /ai/icp` — Get tenant ICP config
- [x] `PUT /ai/icp` — Update ICP config (industries, locations, company sizes)
- [x] `POST /ai/icp/rescore` — Rescore all leads against ICP in background

### Backend — Forms module (`/api/v1/forms`)
- [x] `GET /forms` — List all lead capture forms
- [x] `POST /forms` — Create form with custom fields
- [x] `GET /forms/:id` — Get form
- [x] `PUT /forms/:id` — Update form
- [x] `DELETE /forms/:id` — Delete form
- [x] `POST /forms/:id/submit` — Public endpoint: submit form → create lead

### Backend — Services
- [x] `deduplication.service.ts` — exact + fuzzy duplicate check
- [x] `icp.service.ts` — ICP config + lead scoring
- [x] `techStack.service.ts` — website tech detection
- [x] `emailFinder.service.ts` — DNS MX + SMTP verification
- [x] `enrichment.service.ts` — Gemini AI company enrichment + Redis caching
- [x] `googleMaps.scraper.ts` — Google Places API integration
- [x] `justdial.scraper.ts` — Justdial cheerio scraper
- [x] `indiamart.scraper.ts` — IndiaMart cheerio scraper
- [x] `website.scraper.ts` — contact extractor (emails + phones)

### Frontend — Phase 2 pages
- [x] `/scraper` — Lead Gen page with 5 tabs: Google Maps · Justdial · IndiaMart · Website · Email Finder
- [x] Live job status polling on all scraper tabs
- [x] `/forms` — Form builder: create/edit/delete/embed forms
- [x] Form builder dialog: add fields, configure type/label/placeholder/required
- [x] Each field maps to a CRM lead field
- [x] Embed code dialog with `<script>` tag to copy
- [x] `/f/[formId]` — Public form page (no auth required), submits to API
- [x] Lead Gen + Forms added to sidebar navigation

---

## PROJECT STRUCTURE

```
bd-crm/
├── apps/
│   ├── api/                    ← Express backend (port 4000)
│   │   ├── src/
│   │   │   ├── modules/        ← Feature modules (auth, leads, deals, etc.)
│   │   │   ├── middleware/     ← auth.ts, rateLimiter.ts, validate.ts
│   │   │   ├── workers/        ← BullMQ background workers
│   │   │   ├── lib/            ← logger.ts, redis.ts, swagger.ts
│   │   │   └── index.ts        ← Server entry point
│   │   └── .env                ← API environment variables
│   └── web/                    ← Next.js frontend (port 3000)
│       ├── src/
│       │   ├── app/            ← Next.js App Router pages
│       │   ├── components/     ← React components by feature
│       │   ├── hooks/          ← React Query hooks
│       │   ├── lib/            ← api.ts, auth.ts, utils.ts
│       │   └── types/          ← TypeScript type declarations
│       └── .env.local          ← Frontend environment variables
├── packages/
│   ├── database/               ← Prisma schema + client
│   │   ├── prisma/
│   │   │   ├── schema.prisma   ← Database schema (single source of truth)
│   │   │   └── seed.ts         ← Demo data seeder
│   │   └── src/index.ts        ← Exports prisma client + all Prisma types
│   ├── shared/                 ← TypeScript types shared between api + web
│   │   └── src/
│   │       ├── types.ts        ← Interfaces (Lead, User, Deal, etc.)
│   │       ├── enums.ts        ← Enums (LeadStatus, LeadSource, etc.)
│   │       └── constants.ts    ← PAGINATION, RATE_LIMITS, FEATURE_FLAGS
│   ├── config/                 ← Zod env validation schemas
│   └── ui/                     ← Shared React components (grows over time)
├── TASKS.md                    ← AI agent task list (62 features)
├── SETUP.md                    ← This file
├── turbo.json                  ← Turborepo pipeline config
├── pnpm-workspace.yaml         ← Workspace package declarations
└── .npmrc                      ← pnpm config (Prisma hoisting)
```

---

## USEFUL COMMANDS

```powershell
# Start everything
pnpm dev

# Start individual apps
pnpm --filter @bd-crm/api dev
pnpm --filter @bd-crm/web dev

# Database
pnpm --filter @bd-crm/database db:migrate    # run new migrations
pnpm --filter @bd-crm/database db:generate   # regenerate Prisma client
pnpm --filter @bd-crm/database db:seed       # seed demo data
pnpm --filter @bd-crm/database db:studio     # open Prisma Studio (GUI)

# Install new package to specific app
pnpm --filter @bd-crm/api add <package>
pnpm --filter @bd-crm/web add <package>

# Type check
pnpm typecheck

# Approve new build scripts
pnpm approve-builds
```

---

## IMPORTANT NOTES

1. **Password with special chars**: If your PostgreSQL password contains `@`, `#`, `%` etc., encode them in the DATABASE_URL: `@` → `%40`
2. **Two terminals needed**: API (port 4000) and Web (port 3000) must both be running
3. **Prisma changes**: After editing `schema.prisma`, always run `db:migrate` then `db:generate`
4. **New packages**: After adding to `package.json`, run `pnpm install` from the root
5. **Feature flags**: Check `packages/shared/src/constants.ts` — some features are toggled off by default
6. **Multi-tenancy**: Every DB query must include `tenantId`. Never skip this.
7. **API versioning**: All routes are at `/api/v1/` — never add routes without the version prefix

---

## EPC TOOL INTEGRATION (added May 25, 2026)
> Original tool location: `E:\EPC-Tool`
> Status: Phase 1 (staff) ✅ DONE · Phase 2 (client sharing) 🔄 PENDING

### What was integrated
EPC Vault — UK energy performance certificate lookup — merged natively into BD CRM. Staff access it via the sidebar. Clients will get shareable public links (Phase 2).

### EPC pages
| Route | Description |
|-------|-------------|
| `/epc` | Search by postcode, save results, manual entry, stats cards |
| `/epc/records` | Table of all saved records — searchable, filterable, deleteable |
| `/epc/share/[token]` | **Phase 2** — Public client-facing page (not yet built) |

### EPC API routes (`/api/v1/epc/*`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/epc/search` | Search by postcode (mock or real API) |
| GET | `/epc/stats` | Counts: total, valid, expired, expiringSoon, manual |
| GET | `/epc/records` | List with search, status, renewalStatus, page filters |
| POST | `/epc/records` | Save a record from search result |
| POST | `/epc/records/manual` | Add manual EPC entry |
| GET | `/epc/records/:id` | Get single record |
| PATCH | `/epc/records/:id` | Update record |
| DELETE | `/epc/records/:id` | Delete record |

### EPC env vars (all optional — defaults to mock mode)
Add to `apps/api/.env`:
```env
USE_MOCK_EPC_PROVIDER=false                    # set false to use real API (default: true = mock)
EPC_API_BASE_URL=https://epc.opendatacommunities.org/api/v1/domestic/search
EPC_API_KEY=your-key                           # if API-key auth
EPC_API_USERNAME=your-username                 # or Basic auth
EPC_API_PASSWORD=your-password
```

**Mock mode**: Works with no keys. Test postcode: `HA1 1AA` (returns 5 realistic records).

### EPC file locations
```
apps/api/src/modules/epc/
  lib/
    epc-types.ts          ← all types, EPC_RATINGS, RenewalStatus
    epc-utils.ts          ← date helpers, getEpcStatus, isRenewalStatus
    epc-mapper.ts         ← raw API → Prisma mapper, normalizePostcode
    epc-provider.ts       ← MockEpcProvider, OpenDataEpcProvider, createEpcProvider()
    epc-validation.ts     ← Zod schemas: search, manual, certificate
  epc.service.ts          ← all business logic (search, save, list, etc.)
  epc.routes.ts           ← Express routes

apps/web/src/
  app/(dashboard)/epc/
    page.tsx              ← /epc search dashboard
    records/page.tsx      ← /epc/records saved records list
  hooks/useEpc.ts         ← 7 React Query hooks

packages/database/prisma/
  schema.prisma           ← EpcRecord + EpcSearchLog models
  migrations/20260525201108_feat_epc_records/migration.sql
```

### React Query hooks (useEpc.ts)
- `useEpcStats()` — total/valid/expired/expiringSoon/manual counts
- `useEpcRecords(params)` — paginated list with filters
- `useEpcRecord(id)` — single record
- `useSearchEpc()` — mutation: POST /epc/search
- `useSaveEpcRecord()` — mutation: POST /epc/records
- `useCreateManualEpc()` — mutation: POST /epc/records/manual
- `useDeleteEpcRecord()` — mutation: DELETE /epc/records/:id
