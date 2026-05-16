# BD CRM Chrome Extension

## Build

```bash
pnpm --filter @bd-crm/extension build
```

Output goes to `apps/extension/dist/`.

## Install in Chrome

1. Open Chrome → `chrome://extensions`
2. Enable **Developer mode** (top right toggle)
3. Click **Load unpacked**
4. Select the `apps/extension/dist/` folder

## Setup

1. Click the BD CRM extension icon
2. Click the ⚙ gear icon
3. Enter your API URL (default: `http://localhost:4000`)
4. Enter your Bearer token:
   - Open BD CRM → login via API → copy `accessToken` from response
   - Or use Swagger at `http://localhost:4000/api-docs` → POST /auth/login → copy accessToken
5. Click Save

## Usage

### On LinkedIn profiles
- Navigate to any `linkedin.com/in/` profile
- Click the extension icon
- Profile data is auto-extracted (name, title, company, location)
- Click **Add to BD CRM**

### On any other website
- Click the extension icon
- Fill in the quick-add form manually
- Click **Add to BD CRM**
