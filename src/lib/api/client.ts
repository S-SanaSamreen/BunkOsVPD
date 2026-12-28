export const SESSION_STORAGE_KEY = "bunkos_session_state";

export function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
}

export function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { tokens?: { accessToken?: string } };
    return parsed?.tokens?.accessToken ?? null;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export interface ApiFetchOptions extends RequestInit {
  skipAuth?: boolean;
}

const RETRY_DELAYS_MS = [250, 600];
const DEFAULT_CACHE_TTL_MS = 30_000;

interface CacheEntry {
  expiresAt: number;
  data: unknown;
}

const responseCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<unknown>>();

export function clearApiCache(prefix?: string): void {
  if (!prefix) {
    responseCache.clear();
    return;
  }
  for (const key of responseCache.keys()) {
    if (key.includes(prefix)) {
      responseCache.delete(key);
    }
  }
}

function getCacheScope(skipAuth: boolean): string {
  if (skipAuth) return "anon";
  const token = getStoredAccessToken();
  return token ? token.slice(-16) : "anon";
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status === 500 || status === 502 || status === 503 || status === 504;
}

export async function apiFetch<T>(
  endpoint: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const { skipAuth = false, headers: customHeaders, ...rest } = options;
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError("NEXT_PUBLIC_API_URL is not configured.", 500);
  }

  const normalizedPath = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const headers = new Headers(customHeaders);

  if (rest.body && !(rest.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (!skipAuth && !headers.has("Authorization")) {
    const token = getStoredAccessToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const method = (rest.method || "GET").toUpperCase();
  const canRetry = method === "GET" || method === "HEAD";
  const isCacheableGet = method === "GET" && rest.cache !== "no-store";
  const cacheKey = isCacheableGet ? `${getCacheScope(skipAuth)}::${normalizedPath}` : "";

  if (isCacheableGet) {
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
    if (cached) {
      responseCache.delete(cacheKey);
    }
    const existing = inFlightRequests.get(cacheKey);
    if (existing) {
      return existing as Promise<T>;
    }
  } else if (method !== "HEAD") {
    clearApiCache();
  }

  const maxAttempts = canRetry ? RETRY_DELAYS_MS.length + 1 : 1;

  const executeRequest = async (): Promise<T> => {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const res = await fetch(`${baseUrl}${normalizedPath}`, {
          ...rest,
          headers,
        });

        if (!res.ok) {
          if (canRetry && isRetryableStatus(res.status) && attempt < maxAttempts - 1) {
            await wait(RETRY_DELAYS_MS[attempt]);
            continue;
          }

          let message = `API error (${res.status}): ${res.statusText}`;
          try {
            const errBody = await res.json();
            if (typeof errBody?.detail === "string") {
              message = errBody.detail;
            } else if (typeof errBody?.message === "string") {
              message = errBody.message;
            }
          } catch {
            // Ignore non-JSON error body
          }
          throw new ApiError(message, res.status);
        }

        if (res.status === 204) {
          return undefined as T;
        }

        const data = (await res.json()) as T;
        if (isCacheableGet) {
          responseCache.set(cacheKey, {
            expiresAt: Date.now() + DEFAULT_CACHE_TTL_MS,
            data,
          });
        }
        return data;
      } catch (err) {
        if (err instanceof ApiError) {
          throw err;
        }
        if (canRetry && attempt < maxAttempts - 1) {
          await wait(RETRY_DELAYS_MS[attempt]);
          continue;
        }
        throw err;
      }
    }

    throw new ApiError("Request failed after retries.", 503);
  };

  if (isCacheableGet) {
    const promise = executeRequest().finally(() => {
      inFlightRequests.delete(cacheKey);
    });
    inFlightRequests.set(cacheKey, promise);
    return promise;
  }

  return executeRequest();
}

export interface ApiClientConfig {
  baseUrl?: string;
  headers?: Record<string, string>;
}

export class ApiClient {
  private baseUrl: string;

  constructor(config: ApiClientConfig = {}) {
    this.baseUrl = (config.baseUrl || getApiBaseUrl() || "/api").replace(/\/+$/, "");
  }

  async get<T>(endpoint: string): Promise<T> {
    const token = getStoredAccessToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(`${this.baseUrl}${endpoint}`, { headers });
    if (!res.ok) {
      throw new Error(`API error: ${res.statusText}`);
    }
    return res.json() as Promise<T>;
  }
}

export const apiClient = new ApiClient();
