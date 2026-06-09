#!/usr/bin/env bash
# BD CRM — API Smoke Test
# Usage: bash scripts/smoke-test.sh
# Starts the server automatically if not running, runs all module checks, prints a summary.

set -euo pipefail

API="http://localhost:4000"
PASS=0; FAIL=0; ERRORS=()

# ─── Colours ──────────────────────────────────────────────────────────────────
GREEN='\033[0;32m'; RED='\033[0;31m'; YELLOW='\033[1;33m'; BOLD='\033[1m'; RESET='\033[0m'

# ─── Ensure server is up ───────────────────────────────────────────────────────
echo -e "${BOLD}BD CRM — Smoke Test${RESET}"
echo "────────────────────────────────────"

if ! curl -s "$API/health" > /dev/null 2>&1; then
  echo -e "${YELLOW}⚡ Server not running — starting it...${RESET}"
  cd "$(dirname "$0")/.."
  pnpm --filter @bd-crm/api dev > /tmp/bd-crm-api.log 2>&1 &
  SERVER_PID=$!
  echo "   PID $SERVER_PID  (logs: /tmp/bd-crm-api.log)"
  for i in $(seq 1 15); do
    sleep 1
    if curl -s "$API/health" > /dev/null 2>&1; then break; fi
    if [ $i -eq 15 ]; then
      echo -e "${RED}✗ Server failed to start. Check /tmp/bd-crm-api.log${RESET}"
      exit 1
    fi
  done
  echo -e "${GREEN}✓ Server started${RESET}"
fi

# ─── Auth: get a token ────────────────────────────────────────────────────────
TEST_EMAIL="smoke-$(date +%s)@test.local"
REG=$(curl -s -X POST "$API/api/v1/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$TEST_EMAIL\",\"password\":\"Smoke1234!\",\"name\":\"Smoke Test\",\"companyName\":\"Smoke Corp\"}")

TOKEN=$(curl -s -X POST "$API/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$TEST_EMAIL\",\"password\":\"Smoke1234!\"}" \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['tokens']['accessToken'])" 2>/dev/null)

if [ -z "$TOKEN" ]; then
  echo -e "${RED}✗ Could not obtain auth token — aborting${RESET}"
  exit 1
fi
echo -e "${GREEN}✓ Auth OK (token obtained)${RESET}"
echo ""

# ─── Check helper ─────────────────────────────────────────────────────────────
check() {
  local name=$1 url=$2 method=${3:-GET} body=${4:-}
  local res err
  if [ -n "$body" ]; then
    res=$(curl -s -X "$method" "$url" -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "$body")
  else
    res=$(curl -s -X "$method" "$url" -H "Authorization: Bearer $TOKEN")
  fi
  err=$(echo "$res" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('error',''))" 2>/dev/null)
  if [ -z "$err" ]; then
    echo -e "  ${GREEN}✅ $name${RESET}"
    ((PASS++))
  else
    echo -e "  ${RED}❌ $name${RESET}  →  $err"
    ((FAIL++))
    ERRORS+=("$name: $err")
  fi
}

# ─── Tests ────────────────────────────────────────────────────────────────────
echo -e "${BOLD}Core${RESET}"
check "Leads"         "$API/api/v1/leads"
check "Deals"         "$API/api/v1/deals"
check "Tasks"         "$API/api/v1/tasks"
check "Activities"    "$API/api/v1/activities"
check "Dashboard"     "$API/api/v1/dashboard"
check "Companies"     "$API/api/v1/companies"
check "Contacts"      "$API/api/v1/contacts"
check "Tags"          "$API/api/v1/tags"
check "Goals"         "$API/api/v1/goals"

echo ""
echo -e "${BOLD}Content${RESET}"
check "Templates"     "$API/api/v1/templates"
check "Forms"         "$API/api/v1/forms"
check "Sequences"     "$API/api/v1/sequences"
check "Quotes"        "$API/api/v1/quotes"
check "Products"      "$API/api/v1/products"
check "Signatures"    "$API/api/v1/signatures"
check "Custom Fields" "$API/api/v1/custom-fields"
check "Attachments"   "$API/api/v1/attachments"

echo ""
echo -e "${BOLD}Automation & AI${RESET}"
check "AI"            "$API/api/v1/ai"
check "Workflows"     "$API/api/v1/workflows"
check "Webhooks"      "$API/api/v1/webhooks"
check "Analytics"     "$API/api/v1/analytics"

echo ""
echo -e "${BOLD}Integrations${RESET}"
check "Email"         "$API/api/v1/email"
check "Scraper"       "$API/api/v1/scraper"
check "EPC"           "$API/api/v1/epc"
check "Billing"       "$API/api/v1/billing"
check "Import"        "$API/api/v1/import"

# ─── Summary ──────────────────────────────────────────────────────────────────
echo ""
echo "════════════════════════════════════"
TOTAL=$((PASS + FAIL))
if [ $FAIL -eq 0 ]; then
  echo -e "${GREEN}${BOLD}All $TOTAL modules passed ✅${RESET}"
else
  echo -e "${RED}${BOLD}$FAIL / $TOTAL modules failed ❌${RESET}"
  echo ""
  echo "Failures:"
  for e in "${ERRORS[@]}"; do echo "  • $e"; done
  exit 1
fi
