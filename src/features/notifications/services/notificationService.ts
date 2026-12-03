import { SystemNotification, NotificationFilter } from "@/types/notification";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface INotificationService {
  getNotifications(filter: NotificationFilter): Promise<SystemNotification[]>;
  getUnreadCount(stationId?: string): Promise<number>;
  markAsRead(notificationId: string): Promise<void>;
  markAllAsRead(stationId?: string): Promise<void>;
  getNotificationById(notificationId: string): Promise<SystemNotification | null>;
}

class FastAPINotificationService implements INotificationService {
  async getNotifications(filter: NotificationFilter): Promise<SystemNotification[]> {
    return apiClient.get<SystemNotification[]>(
      `/notifications${buildQueryString({
        stationId: filter.stationId,
        status: filter.status,
        severity: filter.severity,
      })}`
    );
  }

  async getUnreadCount(stationId?: string): Promise<number> {
    const res = await apiClient.get<{ count: number }>(
      `/notifications/unread-count${buildQueryString({ stationId })}`
    );
    return res.count;
  }

  async markAsRead(notificationId: string): Promise<void> {
    await apiClient.patch(`/notifications/${notificationId}/read`);
  }

  async markAllAsRead(stationId?: string): Promise<void> {
    await apiClient.patch(`/notifications/read-all${buildQueryString({ stationId })}`);
  }

  async getNotificationById(notificationId: string): Promise<SystemNotification | null> {
    try {
      return await apiClient.get<SystemNotification>(`/notifications/${notificationId}`);
    } catch {
      return null;
    }
  }
}

export const MockNotificationService: INotificationService =
  new FastAPINotificationService();
