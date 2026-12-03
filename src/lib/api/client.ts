import type { AuthSession } from "@/types/auth";

export const SESSION_STORAGE_KEY = "bunkos_session_state";

export const DEFAULT_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
  "http://localhost:8000/api/v1";

export interface ApiClientConfig {
  baseUrl?: string;
  headers?: Record<string, string>;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function buildQueryString(
  params?: Record<string, string | number | boolean | undefined | null>
): string {
  if (!params) return "";
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      sp.append(key, String(value));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

function getStoredSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

function setStoredSession(session: AuthSession | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export class ApiClient {
  private baseUrl: string;
  private defaultHeaders: Record<string, string>;
  private refreshPromise: Promise<string | null> | null = null;

  constructor(config: ApiClientConfig = {}) {
    this.baseUrl = (config.baseUrl || DEFAULT_API_BASE_URL).replace(/\/+$/, "");
    this.defaultHeaders = config.headers || {};
  }

  private getAccessToken(): string | null {
    return getStoredSession()?.tokens?.accessToken ?? null;
  }

  private async tryRefreshAccessToken(): Promise<string | null> {
    if (this.refreshPromise) return this.refreshPromise;

    this.refreshPromise = (async () => {
      const current = getStoredSession();
      const refreshToken = current?.tokens?.refreshToken;
      if (!refreshToken) return null;

      try {
        const res = await fetch(`${this.baseUrl}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) {
          setStoredSession(null);
          return null;
        }
        const refreshed = (await res.json()) as AuthSession;
        setStoredSession(refreshed);
        return refreshed.tokens?.accessToken ?? null;
      } catch {
        return null;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  async request<T>(
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
    endpoint: string,
    options: {
      body?: unknown;
      headers?: Record<string, string>;
      skipAuth?: boolean;
      retryOnUnauthorized?: boolean;
    } = {}
  ): Promise<T> {
    const {
      body,
      headers = {},
      skipAuth = false,
      retryOnUnauthorized = true,
    } = options;

    const isFormData =
      typeof FormData !== "undefined" && body instanceof FormData;

    const finalHeaders: Record<string, string> = {
      ...this.defaultHeaders,
      ...headers,
    };

    if (!isFormData && body !== undefined && !finalHeaders["Content-Type"]) {
      finalHeaders["Content-Type"] = "application/json";
    }

    if (!skipAuth) {
      const token = this.getAccessToken();
      if (token) {
        finalHeaders["Authorization"] = `Bearer ${token}`;
      }
    }

    const res = await fetch(`${this.baseUrl}${endpoint}`, {
      method,
      headers: finalHeaders,
      body:
        body === undefined
          ? undefined
          : isFormData
          ? (body as FormData)
          : JSON.stringify(body),
    });

    if (res.status === 401 && !skipAuth && retryOnUnauthorized) {
      const newToken = await this.tryRefreshAccessToken();
      if (newToken) {
        return this.request<T>(method, endpoint, {
          ...options,
          retryOnUnauthorized: false,
        });
      }
    }

    if (!res.ok) {
      let message = `API error (${res.status}): ${res.statusText}`;
      let code: string | undefined;
      try {
        const errBody = await res.json();
        message = errBody?.message || errBody?.detail || message;
        code = errBody?.code;
      } catch {
        // Ignore JSON parse error on non-JSON error responses
      }
      throw new ApiError(message, res.status, code);
    }

    if (res.status === 204) {
      return undefined as T;
    }
    return (await res.json()) as T;
  }

  get<T>(endpoint: string, options?: { skipAuth?: boolean }): Promise<T> {
    return this.request<T>("GET", endpoint, options);
  }

  post<T>(
    endpoint: string,
    body?: unknown,
    options?: { skipAuth?: boolean }
  ): Promise<T> {
    return this.request<T>("POST", endpoint, { ...options, body });
  }

  put<T>(
    endpoint: string,
    body?: unknown,
    options?: { skipAuth?: boolean }
  ): Promise<T> {
    return this.request<T>("PUT", endpoint, { ...options, body });
  }

  patch<T>(
    endpoint: string,
    body?: unknown,
    options?: { skipAuth?: boolean }
  ): Promise<T> {
    return this.request<T>("PATCH", endpoint, { ...options, body });
  }

  delete<T>(
    endpoint: string,
    options?: { skipAuth?: boolean }
  ): Promise<T> {
    return this.request<T>("DELETE", endpoint, options);
  }

  upload<T>(
    endpoint: string,
    formData: FormData,
    options?: { skipAuth?: boolean }
  ): Promise<T> {
    return this.request<T>("POST", endpoint, { ...options, body: formData });
  }
}

export const apiClient = new ApiClient();
