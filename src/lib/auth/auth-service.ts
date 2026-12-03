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
import { apiClient, SESSION_STORAGE_KEY } from "@/lib/api/client";

/**
 * Authentication Service Interface
 * Defines standard contract for authentication adapters (FastAPI, OAuth2).
 */
export interface IAuthService {
  login(credentials: LoginRequest): Promise<LoginResponse>;
  logout(): Promise<void>;
  getCurrentSession(): Promise<AuthSession | null>;
  refreshSession(): Promise<AuthSession | null>;
  requestPasswordReset(
    request: ForgotPasswordRequest
  ): Promise<ForgotPasswordResponse>;
}

/**
 * Demo account metadata preserved only for the login page quick-fill helper UI.
 * Real authentication is enforced by the FastAPI / Supabase Auth backend.
 */
export const MOCK_AUTH_USERS: Record<
  string,
  { password: string; user: AuthUser }
> = {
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
      assignedStations: ["stn-01", "stn-02", "stn-03", "stn-04"],
      permissions: ROLE_PERMISSIONS.DEALER_OWNER,
      createdAt: "2026-01-15T08:00:00Z",
    },
  },
  "manager@highwayfuels.com": {
    password: "password123",
    user: {
      id: "usr-mgr-01",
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
      id: "usr-op-01",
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

function saveSession(session: AuthSession | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

function readSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export class FastAPIAuthService implements IAuthService {
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const res = await apiClient.post<LoginResponse>(
      "/auth/login",
      credentials,
      { skipAuth: true }
    );

    const session: AuthSession = {
      user: res.user,
      tokens: res.tokens,
      isAuthenticated: true,
      createdAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
    };
    saveSession(session);
    return res;
  }

  async logout(): Promise<void> {
    try {
      await apiClient.post("/auth/logout");
    } catch {
      // Clear local session even if backend token already expired
    } finally {
      saveSession(null);
    }
  }

  async getCurrentSession(): Promise<AuthSession | null> {
    const stored = readSession();
    if (!stored?.tokens?.accessToken) {
      return null;
    }

    try {
      const serverSession = await apiClient.get<AuthSession>("/auth/me");
      const merged: AuthSession = {
        ...serverSession,
        tokens: stored.tokens,
        isAuthenticated: true,
      };
      saveSession(merged);
      return merged;
    } catch {
      saveSession(null);
      return null;
    }
  }

  async refreshSession(): Promise<AuthSession | null> {
    const stored = readSession();
    const refreshToken = stored?.tokens?.refreshToken;
    if (!refreshToken) return null;

    try {
      const refreshed = await apiClient.post<AuthSession>(
        "/auth/refresh",
        { refreshToken },
        { skipAuth: true }
      );
      saveSession(refreshed);
      return refreshed;
    } catch {
      saveSession(null);
      return null;
    }
  }

  async requestPasswordReset(
    request: ForgotPasswordRequest
  ): Promise<ForgotPasswordResponse> {
    return apiClient.post<ForgotPasswordResponse>(
      "/auth/forgot-password",
      request,
      { skipAuth: true }
    );
  }

  getMockUserByRole(role: UserRole): AuthUser {
    const matched = Object.values(MOCK_AUTH_USERS).find(
      (entry) => entry.user.role === role
    );
    if (matched) return matched.user;
    return MOCK_AUTH_USERS["dealer@highwayfuels.com"].user;
  }
}

export const authService: IAuthService & {
  getMockUserByRole: (role: UserRole) => AuthUser;
} = new FastAPIAuthService();
