import { useQueryClient } from '@tanstack/react-query';
import { readRoomList } from '@/features/room/api/roomList';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

import { useLogoutAction } from '@/features/auth/hooks/useLogoutAction';
import { LogoutContext } from '@/shared/hooks/useLogout';
import { NotificationPanel } from '@/features/notification/components/NotificationPanel';
import { useNotifications } from '@/features/notification/hooks/useNotifications';
import { useNotificationSSE } from '@/features/notification/hooks/useNotificationSSE';
import { Navbar } from '@/shared/ui/Navbar';
import { useAuthStore } from '@/stores/useAuthStore';
import { useProfileQuery } from '@/features/mypage/hooks/useProfile';

const NOTIFICATION_PANEL_ID = 'notification-panel';

export const AppLayout = () => {
  const navigate = useNavigate();
  const client = useQueryClient();
  const location = useLocation();
  const searchRooms = (keyword: string) => {
    const params = new URLSearchParams({ keyword });
    // 같은 조건으로 다시 제출해도 활성 목록을 갱신한다.
    void client.invalidateQueries({
      queryKey: ['watching-rooms', readRoomList(params).query],
      exact: true,
    });
    const target = '/?' + params.toString();
    if (location.pathname + location.search !== target) navigate(target);
  };
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const profile = useProfileQuery();
  const logout = useLogoutAction();
  const notifications = useNotifications();
  useNotificationSSE(logout.expire, logout.isPending);

  return (
    <LogoutContext.Provider value={logout}>
      <div className="flex min-h-screen flex-col">
        <Navbar
          user={isLoggedIn ? (profile.data ?? { nickname: '' }) : null}
          onSearch={searchRooms}
          notificationPanelId={NOTIFICATION_PANEL_ID}
          hasUnreadNotification={(notifications.data?.pages[0]?.unreadCount ?? 0) > 0}
        />
        {isLoggedIn && <NotificationPanel id={NOTIFICATION_PANEL_ID} />}
        <main className="mx-auto flex w-full max-w-480 flex-1 flex-col px-16">
          <Outlet />
        </main>
      </div>
    </LogoutContext.Provider>
  );
};
