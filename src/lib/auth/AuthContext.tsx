"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AuthStatus,
  AuthUser,
  AuthState,
  AuthError,
  LoginRequest,
  LoginResponse,
} from "@/types/auth";
import { UserRole } from "@/types/common";
import { authService } from "./auth-service";
import { ROUTES } from "@/lib/constants/routes";

const AuthContext = React.createContext<AuthState | undefined>(undefined);

function AuthProviderInner({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [status, setStatus] = React.useState<AuthStatus>("authenticating");
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [error, setError] = React.useState<AuthError | null>(null);

  // Initialize session on mount
  React.useEffect(() => {
    let mounted = true;

    async function loadSession() {
      try {
        const session = await authService.getCurrentSession();
        if (!mounted) return;

        if (session && session.isAuthenticated && session.user) {
          setUser(session.user);
          setStatus("authenticated");
        } else {
          setUser(null);
          setStatus("unauthenticated");
        }
      } catch {
        if (!mounted) return;
        setStatus("unauthenticated");
        setUser(null);
      }
    }

    loadSession();

    return () => {
      mounted = false;
    };
  }, []);

  const clearError = React.useCallback(() => {
    setError(null);
  }, []);

  const login = React.useCallback(
    async (credentials: LoginRequest): Promise<LoginResponse> => {
      setStatus("authenticating");
      setError(null);

      try {
        const res = await authService.login(credentials);
        setUser(res.user);
        setStatus("authenticated");
        return res;
      } catch (err: unknown) {
        setStatus("error");
        const authErr: AuthError = {
          code: "INVALID_CREDENTIALS",
          message: err instanceof Error ? err.message : "Authentication failed.",
        };
        setError(authErr);
        throw authErr;
      }
    },
    []
  );

  const logout = React.useCallback(async () => {
    setStatus("logging_out");
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setStatus("unauthenticated");
      router.push(ROUTES.LOGIN);
    }
  }, [router]);

  const refreshSession = React.useCallback(async () => {
    try {
      const session = await authService.refreshSession();
      if (session) {
        setUser(session.user);
        setStatus("authenticated");
        return session;
      }
      return null;
    } catch {
      return null;
    }
  }, []);

  const switchMockUser = React.useCallback(
    async (newRole: UserRole) => {
      await logout();
      router.push(`${ROUTES.LOGIN}?role=${newRole}`);
    },
    [logout, router]
  );

  const contextValue = React.useMemo<AuthState>(
    () => ({
      status,
      isAuthenticated: status === "authenticated" && user !== null,
      isLoading: status === "authenticating" || status === "logging_out",
      user,
      role: user?.role || null,
      plane: user?.plane || null,
      error,
      login,
      logout,
      refreshSession,
      switchMockUser,
      clearError,
    }),
    [status, user, error, login, logout, refreshSession, switchMockUser, clearError]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function AuthProvider({
  children,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  initialRole,
}: {
  children: React.ReactNode;
  initialRole?: UserRole;
}) {
  const existing = React.useContext(AuthContext);
  // If already wrapped by an AuthProvider, don't create a second context
  if (existing) {
    return <>{children}</>;
  }

  return <AuthProviderInner>{children}</AuthProviderInner>;
}

export function useAuth(): AuthState {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
