import { useMutation, useQueryClient } from '@tanstack/react-query';

import { readAllNotifications, readNotification } from '@/features/notification/api/notifications';
import { notificationsKey } from '@/features/notification/hooks/useNotifications';
import { useAuthStore } from '@/stores/useAuthStore';

// 읽음 처리 후 목록을 다시 받아 읽음 표시와 unreadCount를 서버 값에 맞춘다.
export const useReadNotifications = () => {
  const sessionId = useAuthStore((state) => state.sessionId);
  const client = useQueryClient();
  const onSettled = () => client.invalidateQueries({ queryKey: notificationsKey(sessionId) });
  return {
    readOne: useMutation({ mutationFn: readNotification, onSettled }),
    readAll: useMutation({ mutationFn: readAllNotifications, onSettled }),
  };
};
