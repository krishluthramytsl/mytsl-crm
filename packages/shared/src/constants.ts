export const PAGINATION = {
  DEFAULT_LIMIT: 25,
  MAX_LIMIT: 50,
} as const;

export const JWT = {
  ACCESS_EXPIRY: '24h',
  REFRESH_EXPIRY: '7d',
} as const;

export const RATE_LIMITS = {
  LOGIN_MAX: 5,
  LOGIN_WINDOW_MS: 15 * 60 * 1000,
  API_MAX: 100,
  API_WINDOW_MS: 60 * 1000,
  IMPORT_MAX: 3,
  IMPORT_WINDOW_MS: 60 * 60 * 1000,
} as const;

export const IMPORT = {
  MAX_ROWS: 10_000,
  PREVIEW_ROWS: 5,
  QUEUE_THRESHOLD: 100,
} as const;

export const LEAD_SCORE = {
  HOT_MIN: 70,
  WARM_MIN: 40,
  COLD_MIN: 0,
} as const;

export const FEATURE_FLAGS = {
  csvImport: true,
  aiEnrichment: false,
  voiceCalls: false,
  emailSequences: false,
  chromeExtension: false,
  workflowBuilder: false,
  billing: false,
} as const;
