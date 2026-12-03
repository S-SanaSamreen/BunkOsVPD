import {
  AuthUser,
  AuthSession,
  LoginRequest,
  LoginResponse,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
} from "@/types/auth";
import { UserRole } from "@/types/common";
import { ROLE_PERMISSIONS } from "@/lib/permissions/permissions";
import { ROLE_LANDING_ROUTES } from "@/lib/constants/routes";
import {
  ApiError,
  SESSION_STORAGE_KEY,
  apiFetch,
  getApiBaseUrl,
} from "@/lib/api/client";

/**
 * Authentication Service Interface
 * Defines standard contract for authentication adapters (Mock, FastAPI, OAuth2).
 */
export interface IAuthService {
  login(credentials: LoginRequest): Promise<LoginResponse>;
  logout(): Promise<void>;
  getCurrentSession(): Promise<AuthSession | null>;
  refreshSession(): Promise<AuthSession | null>;
  requestPasswordReset(request: ForgotPasswordRequest): Promise<ForgotPasswordResponse>;
}

/**
 * Preconfigured seed accounts preserved for quick-fill demo controls in Login UI.
 */
export const MOCK_AUTH_USERS: Record<string, { password: string; user: AuthUser }> = {
  "dealer@highwayfuels.com": {
    password: "password123",
    user: {
      id: "usr-dealer-01",
      fullName: "Vikramaditya Rao",
      email: "dealer@highwayfuels.com",
      phone: "+91 98765 43210",
      role: "DEALER_OWNER",
      plane: "WEB",
      status: "Active",
      stationId: "stn-01",
      stationName: "Highway Super Fuels",
      assignedStations: ["stn-01", "stn-02"],
      permissions: ROLE_PERMISSIONS.DEALER_OWNER,
      createdAt: "2026-01-15T08:00:00Z",
    },
  },
  "manager@highwayfuels.com": {
    password: "password123",
    user: {
      id: "usr-manager-01",
      fullName: "Rajesh Kumar",
      email: "manager@highwayfuels.com",
      phone: "+91 98480 12345",
      role: "STATION_MANAGER",
      plane: "WEB",
      status: "Active",
      stationId: "stn-01",
      stationName: "Highway Super Fuels",
      assignedStations: ["stn-01"],
      permissions: ROLE_PERMISSIONS.STATION_MANAGER,
      createdAt: "2026-02-01T09:30:00Z",
    },
  },
  "attendant@highwayfuels.com": {
    password: "password123",
    user: {
      id: "usr-attendant-01",
      fullName: "Ramesh Kannan",
      email: "attendant@highwayfuels.com",
      phone: "+91 91234 56789",
      role: "PUMP_OPERATOR",
      plane: "WEB",
      status: "Active",
      stationId: "stn-01",
      stationName: "Highway Super Fuels",
      assignedStations: ["stn-01"],
      permissions: ROLE_PERMISSIONS.PUMP_OPERATOR,
      createdAt: "2026-02-10T06:00:00Z",
    },
  },
  "admin@bunkos.com": {
    password: "password123",
    user: {
      id: "usr-admin-01",
      fullName: "Aditi Sharma",
      email: "admin@bunkos.com",
      phone: "+91 99999 88888",
      role: "SUPER_ADMIN",
      plane: "CONTROL",
      status: "Active",
      permissions: ROLE_PERMISSIONS.SUPER_ADMIN,
      createdAt: "2026-01-01T00:00:00Z",
    },
  },
};

function saveSession(session: AuthSession): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Fallback if sessionStorage is disabled
  }
}

function loadSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

function clearSession(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export class FastAPIAuthService implements IAuthService {
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const response = await apiFetch<LoginResponse>("/auth/login", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify(credentials),
    });

    const now = new Date().toISOString();
    const session: AuthSession = {
      user: response.user,
      tokens: response.tokens,
      isAuthenticated: true,
      createdAt: now,
      lastActiveAt: now,
    };
    saveSession(session);

    return {
      ...response,
      landingRoute: response.landingRoute || ROLE_LANDING_ROUTES[response.user.role] || "/",
    };
  }

  async logout(): Promise<void> {
    try {
      if (getApiBaseUrl()) {
        await apiFetch<{ success: boolean }>("/auth/logout", { method: "POST" });
      }
    } catch {
      // Clear local session regardless of network errors
    } finally {
      clearSession();
    }
  }

  async getCurrentSession(): Promise<AuthSession | null> {
    const stored = loadSession();
    if (!stored || !stored.tokens?.accessToken) {
      return null;
    }

    if (!getApiBaseUrl()) {
      return stored;
    }

    try {
      const freshUser = await apiFetch<AuthUser>("/auth/me");
      const updated: AuthSession = {
        ...stored,
        user: freshUser,
        isAuthenticated: true,
        lastActiveAt: new Date().toISOString(),
      };
      saveSession(updated);
      return updated;
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        clearSession();
        return null;
      }
      return stored;
    }
  }

  async refreshSession(): Promise<AuthSession | null> {
    const stored = loadSession();
    if (!stored?.tokens) return null;

    try {
      const res = await apiFetch<LoginResponse>("/auth/refresh", {
        method: "POST",
        body: JSON.stringify({ refreshToken: stored.tokens.refreshToken }),
      });
      const updated: AuthSession = {
        user: res.user,
        tokens: res.tokens,
        isAuthenticated: true,
        createdAt: stored.createdAt,
        lastActiveAt: new Date().toISOString(),
      };
      saveSession(updated);
      return updated;
    } catch {
      return this.getCurrentSession();
    }
  }

  async requestPasswordReset(request: ForgotPasswordRequest): Promise<ForgotPasswordResponse> {
    return apiFetch<ForgotPasswordResponse>("/auth/forgot-password", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify(request),
    });
  }

  getMockUserByRole(role: UserRole): AuthUser {
    const matched = Object.values(MOCK_AUTH_USERS).find((entry) => entry.user.role === role);
    if (matched) return matched.user;
    return MOCK_AUTH_USERS["dealer@highwayfuels.com"].user;
  }
}

export { FastAPIAuthService as MockAuthService };
export const authService: IAuthService & { getMockUserByRole: (role: UserRole) => AuthUser } =
  new FastAPIAuthService();
