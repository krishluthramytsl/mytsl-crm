# BD CRM — AI Agent Task List
> 62 features · 6 phases · Next.js 15 + Node.js + PostgreSQL
> Use this file as your single source of truth. Update status as you complete each task.

---

## CURRENT PROJECT STATE (as of June 16, 2026 — END OF DAY)

### ✅ PHASE 1 — COMPLETE (11/11)
### ✅ PHASE 2 — COMPLETE (10/10)
### 🔄 PHASE 3 — 11/12 DONE (28 ✅ 29 ✅ 30 ✅ built June 8 — blocked: 27/31 need SendGrid inbound/Google OAuth)
### 🔄 PHASE 4 — 6/8 DONE (34 ✅ 35 ✅ 38 ✅ 39 ✅ 40 ✅ 41 ✅ — 36/37 blocked on Gmail/Calendar OAuth)
### ✅ PHASE 5 — COMPLETE (10/10)
### ✅ PHASE 6 — COMPLETE (10/10) — 52 ✅ 53 ✅ 54 ✅ 55 ✅ 56 ✅ 57 ✅ 58 ✅ 59 ✅
### ✅ EPC TOOL — PHASE 1 COMPLETE (staff sidebar integration)
### ✅ EPC TOOL — PHASE 1B COMPLETE (3-step search workflow + user access system)
### ✅ INNER SCREENS — ALL MODULE DETAIL PAGES BUILT (June 2, 2026)

---

### CHANGES MADE June 10–16, 2026
- Password visibility toggle on login/register pages
- Cross-module data linking + schema drift fixes + login fixes
- Team module (`/team`): RBAC guard (admin/manager only), workload stats, per-member monthly goal editor, delete member, last-seen time per member
- Tenant brand primary color applied as live CSS variable across app
- Stage-colored deal cards on Kanban board + better AI error messages
- Currency selector in Create Deal dialog (was hardcoded USD, now defaults INR)
- Bulk actions on leads table (select all, bulk delete/tag) + pipeline list view improvements
- WhatsApp & AI call buttons on lead detail page
- Inline tag editor on lead detail + tag filter on leads list
- Lead assignment from detail page (admin/manager only)
- All currency displays unified to INR (₹) via `formatCurrency` with `en-IN` locale
- Clickable status badge on lead detail for quick status changes
- **BUG OPEN**: Invite team member fails with "Failed to invite user" — under investigation

---

### ✅ MIGRATION STATUS — UP TO DATE
Migration `20260518131107_phase3_outreach` applied on May 18, 2026.
Tables created: `email_logs`, `sequences`, `sequence_enrollments`, `workflows`, `workflow_executions`

Migration `20260525201108_feat_epc_records` applied on May 25, 2026.
Tables created: `epc_records`, `epc_search_logs`

`EpcAccessGrant` model added to schema + applied via `prisma db push --skip-generate` (May 26, 2026).
Table created: `epc_access_grants` (userId + scope unique pair, per-tenant, cascading deletes)

**Env vars for Phase 3/4** (all optional — features degrade gracefully without them):
```env
SENDGRID_API_KEY=...     # real email delivery (falls back to JSON log)
EMAIL_FROM=...           # sender address
SLACK_WEBHOOK_URL=...    # Slack alerts for deal won / hot lead
API_URL=http://localhost:4000  # for open/click tracking pixel URLs
```

---

### WHAT IS BUILT & WORKING

**Infrastructure**
- Monorepo: pnpm + Turborepo — `apps/api`, `apps/web`, `packages/shared`, `packages/database`
- Express API on port 4000, Next.js 15 frontend on port 3000
- PostgreSQL + Prisma ORM, Redis (Memurai), BullMQ workers
- Swagger docs at `http://localhost:4000/api-docs`
- Full dark mode (light/dark/system), Tailwind v4 + shadcn/ui

**Backend API modules** (`/api/v1/`)
- `auth` — login, register, refresh, logout, me, profile, password, users CRUD, tenant
- `leads` — full CRUD + bulk ops + stats + filters + pagination
- `activities` — create, list by lead, recent, delete
- `tasks` — list (filter: all/today/overdue/upcoming/completed), create, update, complete
- `deals` — CRUD + stage move + pipeline (auto Slack notify on stage change)
- `tags` — list, create, delete
- `dashboard` — metrics (stats, charts, activity feed)
- `import` — CSV/Excel upload, field mapping, BullMQ job, status poll, history
- `scraper` — Google Maps, Justdial, IndiaMart, website contacts, email finder, tech stack
- `ai` — enrich, batch enrich, ICP config, rescore, duplicate check, write-email, translate
- `forms` — lead capture form builder + public submit endpoint
- `templates` — email template CRUD
- `email` — bulk send, history, stats, best-send-time analysis
- `sequences` — drip sequence CRUD + enroll/unenroll
- `webhooks` — outbound webhook config (10 events, HMAC-SHA256 signed)
- `analytics` — conversion funnel, source performance, team performance, activity breakdown, revenue by month, AI revenue forecast
- `workflows` — visual workflow CRUD + test run + execution history
- `ai` (extended) — /query (Cmd+K), /coach/:userId, /deals/:id/analyze, /sdr/run, /write-email, /translate
- `track` — open pixel + click redirect (no auth, called from email clients)
- `voice` — Vapi.ai outbound AI calls, call list/detail, webhook for call events + auto transcript summarization (Features 28/29)
- `whatsapp` — Twilio WhatsApp send + inbound webhook → Activity timeline (Feature 30)

**Background workers**
- `taskReminder.worker` — BullMQ, sends 24h + 1h email reminders before task due date
- `import.worker` — processes CSV/Excel imports in background
- `email.worker` — 10 concurrent, SendGrid delivery + tracking injection
- `sequence.worker` — repeatable job every 30min, advances sequence enrollments

**Automation (runs automatically)**
- Auto Stage Mover — 2+ email opens → move Discovery deals to Proposal; click → Negotiation
- Slack notifications — fires on email opened (hot lead), deal stage changed, deal won

**Frontend pages**
| Route | Status | Description |
|-------|--------|-------------|
| `/dashboard` | ✅ Full | Stats cards, line + bar charts, activity feed, top sources |
| `/leads` | ✅ Full | Table, search, filters, pagination, create/edit, export |
| `/leads/[id]` | ✅ Full | Profile, activities/tasks/deals/contacts/quotes/signatures tabs, AI enrich + proposal |
| `/leads/import` | ✅ Full | 4-step CSV import wizard |
| `/companies` | ✅ Full | Company list with search, industry filter |
| `/companies/[id]` | ✅ Full | Company profile, tech stack, leads/deals/contacts tabs |
| `/contacts` | ✅ Full | Contact list, search, pagination |
| `/contacts/[id]` | ✅ Full | Contact profile, linked lead, activities, deals |
| `/pipeline` | ✅ Full | Kanban board, drag-and-drop, add deal, export |
| `/pipeline/[id]` | ✅ Full | Deal detail: stage mover, linked lead, metrics, notes |
| `/tasks` | ✅ Full | List + board view, filter tabs, complete toggle, priority badges, create/edit |
| `/tasks/[id]` | ✅ Full | Task detail: priority/due/status, linked lead card, complete + edit + delete |
| `/quotes` | ✅ Full | Stats cards, filter tabs, line-item editor, print/PDF, payment link |
| `/quotes/[id]` | ✅ Full | Quote detail: line items, totals, status actions, linked lead |
| `/signatures` | ✅ Full | Stats cards, filter tabs, request table, copy link |
| `/signatures/[id]` | ✅ Full | Signature request detail, status timeline, signer info |
| `/scraper` | ✅ Full | 5 scraper tabs + email finder |
| `/forms` | ✅ Full | Form builder, embed code, public `/f/[formId]` |
| `/forms/[id]` | ✅ Full | Form preview, field list, public URL, embed code |
| `/outreach` | ✅ Full | 5 tabs: Templates, Sequences, AI Writer, Bulk Send, History |
| `/outreach/templates/[id]` | ✅ Full | Template detail: subject/body/variables/tags, edit/copy/delete |
| `/outreach/sequences/[id]` | ✅ Full | Sequence detail: steps timeline, enrollment stats, enroll/unenroll |
| `/settings` | ✅ Full | 7 tabs: Profile, Security, Team, Workspace, ICP, Integrations, Billing, Custom Fields |
| `/automation` | ✅ Full | AI SDR Agent panel + Workflow list (links to canvas) |
| `/automation/[id]` | ✅ Full | Workflow canvas: node palette, React Flow editor, config panel, run history |
| `/analytics` | ✅ Full | 5 tabs: Overview, Funnel, Sources, Activity, Team (leaderboard + AI Coach) |
| `/admin` | ✅ Full | System-wide stats, tenant table, system health row |
| `/epc` | ✅ Full | 3-step workflow: postcode → address list → certificate detail + save |
| `/epc/records` | ✅ Full | Searchable/filterable table, status badges, delete, pagination |
| `/epc/records/[id]` | ✅ Full | EPC record detail: rating bars, certificate metadata, recommendations, notes |
| `/epc/users` | ✅ Full | Admin workspace: user list, grant access form, per-user scope editor |
| `/epc/tasks` | ✅ Full | EPC renewal tracker: filter chips, search, colour-coded expiry rows |

**React Query hooks**
- `useLeads`, `useLead`, `useCreateLead`, `useUpdateLead`, `useDeleteLead`, `useLeadStats`
- `useDashboard`
- `useDeals`, `useDeal`, `usePipeline`, `useCreateDeal`, `useUpdateDeal`, `useMoveDealStage`, `useDeleteDeal`
- `useTasks`, `useTask`, `useCreateTask`, `useUpdateTask`, `useCompleteTask`, `useDeleteTask`
- `useImport` (upload, preview, confirm, status, history)
- `useTemplates`, `useCreateTemplate`, `useUpdateTemplate`, `useDeleteTemplate`
- `useWriteEmail`, `useSendBulk`, `useEmailStats`, `useEmailHistory`, `useBestSendTime`
- `useSequences`, `useCreateSequence`, `useUpdateSequence`, `useDeleteSequence`, `useEnrollLeads`, `useSequenceEnrollments`, `useUnenrollLead`
- `useSettings` (profile, password, team, tenant, ICP, webhooks — 14 hooks total)
- `useAnalytics` — useConversionFunnel, useSourcePerformance, useTeamPerformance, useActivityBreakdown, useRevenueByMonth, useRevenueForecast
- `useWorkflows`, `useWorkflow`, `useCreateWorkflow`, `useUpdateWorkflow`, `useDeleteWorkflow`, `useTestWorkflow`, `useWorkflowExecutions`
- `useDebounce`
- `useEpc` — useEpcStats, useEpcRecords, useEpcRecord, useSearchEpc, useSaveEpcRecord, useCreateManualEpc, useUpdateEpcRecord, useDeleteEpcRecord, useEpcUsers, useCreateEpcUser, useUpdateEpcScopes, useUpdateEpcUserRole, useDeleteEpcUser

**Installed packages (beyond initial setup)**
- `@xyflow/react` v12 — React Flow for Workflow Builder canvas (web)
- `@anthropic-ai/sdk` — Claude API (api, installed and ready)
- `xlsx` — client-side Excel export (web)
- `driver.js` — product tour/onboarding system (web)

**Global UI features (header)**
- `AiAssistant` — Cmd+K / Ctrl+K modal, natural language queries (show hot leads, overdue tasks, pipeline value, etc.)
- `TourButton` — ? help button, page-specific tours for all 10 pages
- `WelcomeModal` — shown once on first login, offers guided tour

**DB schema models**
Tenant, User, RefreshToken, Lead, Contact, Company, Deal, Activity, Task, EmailTemplate, Tag, LeadImport, LeadForm, IcpConfig, ScraperJob, **EmailLog**, **Sequence**, **SequenceEnrollment**, **Workflow**, **WorkflowExecution**

---

### WHAT IS BLOCKED (needs external API keys)
| Feature | Blocked on |
|---------|-----------|
| Feature 27 — AI Reply Analyzer | SendGrid inbound email (parse webhook) |
| Feature 31 — Meeting Scheduler | Google Calendar OAuth app |
| Feature 36 — Gmail/Outlook Sync | Gmail API OAuth |
| Feature 37 — Google Calendar Sync | Google Calendar OAuth |

---

### Demo credentials
```
Admin:   admin@demo.bdcrm.com / Admin123!
Manager: manager@demo.bdcrm.com / Manager123!
Rep:     rep@demo.bdcrm.com / Rep123!
```

---

## STATUS KEY
- `[ ]` TODO
- `[~]` IN PROGRESS
- `[x]` DONE
- `[s]` SCAFFOLDED (files exist, logic incomplete)

---

## PHASE 1 — FOUNDATION
> Weeks 1–3 · ~48 Claude sessions · Must build first

### Feature 01 — Project Setup & Monorepo
**Status**: `[x]` DONE
- Monorepo with pnpm + Turborepo
- `apps/api` + `apps/web` + `packages/database` + `packages/shared` + `packages/config` + `packages/ui`
- Both apps start with `pnpm dev`
- shadcn/ui installed and configured

---

### Feature 02 — Database Schema Design
**Status**: `[x]` DONE
- Schema in `packages/database/prisma/schema.prisma`
- Migration run: `20260514153114_init`
- Demo data seeded

---

### Feature 03 — Auth System
**Status**: `[x]` DONE — Backend complete, UI complete
- API: login, register tenant, register user, refresh, logout, me
- Frontend: login page, register page, NextAuth wired up
- JWT stored in httpOnly cookie
- RBAC: admin / manager / sales_rep roles

---

### Feature 04 — Lead CRUD API
**Status**: `[x]` DONE
- Full REST API at `/api/v1/leads`
- Filters: status, source, tags, score range, search, date range
- Pagination, sorting, bulk operations
- Tenant isolation on every query

---

### Feature 05 — Lead List & Profile UI
**Status**: `[x]` DONE
- Lead table with columns: name, company, status badge, score, source, assigned to, created date
- Search with 300ms debounce, status filter, source filter, clear filters button
- Pagination (previous/next)
- Create lead via Sheet slide-over (`LeadForm.tsx`)
- Edit lead via dropdown menu → Sheet
- Soft delete via dropdown menu
- Lead profile page (`/leads/[id]`) with contact info, tabs: Activities · Tasks · Deals · Contacts
- `useLeads.ts` react-query hooks for all lead operations
- `LeadScore.tsx` — color-coded score badge (red/yellow/green)
- `LeadStatusBadge.tsx` — colored status badges
- `useDebounce.ts` hook

---

### Feature 06 — Kanban Pipeline Board
**Status**: `[x]` DONE
- 5 columns: Discovery · Proposal · Negotiation · Closed Won · Closed Lost
- Drag-and-drop via `@dnd-kit/core` + `@dnd-kit/sortable`
- Drag calls `PUT /api/v1/deals/:id/stage` — persists stage change
- Column header: stage name, deal count, total value
- Deal card: lead name, company, value, probability bar, drag handle, delete menu
- Optimistic UI (card moves instantly, API confirms in background)
- "Add Deal" dialog: lead selector, title, value, probability, stage
- Pipeline summary: total deals · pipeline value · won value
- `useDeals.ts` hooks: usePipeline, useCreateDeal, useMoveDealStage, useDeleteDeal

---

### Feature 07 — Tags & Filters System
**Status**: `[x]` DONE — Backend complete
- Remaining: TagInput component for lead forms (build during Feature 05)

---

### Feature 08 — Activity Timeline
**Status**: `[x]` DONE — Backend complete
- Remaining: ActivityTimeline component (build during Feature 05 lead profile)

---

### Feature 09 — CSV / Excel Import
**Status**: `[x]` DONE
- `POST /api/v1/import` — multipart file upload, creates LeadImport record
- `GET /api/v1/import/:id/preview` — returns headers, auto-detected field mappings, 5-row preview
- `POST /api/v1/import/:id/confirm` — saves mappings, queues BullMQ job for large files
- `GET /api/v1/import/:id/status` — poll until completed/failed
- `GET /api/v1/import` — history of all past imports
- UI at `/leads/import` — 4-step wizard: upload → map fields → processing → results
- Drag-and-drop file upload zone
- Per-column field mapping with auto-detect + Select dropdowns
- Duplicate action picker: skip / overwrite / create anyway
- Live progress polling during BullMQ processing
- Results screen: imported / skipped / errors counts
- Import button added to Leads page header
- `useImport.ts` hooks: useUploadFile, useGetPreview, useConfirmImport, useImportStatus, useImportHistory

---

### Feature 10 — Task & Reminder System
**Status**: `[x]` DONE — Full implementation complete
- Backend: list, `GET /:id`, create, update, complete, delete — all wired
- BullMQ task reminder worker (24h + 1h before due date)
- Frontend `/tasks` page: filter tabs + board view, task rows (complete toggle, priority badge, lead link, smart due date label), create/edit dialogs
- `/tasks/[id]` detail page: priority/due/status badges, linked lead card, complete + edit + delete
- Lead profile tasks tab: Add task button + dialog (pre-fills leadId), complete toggle, priority badge
- Dashboard "Tasks Due Today" card links to `/tasks`
- `useTasks.ts` hooks: `useTasks`, `useTask`, `useCreateTask`, `useUpdateTask`, `useCompleteTask`, `useDeleteTask`

---

### Feature 11 — Basic Dashboard
**Status**: `[x]` DONE
- 4 stat cards: Total Leads, Pipeline Value, Tasks Due Today, Added This Week — all real API data
- Line chart: leads over last 30 days (Recharts)
- Bar chart: pipeline value by stage (Recharts)
- Recent activity feed with user avatar + lead name + relative time
- Top lead sources with progress bars
- Auto-refreshes every 5 minutes
- `useDashboard.ts` react-query hook

---

## PHASE 2 — LEAD GENERATION
> Weeks 4–7 · ~65 Claude sessions · Biggest differentiator

### Feature 12 — Google Maps Scraper
**Status**: `[x]` DONE — needs `GOOGLE_PLACES_API_KEY` in `.env` to activate
- `POST /api/v1/scraper/maps` — `{ keyword, city, maxResults }` — runs as BullMQ job
- `GET /api/v1/scraper/jobs/:jobId` — poll job status
- `GET /api/v1/scraper/jobs` — job history
- Uses Google Places Text Search API + Place Details API (official, no blocking)
- Extracts: name, address, phone, website, rating, category per business
- Auto-imports as leads with source = scraper + notes with rating/category/address
- Handles pagination (up to 3 pages = ~60 results max per search)
- UI: Google Maps tab on `/scraper` page with live job status

**Setup**: Get API key from console.cloud.google.com → Enable Places API → Add to `apps/api/.env`:
```env
GOOGLE_PLACES_API_KEY=your-key-here
```

---

### Feature 13 — Website Contact Scraper
**Status**: `[x]` DONE
- `POST /api/v1/scraper/website` — scrapes emails + phones from any URL
- Uses axios + cheerio (no Puppeteer needed for static pages)
- Auto-follows contact page links for better results
- Returns: emails[], phones[], contactPage URL
- UI: Website Scraper tab on `/scraper` page

---

### Feature 14 — Email Finder
**Status**: `[x]` DONE
- `POST /api/v1/scraper/find-email` — `{ firstName, lastName, domain }`
- Tries 6 email patterns (first@, first.last@, flast@, etc.)
- DNS MX lookup to find mail server
- SMTP handshake verification (RCPT TO — no email sent)
- Returns: email, verified (bool), confidence (0-1), allTried[]
- UI: Email Finder tab on `/scraper` page

---

### Feature 15 — Justdial / IndiaMart Scraper
**Status**: `[x]` DONE
- `POST /api/v1/scraper/justdial` — `{ keyword, city, maxResults }` — runs as BullMQ job
- `POST /api/v1/scraper/indiamart` — `{ keyword, maxResults }` — runs as BullMQ job
- Both use axios + cheerio (JSON-LD + HTML fallback)
- Both handle pagination (up to 5 pages)
- 2-3s delay between pages to avoid rate limiting
- Auto-imports leads into CRM with source = scraper
- UI: Justdial + IndiaMart tabs on `/scraper` page with live job status polling

---

### Feature 16 — AI Lead Enrichment
**Status**: `[x]` DONE — needs `GEMINI_API_KEY` in .env to activate
- `POST /api/v1/ai/leads/:id/enrich` — enrich single lead
- `POST /api/v1/ai/leads/enrich/batch` — batch enrich up to 50 leads
- Uses Gemini `gemini-1.5-flash` (free: 15 req/min, 1M tokens/day)
- Extracts: industry, company size, revenue range, location, description, tech stack
- 7-day Redis cache per company (avoids duplicate API calls)
- Updates Lead.industry + Lead.location
- Creates/updates Company record with full enrichment data
- Logs enrichment as Activity on the lead
- 1.5s delay between batch items to respect rate limits

---

### Feature 17 — Lead Capture Form Builder
**Status**: `[x]` DONE
- `GET/POST /api/v1/forms` — list + create forms
- `GET/PUT/DELETE /api/v1/forms/:id` — manage form
- `POST /api/v1/forms/:id/submit` — public endpoint, creates lead from form submission
- LeadForm model added to schema (migration: `phase2_forms_scraper`)
- `/forms` page in sidebar — lists all forms with field count, status badge
- Form builder dialog — add/remove/configure fields (label, type, maps-to, placeholder, required)
- Field types: text, email, phone, textarea, select
- Each field maps to a lead field (firstName, lastName, email, phone, company, etc.)
- Public form page at `/f/[formId]` — fully functional, submits to API
- Success screen after submit
- Embed code dialog — copy `<script>` tag to paste on any website
- Preview button opens public form in new tab
- Forms added to sidebar nav

---

### Feature 18 — Chrome Extension
**Status**: `[x]` DONE
- `apps/extension/` — standalone app in monorepo, built with esbuild
- Manifest V3, TypeScript, no framework dependencies
- **LinkedIn mode**: auto-detects `linkedin.com/in/*` pages, extracts name/title/company/location/URL
- **Generic mode**: quick-add form for any website
- Duplicate check before adding (highlights warning if match found)
- Status + source selectors before adding
- Settings panel: API URL + Bearer token stored in `chrome.storage.local`
- Background service worker handles all API calls
- Dark themed popup (matches CRM colors)

**Build**: `pnpm --filter @bd-crm/extension build` → output in `apps/extension/dist/`

**Install**:
1. Chrome → `chrome://extensions` → Developer mode ON
2. Load unpacked → select `apps/extension/dist/`
3. Click extension icon → ⚙ → enter API URL + Bearer token → Save

**Get Bearer token**: POST `/api/v1/auth/login` in Swagger → copy `accessToken`

---

### Feature 19 — Duplicate Detection
**Status**: `[x]` DONE — Backend complete
- `POST /api/v1/ai/leads/check-duplicate` — `{ firstName, lastName, email?, phone? }`
- Returns: `{ isDuplicate, matchedLeadId, matchType, confidence }`
- Match types: email exact (confidence 1.0), phone exact (0.95), name fuzzy (Levenshtein ≤ 2)
- Remaining: wire into LeadForm UI to show warning before submitting

---

### Feature 20 — Tech Stack Detector
**Status**: `[x]` DONE
- `POST /api/v1/scraper/tech-stack` — `{ url }`
- Fetches HTTP headers + HTML, detects 20+ technologies
- Detects: React, Next.js, Vue, Angular, WordPress, Shopify, HubSpot, Stripe, Intercom, GA, Cloudflare, AWS, Vercel and more
- Returns: techs[] array

---

### Feature 21 — ICP Matcher
**Status**: `[x]` DONE — Backend complete
- `GET /api/v1/ai/icp` — get tenant ICP config
- `PUT /api/v1/ai/icp` — update ICP config (industries, companySizes, locations, techKeywords)
- `POST /api/v1/ai/icp/rescore` — rescore all leads in background
- IcpConfig model added to schema (migration: `phase2_lead_gen`)
- Scores leads 0-100 based on industry + location match
- Remaining: ICP config UI in Settings page

---

## PHASE 3 — OUTREACH ENGINE
> Weeks 8–12 · ~83 Claude sessions · Revenue driver

### Feature 22 — AI Cold Email Writer
**Status**: `[x]` DONE
- `POST /api/v1/ai/write-email` — `{ leadId, tone, goal }` → `{ subject, body }`
- `apps/api/src/modules/ai/aiEmail.service.ts` — Gemini 1.5 Flash, structured JSON response
- Tones: formal / casual / direct
- Goals: book_demo / schedule_call / get_reply / send_quote
- UI: AI Writer tab on `/outreach` page — lead selector, tone/goal radio pickers, generated result with copy + save-as-template

---

### Feature 23 — Email Sequence Builder
**Status**: `[x]` DONE
- `Sequence` + `SequenceEnrollment` models added to schema (migration needed: `phase3_sequences`)
- Backend: full CRUD + enroll/unenroll + `POST /:id/enroll` + `GET /:id/enrollments`
- `apps/api/src/workers/sequence.worker.ts` — BullMQ repeatable job every 30min, processes due enrollments
- Step execution: sends email (queues BullMQ job via emailQueue) → advances to next step → sets `nextRunAt` based on wait days
- Frontend: "Sequences" tab on `/outreach` — sequence cards with step preview, create/edit builder dialog (add email step / wait step, reorder, remove), enroll dialog (shows current enrollments with status, add new leads with email)
- `useSequences.ts` hooks: useSequences, useCreateSequence, useUpdateSequence, useDeleteSequence, useEnrollLeads, useSequenceEnrollments, useUnenrollLead

---

### Feature 24 — Bulk Email Sender
**Status**: `[x]` DONE
- `POST /api/v1/email/send-bulk` — `{ leadIds, templateId?, subject, body }` → queues BullMQ jobs, returns `{ queued, skipped, dailyRemaining }`
- `GET /api/v1/email/history` — paginated send history with open/click status
- `GET /api/v1/email/stats` — sent/opened/clicked counts + daily limit tracking
- Rate limit: 100/day per tenant tracked in Redis (key per date)
- `apps/api/src/workers/email.worker.ts` — BullMQ worker, 10 concurrent, SendGrid delivery, injects open/click tracking into HTML
- Variable personalisation per recipient: {{firstName}}, {{lastName}}, {{company}}, {{title}}
- `apps/api/src/modules/email/bulkEmail.service.ts`
- Frontend: "Bulk Send" tab on `/outreach` — lead checkbox picker, template selector, subject/body editor, result feedback; "History" tab with status badges + open/click indicators

---

### Feature 25 — Email Open & Click Tracking
**Status**: `[x]` DONE
- `GET /track/open/:trackingId` — returns 1x1 GIF pixel, updates `EmailLog.openedAt`
- `GET /track/click/:trackingId?url=...` — redirects to original URL, updates `EmailLog.clickedAt`
- No auth required (called from email clients)
- `EmailLog` model added to schema (migration: `phase3_email_tracking` — run `pnpm --filter @bd-crm/database db:migrate`)
- Worker injects pixel + rewrites all `<a href>` links before sending

---

### Feature 26 — Email Template Library
**Status**: `[x]` DONE
- Backend: `GET/POST/GET/:id/PUT/:id/DELETE/:id /api/v1/templates` — full CRUD
- `apps/api/src/modules/templates/templates.service.ts` + `templates.routes.ts`
- Frontend: Templates tab on `/outreach` page — grid of template cards, create/edit dialog with name/subject/body/tags, variable insertion buttons ({{firstName}} etc.), preview toggle, copy button
- `useTemplates.ts` hooks: useTemplates, useCreateTemplate, useUpdateTemplate, useDeleteTemplate, useWriteEmail

---

### Feature 27 — AI Reply Analyzer
**Status**: `[ ]` TODO
**Implementation**: On email reply received (via SendGrid webhook), pass reply body to Gemini. Return: `{ sentiment, suggestedAction, moveToStage }`. Auto-update lead stage if confidence > 0.8.

---

### Feature 28 — AI Voice Call Agent
**Status**: `[x]` BUILT (June 8, 2026) — needs Vapi assistant/voice plan verified on the account to actually place calls
**Files**: `apps/api/src/modules/voice/vapi.service.ts`, `apps/api/src/modules/voice/vapi.routes.ts`
**Implementation**:
- `POST /api/v1/voice/calls` — starts an outbound call via Vapi REST API (`/call`) to the lead's phone, with an inline assistant (Gemini-powered): intro → qualify (budget/timeline/pain point) → book meeting
- `GET /api/v1/voice/calls`, `GET /api/v1/voice/calls/:id` — list/inspect calls (status, transcript, summary, recording)
- `POST /api/v1/voice/webhook` — receives Vapi call events (status-update, end-of-call-report), correlates via `vapiCallId`, stored on new `VoiceCall` model
- On call end with a transcript, triggers Feature 29 summarization automatically

---

### Feature 29 — Call Transcription & Summary
**Status**: `[x]` BUILT (June 8, 2026)
**Files**: `apps/api/src/modules/voice/transcription.service.ts`
**Implementation**:
- Transcript comes from Vapi's end-of-call report (no separate Whisper step needed — Vapi transcribes during the call)
- `summarizeCall()` sends the transcript to Gemini 2.5 Flash: returns 3 bullet-point summary + action items (JSON)
- Saves summary to `VoiceCall.summary`, full transcript + summary to an `Activity` (`call_made`), and creates a `Task` per action item (due in 24h, medium priority)

---

### Feature 30 — WhatsApp Integration
**Status**: `[x]` BUILT (June 8, 2026)
**Files**: `apps/api/src/modules/whatsapp/whatsapp.service.ts`, `apps/api/src/modules/whatsapp/whatsapp.routes.ts`
**Implementation**:
- `POST /api/v1/whatsapp/send` — sends a WhatsApp message to a lead via Twilio's Messages API (`From`/`To` prefixed `whatsapp:`), logs an `Activity` (`whatsapp_sent`)
- `POST /api/v1/whatsapp/webhook` — receives inbound replies from Twilio (form-encoded), matches by phone number to a lead, logs an `Activity` (`whatsapp_received`) against the assigned rep (or an admin fallback)
- New `ActivityType` enum values `whatsapp_sent` / `whatsapp_received` added via migration so messages show in the lead timeline alongside emails/calls

**Note**: Twilio webhook URL (`/api/v1/whatsapp/webhook`) and Vapi webhook URL (`/api/v1/voice/webhook`) need to be registered in their respective dashboards once the API has a public URL (e.g. via ngrok in dev, or the production domain).

---

### Feature 31 — Meeting Scheduler
**Status**: `[ ]` TODO
**Files**: `apps/api/src/modules/calendar/calendar.service.ts`
**Implementation**:
- Public booking page: `apps/web/src/app/book/[userId]/page.tsx`
- Show available slots from Google Calendar (OAuth)
- Prospect picks slot → creates Google Calendar event → sends email confirmation

---

### Feature 32 — Multilingual Outreach
**Status**: `[x]` DONE
- `POST /api/v1/ai/translate` — `{ text, targetLanguage }` → `{ translated, targetLanguage }` — calls Gemini 1.5 Flash

---

### Feature 33 — Smart Follow-up Scheduler
**Status**: `[x]` DONE
- `GET /api/v1/email/best-time?leadId=xxx` — analyzes EmailLog open timestamps for that lead, returns `{ bestHour, bestDay, bestHourLabel, confidence, sampleSize, message }`
- `GET /api/v1/email/best-time` (no leadId) — tenant-wide analysis across all opens
- Requires ≥3 data points; returns sensible default (9am Tuesday) if insufficient data
- UI: AI Writer tab — blue hint bar appears when a lead with enough open history is selected; Bulk Send tab — tenant-wide best time banner at the top
- `useBestSendTime(leadId?)` hook in `useTemplates.ts`

---

## PHASE 4 — AUTOMATION
> Weeks 13–15 · ~68 Claude sessions · Makes it hands-free

### Feature 34 — Visual Workflow Builder
**Status**: `[x]` DONE
- `Workflow` + `WorkflowExecution` models added to schema — migration `phase3_outreach` applied ✅
- Backend: full CRUD + `POST /:id/test` (manual test run) + `GET /:id/executions`
- Execution engine: BFS traversal from trigger node → executes each action node in order
- Trigger types: lead.created, lead.stage_changed, email.opened, email.clicked, deal.won
- Action types: send_email, create_task, move_stage, add_tag, wait, webhook
- `triggerWorkflows()` called from `leads.service.ts` on `createLead` → fires matching active workflows
- Frontend: `/automation` page — list view (cards with active/draft badge) + React Flow canvas editor
- Canvas: left palette (drag triggers/actions), main canvas (connect nodes), right config panel (per node-type config fields), top bar (save, test, activate, execution history dialog)
- `useWorkflows.ts` hooks: useWorkflows, useWorkflow, useCreateWorkflow, useUpdateWorkflow, useDeleteWorkflow, useTestWorkflow, useWorkflowExecutions

---

### Feature 35 — Auto Stage Mover
**Status**: `[x]` DONE
- Rule 1: Lead opens 2+ emails → auto-move discovery deals to Proposal + log Activity
- Rule 2: Lead clicks an email link → auto-move proposal deals to Negotiation + log Activity
- `apps/api/src/modules/automation/stageRules.service.ts` — called from tracking routes after open/click events
- Fires Slack notification on deal move

---

### Feature 36 — Gmail / Outlook Sync
**Status**: `[ ]` TODO (Hard — 10 sessions)
**Implementation**: OAuth2 flow for Gmail/Outlook. Two-way sync: emails sent from CRM appear in Gmail, emails sent from Gmail to lead email appear in CRM. Use Gmail watch API for push notifications.

---

### Feature 37 — Google Calendar Sync
**Status**: `[ ]` TODO
**Implementation**: OAuth2, read/write calendar events. Show upcoming meetings on lead profile.

---

### Feature 38 — AI SDR Agent
**Status**: `[x]` DONE
- `POST /api/v1/ai/sdr/run` — finds uncontacted leads (score ≥50), writes personalised cold email per lead via Gemini, queues for sending, marks lead as contacted, logs activity
- `apps/api/src/workers/sdr.worker.ts` — BullMQ cron job, runs daily at 9am for all active tenants
- UI: Automation page → AI SDR Agent panel at top — "Run now" button + live log output + stats (leads processed, emails sent, skipped)
**Implementation**: Autonomous loop agent using Claude API (claude-sonnet-4-6).
- Given: ICP config + territory
- Agent loop: search leads → enrich → score → write email → send → check reply → follow up
- Run on BullMQ schedule (daily at 9am)
- Full activity log for every action taken

---

### Feature 39 — Slack Notifications
**Status**: `[x]` DONE
- `apps/api/src/modules/integrations/slack.service.ts` — `notifyEmailOpened`, `notifyDealWon`, `notifyStageChange`
- Triggered from: email tracking routes (open event), deals service (stage change)
- Configure via `SLACK_WEBHOOK_URL` env var; per-tenant config UI in Settings → Integrations tab

---

### Feature 40 — Webhook System
**Status**: `[x]` DONE (outbound)
- `GET/PUT /api/v1/webhooks/config` — get/set webhook URL + secret + event list
- `apps/api/src/modules/webhooks/webhook.service.ts` — `fireWebhook(tenantId, event, data)` — HMAC-SHA256 signed payload
- 10 events: lead.created/updated/deleted, deal.created/stage_changed/won, task.created/completed, email.opened/clicked
- UI: Settings → Integrations tab — webhook URL, secret, event checkbox grid
- Inbound (SendGrid/Vapi/Twilio webhooks) — deferred, needs external setup

---

### Feature 41 — Zapier / Make Integration
**Status**: `[x]` DONE (webhook-based)
- `POST /api/v1/webhooks/test` — sends a test `lead.created` payload to configured URL
- "Test connection" button in Settings → Integrations
- Make.com / Zapier: use the existing webhook system (`PUT /webhooks/config`) to receive any of 10 CRM events

---

## PHASE 5 — ANALYTICS & DOCS
> Weeks 16–18 · ~67 Claude sessions · Closes more deals

### Feature 42 — Advanced Dashboard
**Status**: `[x]` DONE — `/analytics` page, Overview tab: KPI cards (revenue, leads, win rate, deals won), monthly revenue bar chart, AI forecast

### Feature 43 — Conversion Funnel Report
**Status**: `[x]` DONE — Funnel tab: horizontal bars per status (% of total), stage-to-stage conversion rate badges

### Feature 44 — AI Revenue Forecasting
**Status**: `[x]` DONE — Gemini 1.5 Flash, returns low/likely/high + reasoning. `GET /api/v1/analytics/revenue-forecast`

### Feature 45 — Source Analytics
**Status**: `[x]` DONE — Sources tab: pie chart (leads by source) + performance table (win rate, revenue per source). `GET /api/v1/analytics/source-performance`

### Feature 46 — Team Performance Report
**Status**: `[x]` DONE — Team tab: leaderboard with 🥇🥈🥉, per-user stats (leads/activities/tasks/deals/revenue), horizontal bar chart. `GET /api/v1/analytics/team-performance`

---

### Feature 47 — Win/Loss AI Analysis
**Status**: `[x]` DONE
- `POST /api/v1/ai/deals/:id/analyze` — Gemini analyzes lead + all activities → returns 3 reasons + recommendation
- Result saved as Activity (type: note) on the lead
- UI: ⋮ menu on closed deal cards → "AI Analysis" → dialog shows reasons with ✅/❌ icons and recommendation

---

### Feature 48 — AI Proposal Generator
**Status**: `[x]` DONE (HTML)
- `POST /api/v1/ai/leads/:id/proposal` — Gemini generates full branded proposal from lead + tenant data
- Returns styled HTML (printable to PDF via browser Ctrl+P)
- UI: Lead profile header → "Generate Proposal" button → preview modal with print/copy buttons
- PDF via cloud service deferred (R2 storage, Cloudflare)

---

### Feature 49 — Quote & Invoice Builder
**Status**: `[x]` DONE (Razorpay payment links deferred)
- DB: `Quote` model — id, tenantId, leadId, title, items (Json), subtotal, taxRate, total, currency, status, notes, sentAt
- Migration: `20260522000001_feat_quotes_esign` applied
- API: `GET/POST /api/v1/quotes`, `GET/PUT/DELETE /:id`, `POST /:id/send`, `PUT /:id/status`
- Stats: `GET /api/v1/quotes/stats`
- Frontend: `/quotes` page — stats cards, filter tabs, quote table, line-item editor dialog, print/PDF, status actions
- Sidebar: Quotes nav item added

---

### Feature 50 — e-Signature Tool
**Status**: `[x]` DONE (canvas-based, no DocuSign needed)
- DB: `Signature` model — id, tenantId, leadId, quoteId?, title, signerName, signerEmail, status, signatureData, token, sentAt/viewedAt/signedAt/declinedAt
- Migration: `20260522000002_feat_signatures` applied
- API: `GET/POST /api/v1/signatures`, `POST /:id/send`, `DELETE /:id`
- Public sign page: `/sign/[token]` — view doc → draw signature on canvas → submit / decline
- Dashboard page: `/signatures` — stats, filter tabs, table with copy link / send / delete
- Audit trail: Activity logged on send + sign + decline
- Sidebar: Signatures nav item added

---

### Feature 51 — Export to PDF / Excel
**Status**: `[x]` DONE (Excel)
- `apps/web/src/lib/export.ts` — `exportLeads()`, `exportDeals()`, `exportEmailHistory()` — client-side XLSX generation
- "Export" button added to Leads page and Pipeline page
- PDF export deferred (needs puppeteer)

---

## PHASE 6 — SAAS & LAUNCH
> Weeks 19–20 · ~82 Claude sessions · Ship the product

### Feature 52 — Multi-Tenant Architecture
**Status**: `[x]` DONE — RLS policies applied, all service queries verified, RefreshToken hardened
**Completed**:
- [x] PostgreSQL Row Level Security policies via migration `20260521163000_feat_rls_policies` — all 19 tenant-scoped tables
- [x] All 22 service files audited — every query includes `tenantId` in WHERE clause (audit: May 21, 2026)
- [x] `RefreshToken` model: added `tenantId` field + FK constraint + index (migration `feat_whitlabel_rls`)
- [x] `auth.service.ts`: refresh token create now includes `tenantId`
- [x] Settings page built (Profile, Security, Team, Workspace, ICP Config, Integrations)

---

### Feature 53 — Subscription & Billing
**Status**: `[x]` DONE (Razorpay payment processing deferred)
- DB: `Subscription` model — id, tenantId, plan, status, trialEndsAt, currentPeriodEnd, razorpaySubscriptionId
- Migration: `20260522000003_feat_subscriptions` applied
- API: `GET /api/v1/billing/status`, `GET /billing/plans`, `POST /billing/upgrade`
- Plan enforcement: lead create checks plan limit → returns 402 with upgrade prompt
- 14-day trial auto-created for new tenants on first billing status check
- Settings → Billing tab: current plan card with usage bar, plan comparison grid, upgrade buttons
- Plans: Free (100 leads), Starter ₹999 (1K leads), Growth ₹2,999 (10K leads), Enterprise (unlimited)

---

### Feature 54 — AI Website Chatbot Widget
**Status**: `[x]` DONE
- Public page at `/widget/[tenantId]` — no auth, embeds via `<iframe>` on any website
- Floating chat bubble, Gemini-powered conversation
- Qualification flow: greeting → name → company → email → need/pain point → auto-creates lead in CRM
- `POST /api/v1/widget/:tenantId/chat` — stateless, context passed per message
- Embed code: `<iframe src="http://localhost:3000/widget/TENANT_ID" ...>`

---

### Feature 55 — CRM AI Assistant
**Status**: `[x]` DONE
- `POST /api/v1/ai/query` — Gemini classifies intent → executes Prisma query → returns results
- Cmd+K / Ctrl+K opens modal anywhere in app
- Supports: leads (status, search, tags, score), deals (stage), tasks (filter), dashboard KPIs
- Click results to navigate directly to lead/deal/task
- Suggestion chips for quick queries

---

### Feature 56 — Sales Coach AI
**Status**: `[x]` DONE
- `GET /api/v1/ai/coach/:userId` — Gemini analyzes rep's week (activities, tasks, deals) → score/highlights/improvements/focus/motivation
- UI: Analytics → Team tab → "Coach" button per rep → dialog with score gauge, highlights (green), improvements (orange), this week's focus, motivational note

---

### Feature 57 — Mobile App
**Status**: `[x]` DONE — Expo + React Native scaffold complete
- `apps/mobile/` — Expo SDK 56, TypeScript, React Navigation v7
- **Screens**: Login, Dashboard (stats + activity feed), Leads list (search + pagination), Lead detail (activities/tasks/deals tabs), Tasks (filter tabs + complete toggle), Pipeline (stage columns + value summary), Settings (profile + logout)
- **Auth**: AsyncStorage JWT, auto-login on relaunch, token injected via Axios interceptor
- **Navigation**: Bottom tabs (Dashboard, Leads, Tasks, Pipeline, Settings) + Stack within Leads
- **Run**: `cd apps/mobile && npx expo start` → scan QR with Expo Go app
- **Note**: Change `API_BASE` in `src/api/client.ts` to your machine's IP when testing on device

---

### Feature 58 — White-Label Option
**Status**: `[x]` DONE (core fields — R2 logo upload deferred)
**Completed**:
- [x] `logoUrl`, `primaryColor` added to Tenant model (migration `feat_whitlabel_rls`)
- [x] `GET/PUT /auth/tenant` now returns/accepts `logoUrl`, `primaryColor` with hex color validation
- [x] Settings → Workspace tab: "White-label branding" section (logo URL, color picker, custom domain display)
- [x] Sidebar: shows tenant logo image when `logoUrl` is set, falls back to company name
- Custom domain routing (CNAME + middleware): deferred — requires CDN/DNS setup

---

### Feature 59 — Admin Super Panel
**Status**: `[x]` DONE
- `/admin` route — requires admin role, separate from dashboard layout
- Stats: total tenants, users, leads, deals, emails sent, workflows active
- Tenant table: name, plan, user count, lead count, created date
- Quick stats cards: system health overview
- `GET /api/v1/admin/stats` — aggregated system metrics (admin only)

---

## CROSS-CUTTING CONCERNS

### Security Checklist
- [x] bcrypt for all passwords (cost factor 12)
- [x] Rate limiting on all API routes
- [x] Helmet.js on Express
- [x] SQL injection impossible via Prisma (parameterized queries)
- [x] Row-level tenantId check on every service query
- [x] Sanitize all scraper inputs — `sanitizeText()`, `isValidHttpUrl()`, `sanitizeDomain()` helpers in `scraper.routes.ts`
- [x] CSRF: mitigated by architecture — all state-changing routes require `Authorization: Bearer` header (not cookies); refreshToken cookie is scoped to `/api/v1/auth` path only
- [x] XSS: `SafeHtml` component + `sanitizeHtml()` utility added (`apps/web/src/lib/sanitize.ts`) using DOMPurify — use for any HTML rendered from DB

### Performance Checklist
- [x] All list endpoints paginated (max 50 per page)
- [x] DB indexes already in schema
- [x] Redis caching: AI enrichment (7d TTL, was already done), dashboard stats (5min TTL added May 22)
- [x] Dashboard cache invalidation fires on lead create + deal stage change
- [x] N+1 queries: Prisma `include` used throughout — no raw loops over separate queries

### Email Deliverability
- [ ] SPF, DKIM, DMARC records — configure in DNS after domain is set up
- [ ] SendGrid domain authentication — follow SendGrid dashboard once API key is set
- [x] Unsubscribe link in every outgoing bulk email — `EmailUnsubscribe` model, `/track/unsubscribe/:token` endpoint, injected by email worker; unsubscribed addresses are skipped on future sends
- [ ] Bounce rate monitoring — requires SendGrid event webhook (inbound)

---

## EPC TOOL INTEGRATION
> Sourced from: `E:\EPC-Tool` — merged into CRM as native sidebar module
> Goal: Staff use EPC inside CRM; clients get a shareable public link per property.

### EPC Phase 1 — Staff Sidebar ✅ COMPLETE (May 25, 2026)
- [x] `EpcRecord` + `EpcSearchLog` models added to `packages/database/prisma/schema.prisma`
- [x] Migration `20260525201108_feat_epc_records` applied
- [x] `shareToken` field on EpcRecord (unique cuid) — ready for Phase 2 client sharing
- [x] Express module at `apps/api/src/modules/epc/`
  - [x] `lib/epc-types.ts` — all EPC types + renewal status enums
  - [x] `lib/epc-utils.ts` — date, status, expiry window, isRenewalStatus helpers
  - [x] `lib/epc-mapper.ts` — raw API → Prisma data mapper, normalizePostcode
  - [x] `lib/epc-provider.ts` — MockEpcProvider + OpenDataEpcProvider + factory
  - [x] `lib/epc-validation.ts` — Zod schemas: epcSearchSchema, manualEpcSchema, epcCertificateInputSchema
  - [x] `epc.service.ts` — search, save, manual, list, get, update, delete, stats
  - [x] `epc.routes.ts` — 8 Express routes, all use `authenticate` middleware
- [x] Routes registered at `/api/v1/epc` in `apps/api/src/index.ts`
- [x] `apps/web/src/hooks/useEpc.ts` — 7 React Query hooks
- [x] `/epc` page — postcode search, results with rating badges + save buttons, stats cards, manual entry form
- [x] `/epc/records` page — searchable/filterable table, status badges, delete with confirm, pagination
- [x] Sidebar nav item added (Home icon, label: EPC)
- [x] `/epc/:path*` added to NextAuth middleware matcher
- [x] Mock mode default — works without any API key (test with postcode `HA1 1AA`)

**API routes:**
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/v1/epc/search` | Search by postcode (mock or real EPC API) |
| GET | `/api/v1/epc/stats` | Total/valid/expired/expiringSoon/manual counts |
| GET | `/api/v1/epc/records` | List records (search, status, renewalStatus, page, take) |
| POST | `/api/v1/epc/records` | Save a record from search result |
| POST | `/api/v1/epc/records/manual` | Create manual EPC entry |
| GET | `/api/v1/epc/records/:id` | Get single record |
| PATCH | `/api/v1/epc/records/:id` | Update record |
| DELETE | `/api/v1/epc/records/:id` | Delete record |

**Env vars (optional — defaults to mock mode):**
```env
USE_MOCK_EPC_PROVIDER=false          # set to false to use real API
EPC_API_BASE_URL=https://epc.opendatacommunities.org/api/v1/domestic/search
EPC_API_KEY=your-key                 # or use EPC_API_USERNAME + EPC_API_PASSWORD
EPC_API_USERNAME=your-username
EPC_API_PASSWORD=your-password
```

### EPC Phase 1B — 3-Step Search Workflow + User Access ✅ COMPLETE (May 26, 2026)

**3-step search workflow (replicates original EPC Tool exactly):**
- [x] `apps/web/src/app/api/postcode/lookup/route.ts` — Next.js API proxy to Postcodes.io (free, no auth), returns normalised postcode + district/county/region/country/lat/lng
- [x] `apps/web/src/lib/epc-date-utils.ts` — `parseDate()`, `formatDate()` (en-GB), `getStatusLabel()` utilities
- [x] `apps/web/src/components/epc/EpcRatingBadge.tsx` — A-G badge; `size="sm"` compact, `size="lg"` full bar chart with colour coding (A=emerald → G=rose)
- [x] `apps/web/src/components/epc/EpcStatusBadge.tsx` — pill badge: VALID (green), EXPIRED (red), MANUAL_ENTRY (amber), other (gray)
- [x] `apps/web/src/components/epc/EpcEnergyRatingGraph.tsx` — official UK SVG energy rating chart (A-G bands, score ranges, chevron markers for current + potential), `svgRef` prop for PNG download
- [x] `apps/web/src/components/epc/EpcAssessmentSections.tsx` — 3-column grid: assessor contact, accreditation contact, assessment metadata
- [x] `apps/web/src/components/epc/EpcAddressCard.tsx` — property card with rating badge, status badge, match confidence %, type, floor area, dates; "View EPC" button
- [x] `apps/web/src/components/epc/EpcAddressResults.tsx` — list of `EpcAddressCard` with loading/error/empty states
- [x] `apps/web/src/components/epc/EpcResultPreview.tsx` — full certificate detail: energy rating graph, all fields grid, assessment sections, raw API collapsible, Download PNG, Save EPC Record, View Certificate link
- [x] `/epc` page completely rewritten — 3-step flow with `StepIndicator`, `PostcodeSidebar`, `AddressFilterPanel` (rating/status/property type/built form/floor area dropdowns + text search), `EpcAddressResults`, `EpcResultPreview`
- [x] `GET /api/v1/epc/certificate/:id` — new route + `getCertificateDetail()` in `epc.service.ts`
- [x] `apps/web/src/hooks/useEpc.ts` — fixed double `/api/v1` prefix bug (all 7 paths); all hooks now use `/epc/...` not `/api/v1/epc/...`

**EPC user access system (admin workspace):**
- [x] `EpcAccessGrant` Prisma model: `(userId, scope)` unique, tenant-scoped, cascading deletes — applied to DB
- [x] `apps/api/src/modules/epc/epc-users.service.ts` — 12 scope definitions across 4 groups (Pages/Actions/Record details/Admin); `listEpcUsers`, `createEpcUser`, `updateEpcScopes`, `updateEpcUserRole`, `deleteEpcUser`, `getEpcScopes` — all DB ops via `prisma.$queryRaw`/`$executeRaw` (Prisma client not yet regenerated)
- [x] EPC user routes added to `epc.routes.ts`: `GET/POST /api/v1/epc/users`, `PUT /api/v1/epc/users/:id/scopes`, `PUT /api/v1/epc/users/:id/role`, `DELETE /api/v1/epc/users/:id` — all admin-only
- [x] `apps/web/src/app/(dashboard)/epc/users/page.tsx` — admin workspace: stats row (total/admins/standard/saved records), "Grant access" form (name/email/password + admin checkbox + grouped scope checkboxes with Select all/Clear all), user cards with Edit panel (name/password/admin toggle) + Access panel (scope editor per user)
- [x] `apps/web/src/app/(dashboard)/epc/tasks/page.tsx` — renewal tracker: filter chips (All/Expired/Expiring soon/Valid with counts), address+postcode search, colour-coded record rows (red=expired, amber=≤90d, green=valid)
- [x] `apps/web/src/hooks/useEpc.ts` — added `useEpcUsers`, `useCreateEpcUser`, `useUpdateEpcScopes`, `useUpdateEpcUserRole`, `useDeleteEpcUser` hooks + `EpcUser`/`EpcScopeDef` TypeScript interfaces

**Sidebar:**
- [x] EPC flat nav link replaced with expandable sub-menu (auto-opens on any `/epc` route): Dashboard → `/epc`, Records → `/epc/records`, Tasks → `/epc/tasks`, Users → `/epc/users`
- [x] Sidebar nav scrolls without visible scrollbar (`scrollbar-width:none` + `[&::-webkit-scrollbar]:hidden`)

**New API routes summary:**
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/v1/epc/certificate/:id` | Full certificate detail from EPC provider |
| GET | `/api/v1/epc/users` | List all users + EPC scopes + saved record counts (admin) |
| POST | `/api/v1/epc/users` | Create CRM user with EPC access + initial scopes (admin) |
| PUT | `/api/v1/epc/users/:id/scopes` | Replace all EPC scope grants for a user (admin) |
| PUT | `/api/v1/epc/users/:id/role` | Toggle admin / standard role (admin) |
| DELETE | `/api/v1/epc/users/:id` | Delete user (admin, cannot self-delete) |

**Pending (Prisma client):**
- [ ] After next server restart with no file locks, run `pnpm --filter @bd-crm/database db:generate` to regenerate Prisma client with typed `prisma.epcAccessGrant` — until then raw SQL is used

---

### EPC Phase 2 — Client Sharing [ ] PENDING
- [ ] Public page: `apps/web/src/app/epc/share/[token]/page.tsx` (no auth, reads EpcRecord by shareToken)
- [ ] "Copy share link" button on each record row in `/epc/records` page
- [ ] Optional: let client fill in missing details (pre-fill manual form via token)
- `shareToken` field already in DB — no migration needed

**Files to create:**
- `apps/web/src/app/epc/share/[token]/page.tsx` — public page, no dashboard layout
- `apps/api/src/modules/epc/epc.routes.ts` — add `GET /api/v1/epc/share/:token` (no auth route)

### Other Tools (planned)
- [ ] Tool 2 — TBD (user to provide path)
- [ ] Tool 3 — TBD (user to provide path)

---

## WORK DONE BUT NOT IN ORIGINAL TASK LIST
> Completed June 2, 2026 — added retroactively

### Inner Screen — Task Detail (`/tasks/[id]`)
**Status**: `[x]` DONE
- `GET /tasks/:id` backend endpoint (controller + route)
- `useTask(id)` React Query hook
- Full detail page: title, priority/status/due-date badges, description, linked lead card, assigned user, metrics row
- Complete button, edit dialog (title/desc/due/priority), delete with confirm
- Task titles in list page now link to detail page

### Inner Screen — EPC Record Detail (`/epc/records/[id]`)
**Status**: `[x]` DONE
- Full detail page using existing `useEpcRecord(id)` hook
- Energy rating bars (current → potential) with A-G color coding
- Certificate metadata grid: assessment date, valid until, floor area, built form, saved by
- Improvement recommendations list (if present in data)
- Editable notes section with patch API
- Delete with confirm, link to external certificate URL
- EPC records list rows now clickable to detail page

### Inner Screen — Workflow Canvas Page (`/automation/[id]`)
**Status**: `[x]` DONE
- Workflow canvas extracted to a dedicated routed page
- Full React Flow editor: node palette (5 triggers, 6 actions), drag+connect canvas, per-node config panel
- Top bar: name edit, active/draft badge, save, test run, activate/deactivate, run history dialog
- Execution history: status badge, relative time, step-by-step log
- Automation list "Edit" and "New workflow" now navigate to `/automation/[id]` instead of inline state

### Inner Screen — Admin Panel (`/admin`)
**Status**: `[x]` DONE
- System-wide stat cards: tenants, users, leads, deals, emails, tasks, activities, active today
- Tenant table: name, ID, user/lead/deal counts, created date, last active
- System health row: API, Database, Job Queue status badges
- Admin role guard (non-admins see access-denied state)
- Admin link added to sidebar (below EPC, above Settings)
- `/admin/:path*` added to NextAuth middleware matcher

### Detail Pages Built (pre-existing, not tracked)
**Status**: `[x]` DONE
- `/pipeline/[id]` — Deal detail: stage mover, deal metrics, linked lead, add note, edit/delete
- `/quotes/[id]` — Quote detail: line items table, totals, status actions, payment link, print/PDF, edit items
- `/signatures/[id]` — Signature detail: signer info, status timeline, signature image, send/copy/delete
- `/contacts/[id]` — Contact profile: info, linked lead, activities, deals
- `/companies/[id]` — Company profile: stats row, tech stack, leads/deals/contacts tabs, activity feed
- `/forms/[id]` — Form detail: field list, public URL, embed code
- `/outreach/templates/[id]` — Template detail: subject/body/variables/tags, edit/copy/delete
- `/outreach/sequences/[id]` — Sequence detail: steps timeline, enrollment stats, enroll/unenroll leads

---

## PHASE 7 — NEXT FEATURES (ROADMAP)
> Prioritised by impact vs build effort

### HIGH PRIORITY

### Feature 60 — Notification Center
**Status**: `[ ]` TODO
- In-app bell icon in header showing unread count
- Notification feed: deal moved, task overdue, email opened, lead assigned, quote viewed
- Mark as read / mark all read
- `Notification` model: tenantId, userId, type, title, body, entityId, entityType, isRead, createdAt
- Backend: `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all`
- BullMQ creates notifications on key events (deal won, task due, email opened)
- Frontend: dropdown from bell icon, grouped by date, click to navigate to entity

---

### Feature 61 — Two-Factor Authentication (2FA)
**Status**: `[ ]` TODO
- TOTP-based (Google Authenticator / Authy compatible)
- Setup flow: generate secret → show QR code → verify 6-digit code → enable
- Login flow: after password → prompt for 6-digit TOTP code
- Backup codes (10 one-time codes on enable)
- Backend: `POST /auth/2fa/setup`, `POST /auth/2fa/verify`, `POST /auth/2fa/disable`
- DB: `User.twoFactorSecret`, `User.twoFactorEnabled`, `User.backupCodes[]`
- Settings → Security tab: "Enable 2FA" section with QR code setup

---

### Feature 62 — Advanced Global Search
**Status**: `[ ]` TODO
- Search bar in header (replaces current Cmd+K AI only)
- Full-text search across: leads, companies, contacts, deals, tasks, notes
- Results grouped by type with type icon and subtitle
- Keyboard navigation (↑↓ to move, Enter to navigate)
- Backend: `GET /search?q=&types=leads,deals` — parallel Prisma `contains` queries
- Recent searches saved to localStorage
- Filter by entity type chips

---

### Feature 63 — Document Attachments
**Status**: `[ ]` TODO
- Attach files to leads and deals (PDF, DOCX, images, spreadsheets)
- `Attachment` model: tenantId, leadId?, dealId?, name, url, size, mimeType, uploadedBy
- File upload: multer → save to disk/S3 (local path for now)
- `GET/POST /api/v1/attachments` + `DELETE /api/v1/attachments/:id`
- UI: Attachments tab on lead profile + deal detail — file list with icon, size, uploader, download/delete

---

### Feature 64 — Lead Routing Rules
**Status**: `[ ]` TODO
- Auto-assign incoming leads to reps based on rules
- Rule types: round-robin, by source, by territory (city/country), by lead score range, by tag
- `LeadRoutingRule` model: tenantId, name, condition (JSON), assignToUserId, priority, isActive
- Backend: `GET/POST/PUT/DELETE /api/v1/routing-rules` + trigger on lead create
- UI: Settings → new "Lead Routing" tab — rule list, create rule dialog (condition builder + assignee picker)

---

### Feature 65 — Product Catalog
**Status**: `[ ]` TODO
- Manage products/services for the quote builder
- `Product` model: tenantId, name, description, price, unit, currency, category, isActive
- Backend: `GET/POST/PUT/DELETE /api/v1/products`
- UI: Settings → Products tab — product list/grid, create/edit dialog
- Quote builder: "Add from catalog" button — product picker pre-fills name/price/unit

---

### Feature 66 — Goals & Targets
**Status**: `[ ]` TODO
- Revenue/activity targets per user per month
- `Goal` model: tenantId, userId, type (revenue/calls/emails/deals), targetValue, period (YYYY-MM), currentValue
- Backend: `GET/POST/PUT /api/v1/goals`
- UI: Analytics → Team tab: progress bars under each rep showing goal vs actual
- Admin can set team goals; reps can see their own

---

### Feature 67 — Audit Log
**Status**: `[ ]` TODO
- System-wide immutable audit trail for compliance
- `AuditLog` model: tenantId, userId, action (create/update/delete/login/export), entity, entityId, changes (JSON), ip, userAgent, createdAt
- Log key events: lead changes, user logins, data exports, settings changes, bulk deletes
- Backend: `GET /api/v1/audit-logs` — paginated, filter by user/action/entity/date
- UI: Admin panel → new "Audit Log" tab — table with user, action, entity, timestamp, IP

---

### MEDIUM PRIORITY

### Feature 68 — Pipeline Forecast View
**Status**: `[ ]` TODO
- Forecast tab on `/pipeline` page
- Groups deals by expected close date (this week / this month / next month / Q+1)
- Shows weighted value (value × probability) per bucket
- Bar chart: actual vs weighted forecast per month
- Uses existing deals + probability data — no new DB models

---

### Feature 69 — Task Templates
**Status**: `[ ]` TODO
- Predefined task sequences for common sales processes (e.g. "Discovery sequence: 5 tasks")
- `TaskTemplate` model: tenantId, name, tasks (JSON array of { title, daysOffset, priority })
- Backend: `GET/POST/PUT/DELETE /api/v1/task-templates` + `POST /:id/apply` (creates tasks for a lead)
- UI: Tasks page → "Apply template" button in create dialog — pick template → auto-creates task sequence on lead

---

### Feature 70 — Daily / Weekly Digest Email
**Status**: `[ ]` TODO
- BullMQ cron sends each user a daily/weekly summary email
- Daily digest: tasks due today, overdue tasks, leads added yesterday, deals moved
- Weekly digest: week's activity count, deals won, emails sent, top rep
- Opt-in/out in Settings → Security (notification preferences)
- Template uses existing Nodemailer setup

---

### Feature 71 — EPC Phase 2 — Client Sharing
**Status**: `[ ]` TODO
- Public page: `apps/web/src/app/epc/share/[token]/page.tsx` (no auth, reads EpcRecord by shareToken)
- "Copy share link" button on each record row in `/epc/records` page
- API: `GET /api/v1/epc/share/:token` — no auth route, returns sanitized record data
- Page: shows address, EPC rating graph, certificate metadata, download PNG button
- `shareToken` field already in DB — no migration needed

---

### Feature 72 — Onboarding Checklist
**Status**: `[ ]` TODO
- First-login checklist for new tenants (shown on dashboard until complete)
- Steps: Add first lead ✓ · Import leads · Configure ICP · Set up email template · Create first task · Add team member
- `OnboardingProgress` stored in tenant settings (JSON field or separate model)
- Dismissable progress bar in dashboard header
- Backend: `GET/PUT /api/v1/onboarding` — track completed steps per tenant

---

### Feature 73 — Custom Report Builder
**Status**: `[ ]` TODO
- Drag-and-drop report builder with configurable dimensions and metrics
- Report types: leads by status/source/date, deal value by stage/month, activity breakdown, team comparison
- Save/name reports, schedule email delivery
- `SavedReport` model: tenantId, name, config (JSON), createdBy, lastRunAt
- Export to CSV/Excel/PDF
- UI: New `/reports` page in sidebar

---

### Feature 74 — Public API + API Keys
**Status**: `[ ]` TODO
- Let customers build integrations against their CRM tenant via API key
- `ApiKey` model: tenantId, name, key (hashed), scopes[], lastUsedAt, isActive
- Backend: `GET/POST/DELETE /api/v1/api-keys`
- Key auth middleware: `Authorization: ApiKey <key>` — validates hash, extracts tenant
- Settings → Integrations tab: API Keys section (generate/revoke keys, show scopes)
- Swagger docs auto-documents all tenant-facing endpoints
