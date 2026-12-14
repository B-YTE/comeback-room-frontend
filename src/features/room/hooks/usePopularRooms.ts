import { useQuery } from '@tanstack/react-query';
import { getPopularRooms } from '@/features/room/api/popularRooms';

export const usePopularRooms = () =>
  useQuery({
    queryKey: ['popular-rooms'],
    staleTime: 60_000,
    retry: false,
    queryFn: ({ signal }) => getPopularRooms(signal),
  });
