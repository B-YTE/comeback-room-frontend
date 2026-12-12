import { Outlet, useNavigate } from 'react-router-dom';

import { useLogoutAction } from '@/features/auth/hooks/useLogoutAction';
import { LogoutContext } from '@/shared/hooks/useLogout';
import { NotificationPanel } from '@/features/notification/components/NotificationPanel';
import { useNotifications } from '@/features/notification/hooks/useNotifications';
import { Navbar } from '@/shared/ui/Navbar';
import { useAuthStore } from '@/stores/useAuthStore';

// 로그인 유저 정보(닉네임, 프로필 이미지)는 인증 방식이 확정되면 스토어에서 받아 넘긴다.
const GUEST_NICKNAME = '사용자';
const NOTIFICATION_PANEL_ID = 'notification-panel';

export const AppLayout = () => {
  const navigate = useNavigate();
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const logout = useLogoutAction();
  const notifications = useNotifications();

  return (
    <LogoutContext.Provider value={logout}>
      <div className="flex min-h-screen flex-col">
        <Navbar
          user={isLoggedIn ? { nickname: GUEST_NICKNAME } : null}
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
