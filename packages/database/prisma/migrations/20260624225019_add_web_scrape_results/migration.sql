-- Web scrape results staging table
-- Results are stored here first; users review and selectively import to leads

CREATE TABLE "web_scrape_results" (
    "id"             TEXT NOT NULL,
    "tenantId"       TEXT NOT NULL,
    "sessionId"      TEXT NOT NULL,
    "topic"          TEXT NOT NULL,
    "sourceUrl"      TEXT NOT NULL,
    "domain"         TEXT NOT NULL,
    "companyName"    TEXT,
    "email"          TEXT,
    "phone"          TEXT,
    "address"        TEXT,
    "description"    TEXT,
    "linkedIn"       TEXT,
    "status"         TEXT NOT NULL DEFAULT 'scraped',
    "errorMessage"   TEXT,
    "importedLeadId" TEXT,
    "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "web_scrape_results_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "web_scrape_results_tenantId_idx" ON "web_scrape_results"("tenantId");
CREATE INDEX "web_scrape_results_sessionId_idx" ON "web_scrape_results"("sessionId");

ALTER TABLE "web_scrape_results"
  ADD CONSTRAINT "web_scrape_results_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
