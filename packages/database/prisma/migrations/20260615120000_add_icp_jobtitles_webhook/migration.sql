-- AlterTable
ALTER TABLE "icp_configs" ADD COLUMN "jobTitles" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "icp_configs" ADD COLUMN "webhookConfig" JSONB;
