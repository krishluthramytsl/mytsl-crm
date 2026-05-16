import {
  ActivityType,
  DealStage,
  DuplicateAction,
  LeadSource,
  LeadStatus,
  TaskPriority,
  TenantPlan,
  UserRole,
} from './enums';

// ─── Base ────────────────────────────────────────────────────────────────────

export interface Timestamps {
  createdAt: string;
  updatedAt: string;
}

export interface SoftDelete {
  isDeleted: boolean;
  deletedAt?: string | null;
}

// ─── Tenant ──────────────────────────────────────────────────────────────────

export interface Tenant {
  id: string;
  name: string;
  domain: string | null;
  plan: TenantPlan;
  isActive: boolean;
  createdAt: string;
}

// ─── User ────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  tenantId: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type UserPublic = Omit<User, 'tenantId'>;

// ─── Lead ────────────────────────────────────────────────────────────────────

export interface Lead extends Timestamps, SoftDelete {
  id: string;
  tenantId: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  title: string | null;
  industry: string | null;
  source: LeadSource;
  status: LeadStatus;
  score: number;
  assignedTo: string | null;
  assignedUser?: UserPublic | null;
  tags: string[];
  notes: string | null;
  website: string | null;
  linkedinUrl: string | null;
  location: string | null;
  country: string | null;
}

export interface LeadWithDetails extends Lead {
  contacts: Contact[];
  recentActivities: Activity[];
  openTasks: Task[];
  deals: Deal[];
}

// ─── Contact ─────────────────────────────────────────────────────────────────

export interface Contact {
  id: string;
  tenantId: string;
  leadId: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  title: string | null;
  isPrimary: boolean;
}

// ─── Company ─────────────────────────────────────────────────────────────────

export interface Company extends Timestamps {
  id: string;
  tenantId: string;
  name: string;
  domain: string | null;
  industry: string | null;
  size: string | null;
  revenue: string | null;
  location: string | null;
  website: string | null;
  techStack: string[];
}

// ─── Deal ────────────────────────────────────────────────────────────────────

export interface Deal extends Timestamps {
  id: string;
  tenantId: string;
  leadId: string;
  title: string;
  value: number;
  currency: string;
  stage: DealStage;
  probability: number;
  expectedCloseDate: string | null;
  assignedTo: string | null;
}

// ─── Activity ────────────────────────────────────────────────────────────────

export interface Activity {
  id: string;
  tenantId: string;
  leadId: string;
  userId: string;
  user?: UserPublic;
  type: ActivityType;
  subject: string;
  body: string | null;
  outcome: string | null;
  duration: number | null;
  createdAt: string;
}

// ─── Task ────────────────────────────────────────────────────────────────────

export interface Task extends Timestamps {
  id: string;
  tenantId: string;
  leadId: string;
  userId: string;
  assignedUser?: UserPublic;
  title: string;
  description: string | null;
  dueDate: string | null;
  isCompleted: boolean;
  completedAt: string | null;
  priority: TaskPriority;
}

// ─── Email Template ──────────────────────────────────────────────────────────

export interface EmailTemplate {
  id: string;
  tenantId: string;
  name: string;
  subject: string;
  body: string;
  tags: string[];
  createdAt: string;
}

// ─── API Shapes ──────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiError {
  error: string;
  field?: string;
  details?: unknown;
}

export interface ApiSuccess<T = void> {
  success: true;
  data?: T;
  message?: string;
}

// ─── Auth ────────────────────────────────────────────────────────────────────

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  role: UserRole;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AuthResponse {
  user: UserPublic;
  tokens: AuthTokens;
}

// ─── Lead API Inputs ─────────────────────────────────────────────────────────

export interface CreateLeadRequest {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  company?: string;
  title?: string;
  industry?: string;
  source?: LeadSource;
  status?: LeadStatus;
  score?: number;
  assignedTo?: string;
  tags?: string[];
  notes?: string;
  website?: string;
  linkedinUrl?: string;
  location?: string;
  country?: string;
}

export interface UpdateLeadRequest extends Partial<CreateLeadRequest> {}

export interface LeadFilters {
  status?: LeadStatus | LeadStatus[];
  source?: LeadSource | LeadSource[];
  industry?: string;
  scoreMin?: number;
  scoreMax?: number;
  assignedTo?: string;
  tags?: string[];
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
  sortBy?: 'name' | 'score' | 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

export interface LeadStats {
  totalLeads: number;
  byStatus: Record<LeadStatus, number>;
  bySource: Record<LeadSource, number>;
  byScoreRange: {
    hot: number;
    warm: number;
    cold: number;
  };
  addedThisWeek: number;
  addedLastWeek: number;
}

// ─── Activity API Inputs ─────────────────────────────────────────────────────

export interface CreateActivityRequest {
  leadId: string;
  type: ActivityType;
  subject: string;
  body?: string;
  outcome?: string;
  duration?: number;
}

// ─── Task API Inputs ─────────────────────────────────────────────────────────

export interface CreateTaskRequest {
  leadId: string;
  title: string;
  description?: string;
  dueDate?: string;
  priority?: TaskPriority;
  assignedTo?: string;
}

export interface TaskFilters {
  filter?: 'overdue' | 'today' | 'upcoming' | 'completed' | 'all';
  leadId?: string;
  page?: number;
  limit?: number;
}

// ─── Import ──────────────────────────────────────────────────────────────────

export interface ImportFieldMapping {
  csvColumn: string;
  leadField: keyof CreateLeadRequest;
}

export interface ImportPreviewRow {
  rowIndex: number;
  data: Record<string, string>;
  mapped: Partial<CreateLeadRequest>;
  isDuplicate: boolean;
  duplicateId?: string;
}

export interface ImportResult {
  importId: string;
  total: number;
  success: number;
  skipped: number;
  errors: Array<{
    row: number;
    error: string;
    data: Record<string, string>;
  }>;
}

// ─── Dashboard ───────────────────────────────────────────────────────────────

export interface DashboardMetrics {
  totalLeads: number;
  totalLeadsChange: number;
  pipelineValue: number;
  leadsAddedThisWeek: number;
  tasksDueToday: number;
  leadsByStatus: Array<{ status: LeadStatus; count: number }>;
  leadsOverTime: Array<{ date: string; count: number }>;
  pipelineByStage: Array<{ stage: DealStage; value: number; count: number }>;
  topSources: Array<{ source: LeadSource; count: number }>;
  recentActivities: Activity[];
}

// ─── Feature Flags ───────────────────────────────────────────────────────────

export interface FeatureFlags {
  csvImport: boolean;
  aiEnrichment: boolean;
  voiceCalls: boolean;
  emailSequences: boolean;
  chromeExtension: boolean;
  workflowBuilder: boolean;
  billing: boolean;
}
