import { useInfiniteQuery } from '@tanstack/react-query';

import { getNotifications } from '@/features/notification/api/notifications';
import { useAuthStore } from '@/stores/useAuthStore';

export const NOTIFICATIONS_KEY = ['notifications'];

// 상단바(읽지 않은 알림 표시)와 알림 패널이 같은 캐시를 쓴다.
export const useNotifications = () => {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  return useInfiniteQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: ({ pageParam, signal }) => getNotifications(pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.page + 1 : undefined),
    enabled: isLoggedIn,
  });
};
