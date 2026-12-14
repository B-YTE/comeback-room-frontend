import { sortedRoomTags } from '@/features/room/roomTags';
import { MY_ROOM_SOURCE } from '@/features/room/api/myRoomPage';
import { useInfiniteQuery } from '@tanstack/react-query';

import { getViewingList } from '@/features/room/api/viewingList';

export const useViewingList = (tags: string[]) => {
  const sortedTags = sortedRoomTags(tags);
  return useInfiniteQuery({
    queryKey: ['viewing-list', MY_ROOM_SOURCE, sortedTags],
    queryFn: ({ pageParam, signal }) => getViewingList(sortedTags, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    gcTime: 0,
    retry: false,
  });
};
