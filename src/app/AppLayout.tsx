import { Outlet, useNavigate } from 'react-router-dom';

import { useLogoutAction } from '@/features/auth/hooks/useLogoutAction';
import { LogoutContext } from '@/shared/hooks/useLogout';
import { NotificationPanel } from '@/features/notification/components/NotificationPanel';
import { useNotifications } from '@/features/notification/hooks/useNotifications';
import { Navbar } from '@/shared/ui/Navbar';
import { useAuthStore } from '@/stores/useAuthStore';
import { useProfileQuery } from '@/features/mypage/hooks/useProfile';

const NOTIFICATION_PANEL_ID = 'notification-panel';

export const AppLayout = () => {
  const navigate = useNavigate();
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const profile = useProfileQuery();
  const logout = useLogoutAction();
  const notifications = useNotifications();

  return (
    <LogoutContext.Provider value={logout}>
      <div className="flex min-h-screen flex-col">
        <Navbar
          user={isLoggedIn ? (profile.data ?? { nickname: '' }) : null}
          onSearch={(keyword) => navigate(`/?keyword=${encodeURIComponent(keyword)}`)}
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
