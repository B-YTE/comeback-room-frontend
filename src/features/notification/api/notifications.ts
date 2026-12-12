import type { NotificationPage } from '@/features/notification/types/notification';
import { api } from '@/shared/api/axios';
import type { ApiResponse } from '@/types/api';

export const getNotifications = async (page: number, signal: AbortSignal) =>
  (
    await api.get<ApiResponse<NotificationPage>>('/api/v1/notifications', {
      params: { page },
      signal,
    })
  ).data.data;

export const readNotification = (notificationId: number) =>
  api.patch(`/api/v1/notifications/${notificationId}/read`);

export const readAllNotifications = () => api.patch('/api/v1/notifications/read-all');
