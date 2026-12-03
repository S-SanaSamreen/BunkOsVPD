import {
  ManagedUser,
  UserFormData,
  UserFilter,
  UserSummaryMetrics,
} from "@/types/user";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface IUserService {
  getUsers(dealerId: string, filter?: UserFilter): Promise<ManagedUser[]>;
  getUserById(dealerId: string, userId: string): Promise<ManagedUser | null>;
  createUser(dealerId: string, data: UserFormData): Promise<ManagedUser>;
  updateUser(dealerId: string, userId: string, data: UserFormData): Promise<ManagedUser>;
  updateUserStatus(dealerId: string, userId: string, status: "Active" | "Inactive"): Promise<ManagedUser>;
  getUserSummary(dealerId: string): Promise<UserSummaryMetrics>;
}

export class FastAPIUserService implements IUserService {
  async getUsers(_dealerId: string, filter?: UserFilter): Promise<ManagedUser[]> {
    return apiClient.get<ManagedUser[]>(
      `/users${buildQueryString({
        role: filter?.role,
        status: filter?.status,
        stationId: filter?.stationId,
        search: filter?.search,
      })}`
    );
  }

  async getUserById(dealerId: string, userId: string): Promise<ManagedUser | null> {
    const users = await this.getUsers(dealerId);
    return users.find((u) => u.id === userId) || null;
  }

  async createUser(_dealerId: string, data: UserFormData): Promise<ManagedUser> {
    return apiClient.post<ManagedUser>("/users", data);
  }

  async updateUser(
    _dealerId: string,
    userId: string,
    data: UserFormData
  ): Promise<ManagedUser> {
    return apiClient.put<ManagedUser>(`/users/${userId}`, data);
  }

  async updateUserStatus(
    _dealerId: string,
    userId: string,
    status: "Active" | "Inactive"
  ): Promise<ManagedUser> {
    return apiClient.patch<ManagedUser>(`/users/${userId}/status`, { status });
  }

  async getUserSummary(_dealerId: string): Promise<UserSummaryMetrics> {
    return apiClient.get<UserSummaryMetrics>("/users/summary");
  }
}

export const userService: IUserService = new FastAPIUserService();
export const MockUserService = FastAPIUserService;
