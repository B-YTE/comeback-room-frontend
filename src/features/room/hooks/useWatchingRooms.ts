import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { readRoomList } from '../api/roomList';
import { getWatchingRooms } from '../api/watchingRooms';

export const useWatchingRooms = () => {
  const [params] = useSearchParams();
  const { query } = readRoomList(params);
  return useQuery({
    queryKey: ['watching-rooms', query],
    queryFn: ({ signal }) => getWatchingRooms(query, signal),
    retry: false,
  });
};
