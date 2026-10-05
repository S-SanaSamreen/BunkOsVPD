import {
  ManagedUser,
  UserFormData,
  UserFilter,
  UserSummaryMetrics,
} from "@/types/user";
import { mockManagedUsers } from "@/mocks/users/userMockData";

/**
 * Service contract for User Management operations within a Dealer / Owner organization.
 * Strictly decoupled from direct backend / FastAPI dependencies.
 */
export interface IUserService {
  getUsers(dealerId: string, filter?: UserFilter): Promise<ManagedUser[]>;
  getUserById(dealerId: string, userId: string): Promise<ManagedUser | null>;
  createUser(dealerId: string, data: UserFormData): Promise<ManagedUser>;
  updateUser(dealerId: string, userId: string, data: UserFormData): Promise<ManagedUser>;
  updateUserStatus(dealerId: string, userId: string, status: "Active" | "Inactive"): Promise<ManagedUser>;
  getUserSummary(dealerId: string): Promise<UserSummaryMetrics>;
}

/**
 * In-memory Mock implementation of IUserService.
 */
export class MockUserService implements IUserService {
  private users: ManagedUser[] = JSON.parse(JSON.stringify(mockManagedUsers));

  private delay(ms: number = 150): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async getUsers(dealerId: string, filter?: UserFilter): Promise<ManagedUser[]> {
    await this.delay();
    let result = this.users.filter((u) => u.dealerId === dealerId);

    if (filter?.role && filter.role !== "ALL") {
      result = result.filter((u) => u.role === filter.role);
    }

    if (filter?.status && filter.status !== "ALL") {
      result = result.filter((u) => u.status === filter.status);
    }

    if (filter?.stationId && filter.stationId !== "ALL") {
      // If filtering by station, matches if user has stationId in their assigned stationIds
      // or if user is DEALER_OWNER with org-wide access (empty stationIds means all stations)
      result = result.filter(
        (u) =>
          u.stationIds.includes(filter.stationId!) ||
          (u.role === "DEALER_OWNER" && u.stationIds.length === 0)
      );
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.phone.toLowerCase().includes(q)
      );
    }

    return JSON.parse(JSON.stringify(result));
  }

  async getUserById(dealerId: string, userId: string): Promise<ManagedUser | null> {
    await this.delay(100);
    const item = this.users.find((u) => u.dealerId === dealerId && u.id === userId);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async createUser(dealerId: string, data: UserFormData): Promise<ManagedUser> {
    await this.delay(200);

    // Validate name
    if (!data.name || !data.name.trim()) {
      throw new Error("Full name is required.");
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!data.email || !emailRegex.test(data.email.trim())) {
      throw new Error("A valid email address is required.");
    }

    // Validate phone
    if (!data.phone || data.phone.trim().length < 7) {
      throw new Error("A valid phone number is required.");
    }

    // Validate role
    const validRoles = ["DEALER_OWNER", "STATION_MANAGER", "PUMP_OPERATOR"];
    if (!validRoles.includes(data.role)) {
      throw new Error(`Invalid role "${data.role}". Only Web Plane operational roles are allowed.`);
    }

    // Validate station assignments
    if ((data.role === "STATION_MANAGER" || data.role === "PUMP_OPERATOR") && (!data.stationIds || data.stationIds.length === 0)) {
      throw new Error("At least one fuel station must be assigned for Station Managers and Pump Attendants.");
    }

    // Check duplicate email
    const duplicate = this.users.find(
      (u) =>
        u.dealerId === dealerId &&
        u.email.trim().toLowerCase() === data.email.trim().toLowerCase()
    );
    if (duplicate) {
      throw new Error(`Email "${data.email}" is already registered to an existing user in this organization.`);
    }

    const now = new Date().toISOString();
    const newUser: ManagedUser = {
      id: `usr-${String(Date.now()).slice(-5)}`,
      dealerId,
      name: data.name.trim(),
      fullName: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      phone: data.phone.trim(),
      role: data.role,
      status: data.status || "Active",
      stationIds: data.role === "DEALER_OWNER" ? (data.stationIds || []) : data.stationIds,
      createdAt: now,
      updatedAt: now,
    };

    this.users.unshift(newUser);
    return JSON.parse(JSON.stringify(newUser));
  }

  async updateUser(
    dealerId: string,
    userId: string,
    data: UserFormData
  ): Promise<ManagedUser> {
    await this.delay(200);

    const index = this.users.findIndex((u) => u.dealerId === dealerId && u.id === userId);
    if (index === -1) {
      throw new Error(`User with ID "${userId}" not found.`);
    }

    // Validate name
    if (!data.name || !data.name.trim()) {
      throw new Error("Full name is required.");
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!data.email || !emailRegex.test(data.email.trim())) {
      throw new Error("A valid email address is required.");
    }

    // Validate phone
    if (!data.phone || data.phone.trim().length < 7) {
      throw new Error("A valid phone number is required.");
    }

    // Validate station assignments
    if ((data.role === "STATION_MANAGER" || data.role === "PUMP_OPERATOR") && (!data.stationIds || data.stationIds.length === 0)) {
      throw new Error("At least one fuel station must be assigned for Station Managers and Pump Attendants.");
    }

    // Check email conflict
    const conflict = this.users.find(
      (u) =>
        u.dealerId === dealerId &&
        u.id !== userId &&
        u.email.trim().toLowerCase() === data.email.trim().toLowerCase()
    );
    if (conflict) {
      throw new Error(`Email "${data.email}" is already in use by another user in this organization.`);
    }

    const current = this.users[index];
    const updated: ManagedUser = {
      ...current,
      name: data.name.trim(),
      fullName: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      phone: data.phone.trim(),
      role: data.role,
      stationIds: data.role === "DEALER_OWNER" ? (data.stationIds || []) : data.stationIds,
      status: data.status || current.status,
      updatedAt: new Date().toISOString(),
    };

    this.users[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async updateUserStatus(
    dealerId: string,
    userId: string,
    status: "Active" | "Inactive"
  ): Promise<ManagedUser> {
    await this.delay(150);

    const index = this.users.findIndex((u) => u.dealerId === dealerId && u.id === userId);
    if (index === -1) {
      throw new Error(`User with ID "${userId}" not found.`);
    }

    const current = this.users[index];
    const updated: ManagedUser = {
      ...current,
      status,
      updatedAt: new Date().toISOString(),
    };

    this.users[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async getUserSummary(dealerId: string): Promise<UserSummaryMetrics> {
    await this.delay(50);
    const dealerUsers = this.users.filter((u) => u.dealerId === dealerId);
    const totalUsers = dealerUsers.length;
    const activeUsers = dealerUsers.filter((u) => u.status === "Active").length;
    const stationManagers = dealerUsers.filter((u) => u.role === "STATION_MANAGER").length;
    const pumpAttendants = dealerUsers.filter((u) => u.role === "PUMP_OPERATOR").length;

    return {
      totalUsers,
      activeUsers,
      stationManagers,
      pumpAttendants,
    };
  }
}

export const userService: IUserService = new MockUserService();
