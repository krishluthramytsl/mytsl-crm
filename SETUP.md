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
- [x] BullMQ queues (task-reminders, lead-imports, emails)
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
- [x] Route protection middleware (all /dashboard/* routes)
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

**Placeholder pages** (shell only):
- [x] `/tasks` — Coming soon placeholder
- [x] `/outreach` — Coming soon placeholder
- [x] `/automation` — Coming soon placeholder
- [x] `/analytics` — Coming soon placeholder
- [x] `/settings` — Coming soon placeholder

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
- [x] `useDeals(filters)` — deals list with filters
- [x] `usePipeline()` — all deals for Kanban board
- [x] `useCreateDeal()` — create + invalidate
- [x] `useMoveDealStage()` — stage move + optimistic update
- [x] `useDeleteDeal()` — delete + invalidate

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
