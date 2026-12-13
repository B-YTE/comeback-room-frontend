import { Navigate } from 'react-router-dom';

import { WatchingRoomContent } from '@/features/room/components/WatchingRoomContent';
import { useAuthStore } from '@/stores/useAuthStore';

export const RoomPage = () => {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);

  // 참가 API가 토큰을 요구하므로, 비로그인이면 '인증이 필요합니다' 화면 대신 로그인으로 보낸다
  return isLoggedIn ? <WatchingRoomContent /> : <Navigate to="/login" replace />;
};
