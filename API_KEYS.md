# BD CRM — API Keys Setup Guide
> Which services you need, what they cost, and step-by-step instructions to get each key.

---

## 1. SendGrid (Email sending + Bounce monitoring)

**Used for:** Bulk email, sequences, open/click tracking, bounce/spam webhooks  
**Cost:** Free up to 100 emails/day forever. Paid from $19.95/mo (50k emails).  
**Needed for:** Features 24, 25, 26, 27 (2F already built — just needs the webhook configured)

### Steps
1. Go to [sendgrid.com](https://sendgrid.com) → **Start for Free**
2. Verify your email address
3. Go to **Settings → API Keys → Create API Key**
4. Choose **Full Access**, name it `bd-crm`, click **Create & View**
5. Copy the key — you won't see it again

```env
# apps/api/.env
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
EMAIL_FROM=noreply@yourdomain.com
```

### Domain Authentication (for deliverability)
1. SendGrid dashboard → **Settings → Sender Authentication → Authenticate Your Domain**
2. Enter your domain, follow CNAME record instructions
3. Add the 3 CNAME records to your DNS provider
4. Click **Verify** in SendGrid

### Inbound Parse (for Feature 27 — AI Reply Analyzer)
1. SendGrid → **Settings → Inbound Parse → Add Host & URL**
2. Subdomain: `inbound`, Domain: `yourdomain.com`
3. Destination URL: `https://your-api.com/api/v1/email/sendgrid-inbound`
4. Add MX record: `inbound.yourdomain.com → mx.sendgrid.net`

### Bounce Webhook (Feature 2F — already built)
1. SendGrid → **Settings → Mail Settings → Event Webhook**
2. HTTP POST URL: `https://your-api.com/track/sendgrid-webhook`
3. Enable: **Delivered**, **Bounced**, **Spam Reports**, **Unsubscribes**
4. Click **Save**

---

## 2. Google APIs (Gmail Sync + Calendar Sync + Maps Scraper)

**Used for:** Features 12 (Maps), 31 (Meeting Scheduler), 36 (Gmail Sync), 37 (Calendar Sync)  
**Cost:** Completely **free** within quota. Maps API: $200/mo free credit (≈40k requests).

### Step 1 — Create a Google Cloud Project
1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Click **Select a project → New Project**
3. Name it `BD CRM`, click **Create**

### Step 2 — Enable APIs
1. Go to **APIs & Services → Library**
2. Enable these one by one:
   - **Places API** (for Maps scraper)
   - **Gmail API** (for Feature 36)
   - **Google Calendar API** (for Features 31, 37)

### Step 3 — Get Places API Key (for Maps Scraper — Feature 12)
1. **APIs & Services → Credentials → Create Credentials → API Key**
2. Click **Restrict Key** → select **Places API** only
3. Copy the key

```env
# apps/api/.env
GOOGLE_PLACES_API_KEY=AIzaSy...
```

### Step 4 — OAuth 2.0 Credentials (for Gmail + Calendar)
1. **APIs & Services → Credentials → Create Credentials → OAuth client ID**
2. Application type: **Web application**
3. Authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://your-domain.com/api/auth/callback/google`
4. Copy **Client ID** and **Client Secret**

```env
# apps/web/.env.local
GOOGLE_CLIENT_ID=xxxxxxxxxxxx-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxxxxxxxxxxx
```

### Step 5 — Enable Billing (required for Places API after free quota)
1. **Billing → Link a billing account** (add a card; you won't be charged under $200/mo)

---

## 3. Razorpay (Payment Links on Quotes)

**Used for:** Feature 2B — Quote payment links  
**Cost:** Free account + test mode. Production: **2% per transaction** (standard India pricing).  
**Needed for:** `POST /api/v1/quotes/:id/payment-link` — already built, just needs keys.

### Steps
1. Go to [razorpay.com](https://razorpay.com) → **Sign Up**
2. Verify email + phone
3. Go to **Settings → API Keys → Generate Key** (Test mode)
4. Copy **Key ID** and **Key Secret**

```env
# apps/api/.env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

5. For **production**, complete KYC in the Razorpay dashboard, then generate **Live** keys:
```env
RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

## 4. Vapi.ai (AI Voice Call Agent + Transcription)

**Used for:** Feature 28 (AI Voice Call Agent), Feature 29 (Call Transcription)  
**Cost:** Paid per minute. No meaningful free tier. ~$0.05–$0.10/min depending on plan.

### Steps
1. Go to [vapi.ai](https://vapi.ai) → **Sign Up**
2. Go to **API Keys** in the dashboard → copy your **Private API Key**
3. Go to **Phone Numbers → Buy a number** (select an India number if needed)
4. Copy the **Phone Number ID**

```env
# apps/api/.env
VAPI_API_KEY=vapi-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
VAPI_PHONE_NUMBER_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

---

## 5. Twilio (WhatsApp Integration)

**Used for:** Feature 30 — WhatsApp Business messaging  
**Cost:** $15 trial credit. Then ~$0.005/message (India). WhatsApp template approval required.

### Steps
1. Go to [twilio.com](https://www.twilio.com) → **Sign Up**
2. Complete phone verification
3. Go to **Console → Account Info** → copy **Account SID** and **Auth Token**
4. Go to **Messaging → WhatsApp → Sandbox** (for testing without approval)
5. For production: **Messaging → WhatsApp → Senders → Request Access** (1–3 day approval)

```env
# apps/api/.env
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_WHATSAPP_NUMBER=+14155238886
```

---

## 6. OpenAI Whisper (Call Transcription — alternative to Vapi)

**Used for:** Feature 29 — Call transcription (cheaper alternative)  
**Cost:** $0.006 per minute of audio. Or **free** if you run the model locally.

### Option A — OpenAI API (easiest)
1. Go to [platform.openai.com](https://platform.openai.com) → **Sign Up**
2. **API Keys → Create new secret key**
3. Add billing at **Billing → Add payment method**

```env
# apps/api/.env
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### Option B — Local (free, but needs Python + GPU/CPU)
```bash
pip install openai-whisper
# Then call whisper.transcribe(audio_file) in a Python sidecar
```

---

## 7. Gemini API (AI features — already used)

**Used for:** Features 16, 21, 22, 32, 33, 44, 47, 48, 54, 55, 56  
**Cost:** **Free** — 15 RPM, 1 million tokens/day via Google AI Studio.  
**Already working?** Add `GEMINI_API_KEY` if not set.

### Steps
1. Go to [aistudio.google.com](https://aistudio.google.com) → **Sign In**
2. Click **Get API Key → Create API Key**
3. Select your Google Cloud project

```env
# apps/api/.env
# GEMINI_API_KEY=REDACTED
```

---

## 8. Claude API (AI SDR Agent — already installed)

**Used for:** Feature 38 — AI SDR Agent (autonomous loop)  
**Cost:** Paid — ~$3/MTok input, $15/MTok output (Sonnet 4.6). No free tier.

### Steps
1. Go to [console.anthropic.com](https://console.anthropic.com) → **Sign Up**
2. **API Keys → Create Key**
3. Add billing at **Billing → Add credit**

```env
# apps/api/.env
ANTHROPIC_API_KEY=sk-ant-api03-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

## Quick Reference — All env vars at a glance

```env
# apps/api/.env — paste below your existing vars

# Email (SendGrid)
SENDGRID_API_KEY=SG.xxx
EMAIL_FROM=noreply@yourdomain.com

# AI
GEMINI_API_KEY=AIzaSy...
ANTHROPIC_API_KEY=sk-ant-api03-xxx

# Scrapers
GOOGLE_PLACES_API_KEY=AIzaSy...

# Payments
RAZORPAY_KEY_ID=rzp_test_xxx
RAZORPAY_KEY_SECRET=xxx

# Voice
VAPI_API_KEY=vapi-xxx
VAPI_PHONE_NUMBER_ID=xxx

# WhatsApp
TWILIO_ACCOUNT_SID=ACxxx
TWILIO_AUTH_TOKEN=xxx
TWILIO_WHATSAPP_NUMBER=+14155238886

# Transcription (if using OpenAI Whisper API)
OPENAI_API_KEY=sk-proj-xxx
```

```env
# apps/web/.env.local — paste below your existing vars

# Google OAuth (for Gmail + Calendar sync)
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxx
```

---

## Priority order (which to get first)

| # | Service | Why first |
|---|---------|-----------|
| 1 | **Gemini API** | Powers most AI features, already built, free |
| 2 | **SendGrid** | Email delivery, free 100/day, unblocks outreach |
| 3 | **Razorpay** | Payment links already built, just needs keys |
| 4 | **Google Places** | Maps scraper already built, just needs key |
| 5 | **Google OAuth** | Unlocks Gmail + Calendar sync (Features 36/37) |
| 6 | **Claude API** | AI SDR Agent — paid, needs credit |
| 7 | **Vapi.ai** | Voice calls — paid per minute |
| 8 | **Twilio** | WhatsApp — needs business approval |
