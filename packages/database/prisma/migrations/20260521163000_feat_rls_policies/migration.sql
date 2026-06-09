-- Row Level Security (RLS) policies for tenant isolation
-- Defense-in-depth on top of application-level "tenantId" filtering.
-- Column names use Prisma camelCase convention (e.g. "tenantId", not "tenant_id").
--
-- ACTIVATION: currently the superuser (Prisma's DB user) has BYPASSRLS so existing
-- queries are unaffected. To enforce RLS, create a restricted app role and connect
-- Prisma with it, then SET LOCAL app.current_tenant_id = '<id>' per transaction.

-- Enable RLS on all tenant-scoped tables
ALTER TABLE "leads"                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE "contacts"              ENABLE ROW LEVEL SECURITY;
ALTER TABLE "companies"             ENABLE ROW LEVEL SECURITY;
ALTER TABLE "deals"                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE "activities"            ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tasks"                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE "email_templates"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tags"                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE "lead_imports"          ENABLE ROW LEVEL SECURITY;
ALTER TABLE "lead_forms"            ENABLE ROW LEVEL SECURITY;
ALTER TABLE "icp_configs"           ENABLE ROW LEVEL SECURITY;
ALTER TABLE "email_logs"            ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sequences"             ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sequence_enrollments"  ENABLE ROW LEVEL SECURITY;
ALTER TABLE "scraper_jobs"          ENABLE ROW LEVEL SECURITY;
ALTER TABLE "workflows"             ENABLE ROW LEVEL SECURITY;
ALTER TABLE "workflow_executions"   ENABLE ROW LEVEL SECURITY;
ALTER TABLE "users"                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE "refresh_tokens"        ENABLE ROW LEVEL SECURITY;

-- Policies: allow when the row's tenantId matches the session variable,
-- OR when no variable is set (superuser / Prisma default path).
-- Note: Prisma camelCase column name "tenantId" must be double-quoted.

CREATE POLICY tenant_isolation ON "leads"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "contacts"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "companies"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "deals"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "activities"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "tasks"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "email_templates"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "tags"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "lead_imports"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "lead_forms"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "icp_configs"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "email_logs"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "sequences"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "sequence_enrollments"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "scraper_jobs"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "workflows"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "workflow_executions"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "users"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation ON "refresh_tokens"
  USING (NULLIF(current_setting('app.current_tenant_id', true), '') IS NULL
    OR "tenantId" = current_setting('app.current_tenant_id', true));
