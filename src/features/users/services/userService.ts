import {
  ManagedUser,
  UserFormData,
  UserFilter,
  UserSummaryMetrics,
} from "@/types/user";
import { ApiError, apiFetch } from "@/lib/api/client";

/**
 * Service contract for User Management operations within a Dealer / Owner organization.
 */
export interface IUserService {
  getUsers(dealerId: string, filter?: UserFilter): Promise<ManagedUser[]>;
  getUserById(dealerId: string, userId: string): Promise<ManagedUser | null>;
  createUser(dealerId: string, data: UserFormData): Promise<ManagedUser>;
  updateUser(dealerId: string, userId: string, data: UserFormData): Promise<ManagedUser>;
  updateUserStatus(dealerId: string, userId: string, status: "Active" | "Inactive"): Promise<ManagedUser>;
  getUserSummary(dealerId: string): Promise<UserSummaryMetrics>;
}

export class ApiUserService implements IUserService {
  async getUsers(dealerId: string, filter?: UserFilter): Promise<ManagedUser[]> {
    const params = new URLSearchParams();
    if (dealerId) params.set("dealerId", dealerId);
    if (filter?.role && filter.role !== "ALL") params.set("role", filter.role);
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    if (filter?.search && filter.search.trim()) params.set("search", filter.search.trim());
    return apiFetch<ManagedUser[]>(`/users?${params.toString()}`);
  }

  async getUserById(dealerId: string, userId: string): Promise<ManagedUser | null> {
    try {
      const params = new URLSearchParams({ dealerId });
      return await apiFetch<ManagedUser>(`/users/${encodeURIComponent(userId)}?${params.toString()}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        return null;
      }
      throw err;
    }
  }

  async createUser(dealerId: string, data: UserFormData): Promise<ManagedUser> {
    return apiFetch<ManagedUser>("/users", {
      method: "POST",
      body: JSON.stringify({ ...data, dealerId }),
    });
  }

  async updateUser(
    dealerId: string,
    userId: string,
    data: UserFormData
  ): Promise<ManagedUser> {
    const params = new URLSearchParams({ dealerId });
    return apiFetch<ManagedUser>(`/users/${encodeURIComponent(userId)}?${params.toString()}`, {
      method: "PUT",
      body: JSON.stringify({ ...data, dealerId }),
    });
  }

  async updateUserStatus(
    dealerId: string,
    userId: string,
    status: "Active" | "Inactive"
  ): Promise<ManagedUser> {
    const params = new URLSearchParams({ dealerId });
    return apiFetch<ManagedUser>(`/users/${encodeURIComponent(userId)}/status?${params.toString()}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  }

  async getUserSummary(dealerId: string): Promise<UserSummaryMetrics> {
    const params = new URLSearchParams({ dealerId });
    return apiFetch<UserSummaryMetrics>(`/users/summary?${params.toString()}`);
  }
}

export { ApiUserService as MockUserService };
export const userService: IUserService = new ApiUserService();
