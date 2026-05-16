export enum UserRole {
  ADMIN = 'admin',
  MANAGER = 'manager',
  SALES_REP = 'sales_rep',
}

export enum LeadStatus {
  NEW = 'new',
  CONTACTED = 'contacted',
  QUALIFIED = 'qualified',
  PROPOSAL = 'proposal',
  WON = 'won',
  LOST = 'lost',
}

export enum LeadSource {
  MANUAL = 'manual',
  CSV_IMPORT = 'csv_import',
  SCRAPER = 'scraper',
  REFERRAL = 'referral',
  WEBSITE = 'website',
  LINKEDIN = 'linkedin',
  COLD_OUTREACH = 'cold_outreach',
  OTHER = 'other',
}

export enum ActivityType {
  EMAIL_SENT = 'email_sent',
  EMAIL_RECEIVED = 'email_received',
  CALL_MADE = 'call_made',
  CALL_RECEIVED = 'call_received',
  NOTE = 'note',
  MEETING = 'meeting',
  STAGE_CHANGE = 'stage_change',
  TASK_CREATED = 'task_created',
  TASK_COMPLETED = 'task_completed',
  FILE_UPLOADED = 'file_uploaded',
}

export enum TaskPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
}

export enum DealStage {
  DISCOVERY = 'discovery',
  PROPOSAL = 'proposal',
  NEGOTIATION = 'negotiation',
  CLOSED_WON = 'closed_won',
  CLOSED_LOST = 'closed_lost',
}

export enum TenantPlan {
  FREE = 'free',
  STARTER = 'starter',
  GROWTH = 'growth',
  ENTERPRISE = 'enterprise',
}

export enum ImportStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum DuplicateAction {
  SKIP = 'skip',
  OVERWRITE = 'overwrite',
  CREATE = 'create',
}
