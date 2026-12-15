import { useInfiniteQuery } from '@tanstack/react-query';

import { getNotifications } from '@/features/notification/api/notifications';
import { useAuthStore } from '@/stores/useAuthStore';

export const notificationsKey = (sessionId: number) => ['notifications', sessionId] as const;

// 상단바(읽지 않은 알림 표시)와 알림 패널이 같은 캐시를 쓴다.
export const useNotifications = () => {
  const sessionId = useAuthStore((state) => state.sessionId);
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  return useInfiniteQuery({
    queryKey: notificationsKey(sessionId),
    gcTime: 0,
    queryFn: ({ pageParam, signal }) => getNotifications(pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.page + 1 : undefined),
    enabled: isLoggedIn,
  });
};
