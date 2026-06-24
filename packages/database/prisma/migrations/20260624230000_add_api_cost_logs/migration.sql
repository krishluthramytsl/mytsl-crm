-- API cost log table: tracks every call to paid external APIs
-- so tenants can see exactly what's driving their bill

CREATE TABLE "api_cost_logs" (
    "id"               TEXT NOT NULL,
    "tenantId"         TEXT NOT NULL,
    "userId"           TEXT,
    "service"          TEXT NOT NULL,
    "endpoint"         TEXT NOT NULL,
    "requestCount"     INTEGER NOT NULL DEFAULT 1,
    "estimatedCostUsd" DECIMAL(12,6) NOT NULL,
    "metadata"         JSONB,
    "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "api_cost_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "api_cost_logs_tenantId_idx"          ON "api_cost_logs"("tenantId");
CREATE INDEX "api_cost_logs_tenantId_createdAt_idx" ON "api_cost_logs"("tenantId", "createdAt");
CREATE INDEX "api_cost_logs_service_idx"            ON "api_cost_logs"("service");

ALTER TABLE "api_cost_logs"
  ADD CONSTRAINT "api_cost_logs_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
