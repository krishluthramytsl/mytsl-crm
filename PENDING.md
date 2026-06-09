# BD CRM — Pending Work
> Updated: May 25, 2026

---

## CATEGORY 1 — BLOCKED (need external API keys / accounts)

These cannot be built without external service credentials. Skip until keys are available.

| # | Feature | Blocked on |
|---|---------|-----------|
| 27 | AI Reply Analyzer | SendGrid inbound parse webhook |
| 28 | AI Voice Call Agent | Vapi.ai account + phone number |
| 29 | Call Transcription & Summary | Vapi.ai or OpenAI Whisper |
| 30 | WhatsApp Integration | Twilio Business account |
| 31 | Meeting Scheduler (public booking page) | Google Calendar OAuth app |
| 36 | Gmail / Outlook Sync | Gmail API OAuth |
| 37 | Google Calendar Sync | Google Calendar OAuth |

---

## CATEGORY 2 — DEFERRED SUB-FEATURES (can build now, no external keys needed)

These were intentionally deferred during initial build. All are self-contained.

### 2A — Duplicate Detection UI Warning (Feature 19)
**Status**: ✅ DONE

### 2B — Razorpay Payment Links (Feature 49 — Quotes)
**Status**: ✅ DONE — endpoint built, shows payment URL dialog in quotes page. Add RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET to .env to activate.
- **Files**: `apps/api/src/modules/quotes/`, needs `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` env vars
- **Note**: Requires Razorpay account (free to create, test mode available)

### 2C — PDF Export for Leads & Deals (Feature 51)
**Status**: ✅ DONE — PDF button added to Leads and Pipeline pages (opens printable window, no new dependencies)

### 2D — White-Label Logo Upload (Feature 58)
**Status**: ✅ DONE — POST /api/v1/auth/tenant/logo (multer, saves to uploads/logos/), Settings UI has file upload button + URL fallback

### 2E — Custom Domain Routing (Feature 58)
**Status**: ✅ DONE — customDomain field added to Tenant (migration applied), Next.js middleware injects x-tenant-domain header for custom host requests

### 2F — Bounce Rate Monitoring (Cross-cutting)
**Status**: ✅ DONE — POST /track/sendgrid-webhook built, handles bounce/spam/unsubscribe/delivered events. Configure SendGrid Event Webhook URL to activate (see API_KEYS.md).

---

## CATEGORY 3 — EPC TOOL (Phase 2 — Client Sharing)

### EPC Phase 2 — Public Client Share Links
**Status**: 🔲 PENDING — Phase 1 (staff CRM module) is complete. Phase 2 adds client-facing public pages.

**What's needed:**
- `shareToken` field already exists on `EpcRecord` in the DB schema (unique cuid, generated at save time)
- **Public page**: `apps/web/src/app/epc/share/[token]/page.tsx` — no auth required, shows certificate details formatted for a client (rating badge, address, valid until, energy scores, recommendations)
- **Copy link button**: On `apps/web/src/app/(dashboard)/epc/records/page.tsx` — copy `https://<domain>/epc/share/<shareToken>` to clipboard for each record
- **Optional**: Allow client to submit missing details via a simple form on the public page (e.g., update `renewalStatus` to CONTACTED)

**Pattern to follow**: `/sign/[token]` (signatures public page) — same auth-free route outside `(dashboard)` layout

**Files to create/edit:**
- `apps/web/src/app/epc/share/[token]/page.tsx` — new public page
- `apps/web/src/app/(dashboard)/epc/records/page.tsx` — add copy-link button
- `apps/api/src/modules/epc/epc.routes.ts` — add `GET /api/v1/epc/public/:token` (no auth)
- `apps/api/src/modules/epc/epc.service.ts` — add `getEpcRecordByToken(token)`
- `apps/web/src/middleware.ts` — ensure `/epc/share/:path*` is excluded from auth matcher

---

## CATEGORY 4 — EMAIL DELIVERABILITY (DNS / SendGrid config, done outside code)

These are DNS/hosting tasks, not code tasks. Do after domain is set up.

- [ ] Add SPF record to DNS: `v=spf1 include:sendgrid.net ~all`
- [ ] Add DKIM CNAME records (get from SendGrid domain authentication dashboard)
- [ ] Add DMARC record: `v=DMARC1; p=none; rua=mailto:admin@yourdomain.com`
- [ ] Complete SendGrid domain authentication flow in the SendGrid dashboard

---

## PRIORITY ORDER (suggested)

1. **EPC Phase 2** — Client share links — high value, `shareToken` already in DB, ~1 session
2. **Other tools** — User mentioned multiple tools to integrate (only EPC provided so far)
3. **Blocked features** — Unblock as API keys become available (see CATEGORY 1 + API_KEYS.md)
4. **DNS / Email deliverability** — Do after domain is live (CATEGORY 4)
