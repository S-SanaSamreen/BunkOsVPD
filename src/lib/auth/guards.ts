import { UserRole, AppPlane } from "@/types/common";
import { ROLES } from "@/lib/constants/roles";
import { ROUTES, ROLE_LANDING_ROUTES } from "@/lib/constants/routes";

const PUBLIC_ROUTES: string[] = [
  ROUTES.LOGIN,
  ROUTES.FORGOT_PASSWORD,
  ROUTES.UNAUTHORIZED,
  ROUTES.HOME,
];

/**
 * Checks if a given pathname is an unauthenticated/public route.
 */
export function isPublicRoute(pathname: string): boolean {
  if (PUBLIC_ROUTES.includes(pathname)) return true;
  return pathname.startsWith("/login") || pathname.startsWith("/forgot-password");
}

/**
 * Resolves the application plane (WEB vs CONTROL) required for a route.
 */
export function getRequiredPlaneForRoute(pathname: string): AppPlane | null {
  if (pathname.startsWith("/control")) {
    return "CONTROL";
  }
  if (
    pathname.startsWith("/dealer") ||
    pathname.startsWith("/manager") ||
    pathname.startsWith("/attendant")
  ) {
    return "WEB";
  }
  return null;
}

/**
 * Centralized rule-based authorization check.
 * Checks whether an authenticated role has permission to view the target route.
 *
 * NOTE: Frontend route authorization is for UX guidance only and is not a security boundary.
 * FastAPI backend middleware will enforce server-side access tokens and scopes.
 */
export function canRoleAccessRoute(role: UserRole, pathname: string): boolean {
  // Public routes accessible by any authenticated or unauthenticated user
  if (isPublicRoute(pathname)) {
    return true;
  }

  const roleMeta = ROLES[role];
  if (!roleMeta) return false;

  const requiredPlane = getRequiredPlaneForRoute(pathname);

  // Control plane routes require Control plane roles
  if (requiredPlane === "CONTROL") {
    return roleMeta.plane === "CONTROL";
  }

  // Web plane roles can only access their specific operational area
  if (pathname.startsWith("/dealer")) {
    return role === "DEALER_OWNER";
  }

  if (pathname.startsWith("/manager")) {
    return role === "STATION_MANAGER";
  }

  if (pathname.startsWith("/attendant")) {
    return role === "PUMP_OPERATOR";
  }

  // Default allow for shared root or general pages
  return true;
}

/**
 * Returns safe fallback route if user is authenticated but visits an unauthorized page.
 */
export function getSafeLandingRoute(role: UserRole): string {
  return ROLE_LANDING_ROUTES[role] || ROUTES.HOME;
}
