import { SystemNotification, NotificationFilter } from "@/types/notification";
import { ApiError, apiFetch } from "@/lib/api/client";

export interface INotificationService {
  getNotifications(filter: NotificationFilter): Promise<SystemNotification[]>;
  getUnreadCount(stationId?: string): Promise<number>;
  markAsRead(notificationId: string): Promise<void>;
  markAllAsRead(stationId?: string): Promise<void>;
  getNotificationById(notificationId: string): Promise<SystemNotification | null>;
}

class ApiNotificationService implements INotificationService {
  async getNotifications(filter: NotificationFilter): Promise<SystemNotification[]> {
    const params = new URLSearchParams();
    if (filter.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    if (filter.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter.severity && filter.severity !== "ALL") params.set("severity", filter.severity);
    const qs = params.toString();
    return apiFetch<SystemNotification[]>(`/notifications${qs ? `?${qs}` : ""}`);
  }

  async getUnreadCount(stationId?: string): Promise<number> {
    const params = new URLSearchParams();
    if (stationId && stationId !== "ALL") params.set("stationId", stationId);
    const qs = params.toString();
    const res = await apiFetch<{ unreadCount: number }>(
      `/notifications/unread-count${qs ? `?${qs}` : ""}`
    );
    return res.unreadCount;
  }

  async markAsRead(notificationId: string): Promise<void> {
    await apiFetch<{ success: boolean }>(
      `/notifications/${encodeURIComponent(notificationId)}/read`,
      { method: "PATCH" }
    );
  }

  async markAllAsRead(stationId?: string): Promise<void> {
    const params = new URLSearchParams();
    if (stationId && stationId !== "ALL") params.set("stationId", stationId);
    const qs = params.toString();
    await apiFetch<{ success: boolean }>(
      `/notifications/read-all${qs ? `?${qs}` : ""}`,
      { method: "PATCH" }
    );
  }

  async getNotificationById(notificationId: string): Promise<SystemNotification | null> {
    try {
      return await apiFetch<SystemNotification>(
        `/notifications/${encodeURIComponent(notificationId)}`
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }
}

export const MockNotificationService = new ApiNotificationService();
