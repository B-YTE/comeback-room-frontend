import { sortedRoomTags } from '@/features/room/roomTags';
import { MY_ROOM_SOURCE } from '@/features/room/api/myRoomPage';
import { useQuery } from '@tanstack/react-query';
import { getCreatedRooms } from '@/features/room/api/createdRooms';

export const useCreatedRooms = (tags: string[], page: number) => {
  const sortedTags = sortedRoomTags(tags);
  return useQuery({
    queryKey: ['created-rooms', MY_ROOM_SOURCE, sortedTags, page],
    queryFn: ({ signal }) => getCreatedRooms(sortedTags, page, signal),
    gcTime: 0,
    retry: false,
  });
};
