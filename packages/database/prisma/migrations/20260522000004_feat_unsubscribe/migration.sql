CREATE TABLE "email_unsubscribes" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "email_unsubscribes_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "email_unsubscribes_token_key" ON "email_unsubscribes"("token");
CREATE UNIQUE INDEX "email_unsubscribes_tenantId_email_key" ON "email_unsubscribes"("tenantId", "email");
CREATE INDEX "email_unsubscribes_tenantId_idx" ON "email_unsubscribes"("tenantId");
CREATE INDEX "email_unsubscribes_email_idx" ON "email_unsubscribes"("email");
ALTER TABLE "email_unsubscribes" ADD CONSTRAINT "email_unsubscribes_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;