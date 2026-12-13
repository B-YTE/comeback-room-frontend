import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/stores/useAuthStore';
import { getParticipants } from '@/features/room/api/roomEntry';

// Only joined members may call this, so wait for the socket. There is no list event,
// so the participant count is part of the key: each PARTICIPANT_COUNT_CHANGED refetches.
export const useRoomParticipants = (roomId: string, connected: boolean, count?: number) => {
  const sessionId = useAuthStore((state) => state.sessionId);
  return useQuery({
    queryKey: ['room-participants', sessionId, roomId, count],
    queryFn: ({ signal }) => getParticipants({ id: roomId, source: 'backend' }, signal),
    enabled: connected,
    gcTime: 0,
    retry: false,
  });
};
