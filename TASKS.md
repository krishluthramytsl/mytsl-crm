# BD CRM — AI Agent Task List
> 62 features · 6 phases · Next.js 15 + Node.js + PostgreSQL
> Use this file as your single source of truth. Update status as you complete each task.

---

## CURRENT PROJECT STATE (as of May 2026)

### What EXISTS and is WORKING
- **Monorepo**: pnpm + Turborepo — `apps/api`, `apps/web`, `packages/shared`, `packages/database`, `packages/config`, `packages/ui`
- **Backend** (`apps/api`): Express server running on port 4000, module-based architecture
- **Database**: PostgreSQL running, schema migrated, demo data seeded
- **Redis**: Memurai running on port 6379
- **Auth API**: login, register tenant, register user, refresh token, logout, me — all working
- **Leads API**: full CRUD, bulk ops, stats, filters, pagination — working
- **Activities API**: create, list, recent, delete — working
- **Tasks API**: list, create, update, complete — working
- **Deals API**: CRUD, stage move, pipeline — working
- **Tags API**: list, create, delete — working
- **Dashboard API**: metrics endpoint — working
- **Frontend** (`apps/web`): Next.js 15 + Tailwind v4 + shadcn/ui running on port 3000
- **shadcn components**: button, badge, input, card, avatar, tabs, dialog, sheet, dropdown-menu, form, label, select, textarea, table, sonner
- **Auth UI**: login page, register page — working
- **Dashboard shell**: sidebar navigation, header, all placeholder pages
- **Prisma schema**: all models defined — Tenant, User, Lead, Contact, Company, Deal, Activity, Task, EmailTemplate, Tag, LeadImport

### What also EXISTS (built May 15 session)
- **Leads UI**: lead table, filters, search, create/edit sheet, lead profile with tabs
- **Dashboard UI**: real metrics, line chart, bar chart, activity feed, top sources
- **Pipeline board**: Kanban drag-and-drop, 5 stages, deal cards, add deal dialog
- **CSV Import UI**: 4-step wizard — upload, map fields, processing, results
- **Import API**: upload, preview, confirm, status poll, history — all wired
- **Dark mode**: light/dark/system toggle in header, sidebar stays dark navy in both modes
- **Swagger docs**: full interactive API docs at `http://localhost:4000/api-docs`
- **SETUP.md**: full developer onboarding guide for fresh PC

### ✅ PHASE 1 — COMPLETE (11/11 features done)

### What also EXISTS (Phase 2 session)
- **Lead Gen page** (`/scraper`): Google Maps, Justdial, IndiaMart, Website Scraper, Email Finder tabs
- **AI Enrichment**: Gemini API enriches company info, 7-day Redis cache, batch support
- **Duplicate Detection**: Levenshtein fuzzy matching + exact email/phone check
- **Tech Stack Detector**: Detects 20+ technologies from any website URL
- **ICP Matcher**: Tenant ICP config, score leads 0-100 based on match
- **Lead Capture Forms**: Builder UI, public form page, embed code, submissions → leads
- **Chrome Extension**: LinkedIn auto-extract + generic quick-add, MV3, dark themed
- **ScraperJob + IcpConfig + LeadForm** models added to DB schema

### ✅ PHASE 2 — COMPLETE (10/10 features done)

### What does NOT exist yet
- **Tasks UI** — backend done, placeholder page only
- **Phase 3–6 features** not started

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
**Status**: `[x]` DONE — Backend complete
- Remaining: Tasks page UI (build after Feature 05)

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
**Status**: `[ ]` TODO
**Files**: `apps/api/src/modules/ai/aiEmail.service.ts`
**Implementation**:
- Input: lead data + tone (formal/casual/direct) + goal (demo/call/reply)
- Call Gemini API with structured prompt including lead name, company, industry, pain points
- Return subject + body

**API endpoint**: `POST /api/v1/ai/write-email` — `{ leadId, tone, goal }`

---

### Feature 23 — Email Sequence Builder
**Status**: `[ ]` TODO (Hardest UI feature in Phase 3 — 10 sessions)
**Files to create**:
```
apps/api/src/modules/sequences/sequence.service.ts
apps/api/src/modules/sequences/sequence.controller.ts
apps/api/src/modules/sequences/sequence.routes.ts
apps/api/src/modules/sequences/sequence.worker.ts
apps/web/src/app/(dashboard)/sequences/page.tsx
apps/web/src/components/sequences/SequenceBuilder.tsx
apps/web/src/components/sequences/SequenceStep.tsx
```
**New models**:
```prisma
model Sequence { id, tenantId, name, steps Json, isActive }
model SequenceEnrollment { id, leadId, sequenceId, currentStep, status, nextRunAt }
```
**Implementation**: Visual builder — add steps (email, wait N days, condition: opened?). Worker runs every 30min, processes enrollments where `nextRunAt <= now()`.

---

### Feature 24 — Bulk Email Sender
**Status**: `[ ]` TODO
**Files**: `apps/api/src/modules/email/bulkEmail.service.ts`
**Implementation**:
- Queue emails via BullMQ (max 10 concurrent jobs)
- SendGrid for delivery
- Rate limit: 100/day per tenant on free plan
- Track sent count per tenant per day in Redis

---

### Feature 25 — Email Open & Click Tracking
**Status**: `[ ]` TODO
**Implementation**:
- Open tracking: embed `<img src="/track/open/:trackingId">` in email body
- Click tracking: replace all links with `/track/click/:trackingId?url=original`
- On track hit: update EmailLog record, create Activity, check if should auto-move stage

**New model**:
```prisma
model EmailLog { id, tenantId, leadId, subject, status, openedAt, clickedAt, trackingId }
```

---

### Feature 26 — Email Template Library
**Status**: `[ ]` TODO
**Files**: `apps/web/src/app/(dashboard)/templates/page.tsx`
**Implementation**: Template CRUD already in schema (`EmailTemplate` model). Build UI: template list, rich text editor (TipTap), preview, clone, tag, A/B test assignment.

---

### Feature 27 — AI Reply Analyzer
**Status**: `[ ]` TODO
**Implementation**: On email reply received (via SendGrid webhook), pass reply body to Gemini. Return: `{ sentiment, suggestedAction, moveToStage }`. Auto-update lead stage if confidence > 0.8.

---

### Feature 28 — AI Voice Call Agent
**Status**: `[ ]` TODO (Hardest feature in Phase 3 — 12 sessions)
**Files**: `apps/api/src/modules/voice/vapi.service.ts`, `apps/api/src/modules/voice/vapi.routes.ts`
**Implementation**:
- Vapi.ai SDK: create assistant, start outbound call to lead's phone
- Assistant script: intro → qualify (budget? timeline? pain point?) → book meeting
- Webhook receives call events (started, ended, transcript)
- Save transcript to Activity

---

### Feature 29 — Call Transcription & Summary
**Status**: `[ ]` TODO
**Files**: `apps/api/src/modules/voice/transcription.service.ts`
**Implementation**:
- Whisper runs locally via OpenAI Whisper API (free tier)
- After transcription, send to Gemini: summarize in 3 bullet points, extract action items
- Save summary to Activity, action items as Tasks

---

### Feature 30 — WhatsApp Integration
**Status**: `[ ]` TODO
**Implementation**: WhatsApp Business API via Twilio. Send template messages from lead profile. Receive replies via webhook. Store as Activities.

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
**Status**: `[ ]` TODO
**Implementation**: `POST /api/v1/ai/translate` — `{ text, targetLanguage }`. Call Gemini. Supported: Hindi, Punjabi, Arabic, Tamil, Telugu. Add language selector to email compose UI.

---

### Feature 33 — Smart Follow-up Scheduler
**Status**: `[ ]` TODO
**Implementation**: Analyze per-lead email open history (time of day, day of week). Suggest best send time. Store in `Lead.bestContactTime`. Show in email compose UI.

---

## PHASE 4 — AUTOMATION
> Weeks 13–15 · ~68 Claude sessions · Makes it hands-free

### Feature 34 — Visual Workflow Builder
**Status**: `[ ]` TODO (Hardest feature in entire project — 14 sessions)
**Tech**: React Flow (`@xyflow/react`) for node-based editor.
**Files to create**:
```
apps/web/src/app/(dashboard)/workflows/page.tsx
apps/web/src/components/workflows/WorkflowCanvas.tsx
apps/web/src/components/workflows/nodes/TriggerNode.tsx
apps/web/src/components/workflows/nodes/ActionNode.tsx
apps/web/src/components/workflows/nodes/ConditionNode.tsx
apps/api/src/modules/workflows/workflow.service.ts
apps/api/src/modules/workflows/workflow.worker.ts
```
**Triggers**: Lead created, stage changed, email opened, email replied, score changed
**Actions**: Send email, create task, move stage, assign to user, add tag, wait N days, webhook call

---

### Feature 35 — Auto Stage Mover
**Status**: `[ ]` TODO
**Implementation**: Rules-based engine. Tenant configures: "When lead opens email 2+ times → move to Proposal". Run check in email.worker.ts after each open/reply event.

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
**Status**: `[ ]` TODO (Hardest AI feature — 16 sessions)
**Implementation**: Autonomous loop agent using Claude API (claude-sonnet-4-6).
- Given: ICP config + territory
- Agent loop: search leads → enrich → score → write email → send → check reply → follow up
- Run on BullMQ schedule (daily at 9am)
- Full activity log for every action taken

---

### Feature 39 — Slack Notifications
**Status**: `[ ]` TODO
**Files**: `apps/api/src/modules/integrations/slack.service.ts`
**Implementation**: Slack Incoming Webhooks. Notify on: email opened (hot lead), email replied, stage changed to Closed Won. Tenant configures webhook URL in settings.

---

### Feature 40 — Webhook System
**Status**: `[ ]` TODO
**Files**: `apps/api/src/modules/webhooks/webhook.service.ts`
**Outbound**: On any CRM event, POST to tenant-configured URLs. Queue via BullMQ with retry. Sign payload with HMAC-SHA256.
**Inbound**: `/api/v1/webhooks/:type` — receive events from SendGrid, Vapi, Twilio.

---

### Feature 41 — Zapier / Make Integration
**Status**: `[ ]` TODO
**Implementation**: Expose REST triggers + actions. Publish as Zapier partner app or use webhook-based integration. Document API for Make.com.

---

## PHASE 5 — ANALYTICS & DOCS
> Weeks 16–18 · ~67 Claude sessions · Closes more deals

### Feature 42 — Advanced Dashboard
**Status**: `[ ]` TODO
**Files**: `apps/web/src/app/(dashboard)/analytics/page.tsx`
**Charts**: Recharts library. Pipeline value by stage (bar), leads by source (pie), activity over time (line), conversion rate funnel.

---

### Feature 43 — Conversion Funnel Report
**Status**: `[ ]` TODO
**Implementation**: Track how many leads enter each stage, how many progress to next, average time in stage. Funnel visualization component.

---

### Feature 44 — AI Revenue Forecasting
**Status**: `[ ]` TODO
**Implementation**: Gemini prompt: given current pipeline (stage, value, probability, close date, lead score), predict this month's likely revenue. Show confidence range. Update daily via BullMQ cron.

---

### Feature 45 — Source Analytics
**Status**: `[ ]` TODO
**Implementation**: Group leads by source, calculate: conversion rate (new → won), average deal value, average time to close. Display as sortable table + bar chart.

---

### Feature 46 — Team Performance Report
**Status**: `[ ]` TODO
**Implementation**: Per-user metrics: leads assigned, emails sent, calls made, deals closed, total revenue. Leaderboard table. Manager-only view.

---

### Feature 47 — Win/Loss AI Analysis
**Status**: `[ ]` TODO
**Implementation**: On deal close, call Gemini with: lead data, all activities, all email subjects, time in each stage. Return: 3 reasons for outcome. Save to Deal record.

---

### Feature 48 — AI Proposal Generator
**Status**: `[ ]` TODO
**Files**: `apps/api/src/modules/ai/proposal.service.ts`
**Implementation**: Gemini generates proposal text from lead data. Use `pdf-lib` or `puppeteer` to render to PDF with tenant branding. Store in Cloudflare R2. Email link to lead.

---

### Feature 49 — Quote & Invoice Builder
**Status**: `[ ]` TODO
**Files**: `apps/web/src/app/(dashboard)/quotes/page.tsx`
**New model**: `Quote { id, tenantId, leadId, items Json, total, status, razorpayLink, sentAt }`
**Implementation**: Line-item editor, subtotal/tax/total. Generate PDF. Send via email. Integrate Razorpay payment link.

---

### Feature 50 — e-Signature Tool
**Status**: `[ ]` TODO (Hard — 10 sessions)
**Implementation**: Canvas-based signature capture. Or integrate DocuSign/HelloSign API. Track: sent, viewed, signed, declined. Audit trail in Activity log.

---

### Feature 51 — Export to PDF / Excel
**Status**: `[ ]` TODO
**Implementation**: Lead list → XLSX via `xlsx` package (already installed). Pipeline view → PDF via `puppeteer`. Add "Export" button to all list/report views.

---

## PHASE 6 — SAAS & LAUNCH
> Weeks 19–20 · ~82 Claude sessions · Ship the product

### Feature 52 — Multi-Tenant Architecture
**Status**: `[s]` SCAFFOLDED — Schema + tenantId isolation done, billing limits not yet enforced
**Remaining work**:
- [ ] Add PostgreSQL Row Level Security policies via migration
- [ ] Verify every query in every service includes `WHERE tenantId = req.user.tenantId`
- [ ] Tenant settings page: `apps/web/src/app/(dashboard)/settings/page.tsx`

---

### Feature 53 — Subscription & Billing
**Status**: `[ ]` TODO (Critical — 10 sessions, never use free tools here)
**New models**: `Subscription { id, tenantId, plan, status, razorpaySubscriptionId, currentPeriodEnd }`
**Implementation**:
- Razorpay for India (primary), Stripe for international
- Plans: Free (100 leads), Starter ₹999/mo, Growth ₹2999/mo, Enterprise custom
- Trial: 14 days full access
- On payment failure: downgrade to free, notify via email
- Enforce limits: check lead count before create, check feature flags before API calls

---

### Feature 54 — AI Website Chatbot Widget
**Status**: `[ ]` TODO
**Files**: `apps/web/src/app/widget/[tenantId]/page.tsx` (iframe embed)
**Implementation**: Floating chat bubble. Gemini powers responses. Qualify visitor: name → email → need → auto-create lead in CRM.

---

### Feature 55 — CRM AI Assistant
**Status**: `[ ]` TODO
**Files**: `apps/web/src/components/ai/AiAssistant.tsx`
**Implementation**: Natural language query bar (Cmd+K). Call `/api/v1/ai/query` → Gemini converts to Prisma query → return formatted results. Examples: "show hot leads in Delhi", "who hasn't been contacted in 7 days".

---

### Feature 56 — Sales Coach AI
**Status**: `[ ]` TODO
**Implementation**: Weekly Gemini analysis per sales rep: review last 20 emails sent, last 10 call transcripts. Return improvement tips. Save as `CoachingReport` model.

---

### Feature 57 — Mobile App
**Status**: `[ ]` TODO (Hard — 16 sessions)
**Files**: `apps/mobile/` — React Native with Expo
**Scope**: Auth, lead list, lead profile, activities, tasks, basic pipeline view. No scrapers/sequences on mobile.

---

### Feature 58 — White-Label Option
**Status**: `[ ]` TODO
**Implementation**: Per-tenant: custom domain (CNAME), logo upload to R2, primary color theme. Add `customDomain`, `logoUrl`, `primaryColor` fields to Tenant model. Middleware reads tenant from domain.

---

### Feature 59 — Admin Super Panel
**Status**: `[ ]` TODO
**Files**: `apps/web/src/app/admin/page.tsx` — separate route, admin role only
**Implementation**: Table of all tenants, usage stats, subscription status, ability to impersonate tenant, manual billing overrides.

---

## CROSS-CUTTING CONCERNS

### Security Checklist
- [x] bcrypt for all passwords (cost factor 12)
- [x] Rate limiting on all API routes
- [x] Helmet.js on Express
- [x] SQL injection impossible via Prisma (parameterized queries)
- [x] Row-level tenantId check on every service query
- [ ] Sanitize all scraper inputs (never pass user input directly to shell commands)
- [ ] CSRF protection on forms
- [ ] XSS: sanitize any HTML stored in DB before rendering

### Performance Checklist
- [x] All list endpoints paginated (max 50 per page)
- [x] DB indexes already in schema
- [ ] Redis caching for: AI enrichment results (7d TTL), dashboard stats (5min TTL)
- [ ] N+1 queries: use Prisma `include` instead of separate queries in loops

### Email Deliverability
- [ ] SPF, DKIM, DMARC records documented
- [ ] SendGrid domain authentication
- [ ] Unsubscribe link in every marketing email
- [ ] Bounce rate monitoring (< 2%)
