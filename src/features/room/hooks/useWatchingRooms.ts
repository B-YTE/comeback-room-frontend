import { useQuery } from '@tanstack/react-query';
import {
  DEFAULT_WATCHING_ROOM_QUERY,
  getWatchingRooms,
  type WatchingRoomQuery,
} from '@/features/room/api/watchingRooms';

export const useWatchingRooms = (query: WatchingRoomQuery = DEFAULT_WATCHING_ROOM_QUERY) =>
  useQuery({
    queryKey: ['watching-rooms', query],
    queryFn: ({ signal }) => getWatchingRooms(query, signal),
  });
