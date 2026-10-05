import { BunkOSStatus, UserRole, WebRole } from "./common";

/**
 * Base User Profile interface used by sessions and profile widgets.
 */
export interface UserProfile {
  id: string;
  fullName: string;
  name?: string;
  email: string;
  phone?: string;
  role: UserRole;
  status: BunkOSStatus;
  stationId?: string;
  stationName?: string;
  stationIds?: string[];
  avatarUrl?: string;
  lastActiveAt?: string;
  createdAt: string;
}

/**
 * Domain entity for a User managed by a Dealer / Owner.
 * Restricted to BunkOS Web Plane operational roles.
 */
export interface ManagedUser {
  id: string;
  dealerId: string;
  name: string;
  fullName?: string;
  email: string;
  phone: string;
  role: WebRole;
  status: "Active" | "Inactive";
  stationIds: string[];
  stationNames?: string[];
  createdAt: string;
  updatedAt: string;
  lastActiveAt?: string;
  avatarUrl?: string;
}

/**
 * Payload data for creating or updating a user record.
 */
export interface UserFormData {
  name: string;
  email: string;
  phone: string;
  role: WebRole;
  stationIds: string[];
  status: "Active" | "Inactive";
}

/**
 * Filter parameters for user management queries.
 */
export interface UserFilter {
  role?: WebRole | "ALL";
  status?: "Active" | "Inactive" | "ALL";
  stationId?: string | "ALL";
  search?: string;
}

/**
 * Aggregated metric counters for the dealer's user overview.
 */
export interface UserSummaryMetrics {
  totalUsers: number;
  activeUsers: number;
  stationManagers: number;
  pumpAttendants: number;
}

/**
 * Sorting options for user table.
 */
export type UserSortField = "name" | "role" | "status" | "createdAt" | "updatedAt";
export type SortDirection = "asc" | "desc";
