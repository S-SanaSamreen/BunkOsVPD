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
 * Preconfigured mock users representing all BunkOS Web Plane and Control Plane roles.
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

const SESSION_STORAGE_KEY = "bunkos_session_state";

/**
 * Development & Testing Mock Authentication Adapter
 * Simulates async network delay and session retention.
 * Easily replaceable with FastAPIAuthService when backend is ready.
 */
export class MockAuthService implements IAuthService {
  private simulateDelay(ms: number = 300): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async login(credentials: LoginRequest): Promise<LoginResponse> {
    await this.simulateDelay(400);

    const identifier = credentials.identifier.toLowerCase().trim();
    const matched = Object.entries(MOCK_AUTH_USERS).find(
      ([email]) => email === identifier || email.startsWith(identifier)
    );

    if (!matched) {
      throw new Error("Invalid username or password. Please check your credentials.");
    }

    const [, account] = matched;

    if (credentials.password !== account.password && credentials.password !== "password123") {
      throw new Error("Invalid username or password. Please check your credentials.");
    }

    if (account.user.status !== "Active") {
      throw new Error("Account is currently inactive. Contact your Station Dealer or Administrator.");
    }

    const session: AuthSession = {
      user: account.user,
      tokens: {
        accessToken: `mock_jwt_${account.user.id}_${Date.now()}`,
        refreshToken: `mock_refresh_${account.user.id}`,
        tokenType: "Bearer",
        expiresIn: 3600,
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      },
      isAuthenticated: true,
      createdAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
    };

    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      } catch {
        // Fallback if sessionStorage is disabled
      }
    }

    return {
      user: session.user,
      tokens: session.tokens,
      landingRoute: ROLE_LANDING_ROUTES[session.user.role] || "/",
      message: `Welcome back, ${session.user.fullName}!`,
    };
  }

  async logout(): Promise<void> {
    await this.simulateDelay(150);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  }

  async getCurrentSession(): Promise<AuthSession | null> {
    await this.simulateDelay(100);
    if (typeof window !== "undefined") {
      try {
        const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
        if (stored) {
          return JSON.parse(stored) as AuthSession;
        }
      } catch {
        return null;
      }
    }

    // No session found in storage -> unauthenticated
    return null;
  }

  async refreshSession(): Promise<AuthSession | null> {
    await this.simulateDelay(200);
    return this.getCurrentSession();
  }

  async requestPasswordReset(request: ForgotPasswordRequest): Promise<ForgotPasswordResponse> {
    await this.simulateDelay(500);
    const email = request.email.toLowerCase().trim();

    if (!email || !email.includes("@")) {
      throw new Error("Please provide a valid email address.");
    }

    return {
      success: true,
      message: `If an active BunkOS account exists for ${email}, a password reset verification link has been sent.`,
    };
  }

  getMockUserByRole(role: UserRole): AuthUser {
    const matched = Object.values(MOCK_AUTH_USERS).find((entry) => entry.user.role === role);
    if (matched) return matched.user;
    return MOCK_AUTH_USERS["dealer@highwayfuels.com"].user;
  }
}

export const authService: IAuthService & { getMockUserByRole: (role: UserRole) => AuthUser } = new MockAuthService();
