import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { getParticipants } from '@/features/room/api/roomEntry';

// Only joined members may call this, so wait for the socket. There is no list event,
// so the participant count is part of the key: each PARTICIPANT_COUNT_CHANGED refetches.
export const useRoomParticipants = (roomId: string, connected: boolean, count?: number) =>
  useQuery({
    queryKey: ['room-participants', roomId, count],
    queryFn: () => getParticipants({ id: roomId, source: 'backend' }),
    enabled: connected,
    placeholderData: keepPreviousData,
  });
