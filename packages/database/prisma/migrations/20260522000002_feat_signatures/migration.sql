CREATE TABLE "signatures" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "quoteId" TEXT,
    "title" TEXT NOT NULL,
    "signerName" TEXT NOT NULL,
    "signerEmail" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "signatureData" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "token" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3),
    "viewedAt" TIMESTAMP(3),
    "signedAt" TIMESTAMP(3),
    "declinedAt" TIMESTAMP(3),
    "declineReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "signatures_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "signatures_token_key" ON "signatures"("token");
CREATE INDEX "signatures_tenantId_idx" ON "signatures"("tenantId");
CREATE INDEX "signatures_leadId_idx" ON "signatures"("leadId");
CREATE INDEX "signatures_token_idx" ON "signatures"("token");
ALTER TABLE "signatures" ADD CONSTRAINT "signatures_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "signatures" ADD CONSTRAINT "signatures_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "signatures" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "signatures" USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL OR "tenantId" = current_setting('app.current_tenant_id', true));