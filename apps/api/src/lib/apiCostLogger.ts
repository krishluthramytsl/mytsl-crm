import { prisma } from '@bd-crm/database';
import { logger } from './logger';

// USD cost estimates per unit (as of 2025)
export const API_COSTS = {
  // Google Places API
  google_places_text_search:  0.032,  // per call
  google_places_place_details: 0.025, // per call (contact + atmosphere fields)

  // Google Maps Geocoding / other
  google_maps_geocoding: 0.005,

  // Gemini 1.5 Flash (free tier — $0 but track usage)
  gemini_generate: 0.0,

  // Anthropic Claude
  anthropic_claude_haiku:  0.00025, // per 1K input tokens approx
  anthropic_claude_sonnet: 0.003,   // per 1K input tokens approx

  // SendGrid
  sendgrid_email: 0.0001, // per email (estimate based on volume plan)
} as const;

type Service = 'google_places' | 'google_maps' | 'gemini' | 'anthropic' | 'sendgrid';

interface LogCostOptions {
  tenantId: string;
  userId?: string;
  service: Service;
  endpoint: string;
  requestCount?: number;
  estimatedCostUsd: number;
  metadata?: Record<string, unknown>;
}

export async function logApiCost(opts: LogCostOptions): Promise<void> {
  try {
    await prisma.apiCostLog.create({
      data: {
        tenantId:         opts.tenantId,
        userId:           opts.userId ?? null,
        service:          opts.service,
        endpoint:         opts.endpoint,
        requestCount:     opts.requestCount ?? 1,
        estimatedCostUsd: opts.estimatedCostUsd,
        metadata:         opts.metadata ? (opts.metadata as any) : null,
      },
    });
  } catch (err) {
    // Never let cost logging crash the main request
    logger.warn('Failed to write api_cost_log', { err, ...opts });
  }
}

// Convenience wrappers for each service

export function logGooglePlacesCost(tenantId: string, userId: string | undefined, calls: { textSearch: number; placeDetails: number }, meta?: Record<string, unknown>) {
  const cost =
    calls.textSearch  * API_COSTS.google_places_text_search +
    calls.placeDetails * API_COSTS.google_places_place_details;

  return logApiCost({
    tenantId, userId,
    service:          'google_places',
    endpoint:         'lead-intelligence/generate',
    requestCount:     calls.textSearch + calls.placeDetails,
    estimatedCostUsd: cost,
    metadata:         { ...meta, textSearchCalls: calls.textSearch, placeDetailsCalls: calls.placeDetails },
  });
}

export function logGeminiCost(tenantId: string, userId: string | undefined, endpoint: string, meta?: Record<string, unknown>) {
  return logApiCost({
    tenantId, userId,
    service:          'gemini',
    endpoint,
    requestCount:     1,
    estimatedCostUsd: API_COSTS.gemini_generate,
    metadata:         meta,
  });
}

export function logAnthropicCost(tenantId: string, userId: string | undefined, endpoint: string, inputTokens = 0, outputTokens = 0) {
  // Claude Sonnet pricing: ~$3/MTok input, ~$15/MTok output
  const cost = (inputTokens / 1_000_000) * 3 + (outputTokens / 1_000_000) * 15;
  return logApiCost({
    tenantId, userId,
    service:          'anthropic',
    endpoint,
    requestCount:     1,
    estimatedCostUsd: cost,
    metadata:         { inputTokens, outputTokens },
  });
}

export function logSendGridCost(tenantId: string, userId: string | undefined, emailCount: number, meta?: Record<string, unknown>) {
  return logApiCost({
    tenantId, userId,
    service:          'sendgrid',
    endpoint:         'email/send',
    requestCount:     emailCount,
    estimatedCostUsd: emailCount * API_COSTS.sendgrid_email,
    metadata:         meta,
  });
}
