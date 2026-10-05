import { SystemNotification, NotificationFilter } from "@/types/notification";
import { mockNotifications } from "@/mocks/notifications";

export interface INotificationService {
  getNotifications(filter: NotificationFilter): Promise<SystemNotification[]>;
  getUnreadCount(stationId?: string): Promise<number>;
  markAsRead(notificationId: string): Promise<void>;
  markAllAsRead(stationId?: string): Promise<void>;
  getNotificationById(notificationId: string): Promise<SystemNotification | null>;
}

class MockNotificationServiceImpl implements INotificationService {
  private notifications: SystemNotification[] = [...mockNotifications];

  async getNotifications(filter: NotificationFilter): Promise<SystemNotification[]> {
    await new Promise(resolve => setTimeout(resolve, 300));

    return this.notifications.filter(n => {
      if (filter.stationId && filter.stationId !== "ALL" && n.stationId !== filter.stationId) return false;
      if (filter.status && filter.status !== "ALL" && n.status !== filter.status) return false;
      if (filter.severity && filter.severity !== "ALL" && n.severity !== filter.severity) return false;
      return true;
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getUnreadCount(stationId?: string): Promise<number> {
    await new Promise(resolve => setTimeout(resolve, 100));
    return this.notifications.filter(n => 
      n.status === "UNREAD" && (!stationId || stationId === "ALL" || n.stationId === stationId)
    ).length;
  }

  async markAsRead(notificationId: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 200));
    this.notifications = this.notifications.map(n => 
      n.id === notificationId ? { ...n, status: "READ", readAt: new Date().toISOString() } : n
    );
  }

  async markAllAsRead(stationId?: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 400));
    this.notifications = this.notifications.map(n => 
      (!stationId || stationId === "ALL" || n.stationId === stationId) && n.status === "UNREAD"
        ? { ...n, status: "READ", readAt: new Date().toISOString() } 
        : n
    );
  }

  async getNotificationById(notificationId: string): Promise<SystemNotification | null> {
    await new Promise(resolve => setTimeout(resolve, 100));
    return this.notifications.find(n => n.id === notificationId) || null;
  }
}

export const MockNotificationService = new MockNotificationServiceImpl();
