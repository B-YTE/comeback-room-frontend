import { useQuery } from '@tanstack/react-query';
import { getPopularRooms } from '@/features/room/api/popularRooms';

export const usePopularRooms = () =>
  useQuery({
    queryKey: ['popular-rooms'],
    queryFn: ({ signal }) => getPopularRooms(signal),
  });
