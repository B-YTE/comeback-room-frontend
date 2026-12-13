import { Navigate, useParams } from 'react-router-dom';

import { RoomEntryContent } from '@/features/room/components/RoomEntryContent';
import { useAuthStore } from '@/stores/useAuthStore';

export const RoomPage = () => {
  const { roomId = '' } = useParams();
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const sessionId = useAuthStore((state) => state.sessionId);
  if (!isLoggedIn) return <Navigate to="/login" replace />;
  if (!/^[1-9]\d*$/.test(roomId) || !Number.isSafeInteger(Number(roomId)))
    return <p role="alert">올바르지 않은 시청방입니다.</p>;
  return <RoomEntryContent key={`${sessionId}:${roomId}`} roomId={roomId} />;
};
