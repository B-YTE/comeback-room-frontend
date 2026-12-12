import { MY_ROOM_SOURCE } from '@/features/room/api/myRoomPage';
import { useInfiniteQuery } from '@tanstack/react-query';

import { getViewingList } from '@/features/room/api/viewingList';

export const viewingListKey = (artist: string) => ['viewing-list', MY_ROOM_SOURCE, artist];

export const useViewingList = (artist: string) =>
  useInfiniteQuery({
    queryKey: viewingListKey(artist),
    queryFn: ({ pageParam, signal }) => getViewingList(artist, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    gcTime: 0,
    retry: false,
  });
