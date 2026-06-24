-- Make Task.leadId optional (nullable) so tasks can exist without a lead link

ALTER TABLE "tasks" ALTER COLUMN "leadId" DROP NOT NULL;

-- Update FK: was CASCADE delete, now SET NULL so the task survives if a lead is deleted
ALTER TABLE "tasks" DROP CONSTRAINT IF EXISTS "tasks_leadId_fkey";
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_leadId_fkey"
  FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;
