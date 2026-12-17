import axiosInstance from "@/shared/services/apiClient";
import API_PATHS from "@/shared/services/apiEndpoints";
import type { NotificationItem } from "@/features/notifications/types/notification";

export const notificationService = {
  async list(unreadOnly = false): Promise<NotificationItem[]> {
    const { data } = await axiosInstance.get<NotificationItem[]>(API_PATHS.NOTIFICATIONS.BASE, {
      params: unreadOnly ? { unread: 1 } : undefined,
    });
    return data;
  },
  async unreadCount(): Promise<number> {
    const { data } = await axiosInstance.get<{ count: number }>(API_PATHS.NOTIFICATIONS.UNREAD_COUNT);
    return data.count;
  },
  async markRead(notificationId: string): Promise<NotificationItem> {
    const { data } = await axiosInstance.post<NotificationItem>(
      `${API_PATHS.NOTIFICATIONS.BASE}${notificationId}/read/`,
    );
    return data;
  },
  async markAllRead(): Promise<number> {
    const { data } = await axiosInstance.post<{ updated: number }>(API_PATHS.NOTIFICATIONS.READ_ALL);
    return data.updated;
  },
};
