import { API_BASE, enterpriseHeaders } from './enterpriseContext.ts';

export type ModelAccessTier = 'public' | 'registered' | 'pro' | 'admin';

export interface CatalogModelItem {
  model_id: string;
  display_name: string;
  description: string;
  access_tier: ModelAccessTier;
  is_default: boolean;
  enabled: boolean;
  sort_order: number;
  updated_by?: string;
  updated_at?: string;
}

export interface AvailableModelsResponse {
  default_model: string;
  caller_tier: 'guest' | 'registered' | 'pro' | 'admin';
  is_admin: boolean;
  models: CatalogModelItem[];
}

export interface AdminModelsResponse {
  models: CatalogModelItem[];
  env_default_model: string;
}

export interface UpstreamModelsResponse {
  default: string;
  models: string[];
  env_default_model?: string;
}

export const MODELS_UPDATED_EVENT = 'smartdiagram:models-updated';

export function emitModelsUpdated(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(MODELS_UPDATED_EVENT));
}

async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { detail?: unknown; message?: string };
    if (typeof data.detail === 'string') return data.detail;
    if (data.detail && typeof data.detail === 'object' && 'reason' in data.detail) {
      return String((data.detail as { reason?: unknown }).reason || `HTTP ${res.status}`);
    }
    if (data.message) return data.message;
  } catch {
    // ignore parse failure
  }
  return `HTTP ${res.status}`;
}

export async function fetchAvailableModels(): Promise<AvailableModelsResponse> {
  const res = await fetch(`${API_BASE}/api/models/available`, {
    headers: enterpriseHeaders(false),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return (await res.json()) as AvailableModelsResponse;
}

export async function fetchAdminModels(): Promise<AdminModelsResponse> {
  const res = await fetch(`${API_BASE}/api/admin/models`, {
    headers: enterpriseHeaders(false),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return (await res.json()) as AdminModelsResponse;
}

export async function fetchUpstreamModels(): Promise<UpstreamModelsResponse> {
  const res = await fetch(`${API_BASE}/api/admin/models/upstream`, {
    headers: enterpriseHeaders(false),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return (await res.json()) as UpstreamModelsResponse;
}

export interface UpsertAdminModelInput {
  model_id: string;
  display_name?: string;
  description?: string;
  access_tier: ModelAccessTier;
  is_default?: boolean;
  enabled?: boolean;
  sort_order?: number;
}

export async function upsertAdminModel(
  payload: UpsertAdminModelInput,
): Promise<{ model: CatalogModelItem }> {
  const encodedId = encodeURIComponent(payload.model_id.trim());
  const res = await fetch(`${API_BASE}/api/admin/models/${encodedId}`, {
    method: 'PUT',
    headers: enterpriseHeaders(true),
    body: JSON.stringify({
      display_name: payload.display_name ?? '',
      description: payload.description ?? '',
      access_tier: payload.access_tier,
      is_default: Boolean(payload.is_default),
      enabled: payload.enabled !== false,
      sort_order: payload.sort_order ?? 100,
    }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  emitModelsUpdated();
  return (await res.json()) as { model: CatalogModelItem };
}

export async function deleteAdminModel(modelId: string): Promise<{ deleted: string }> {
  const res = await fetch(`${API_BASE}/api/admin/models/${encodeURIComponent(modelId.trim())}`, {
    method: 'DELETE',
    headers: enterpriseHeaders(false),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  emitModelsUpdated();
  return (await res.json()) as { deleted: string };
}
