import { getMyRoomPage, MY_ROOM_SOURCE } from '@/features/room/api/myRoomPage';
import { mapHistoryRoom } from '@/features/room/api/roomMapping';
import type { HistoryRoomDto } from '@/features/room/types/roomApi';
import type { ViewingListPage } from '@/features/room/types/viewingList';

export const getViewingList = async (
  artist: string,
  page: number,
  signal: AbortSignal,
): Promise<ViewingListPage> => {
  const data = await getMyRoomPage<HistoryRoomDto>('viewing-list', artist, page, signal);
  const items: ViewingListPage['items'] = data.rooms.map((room) => ({
    ...mapHistoryRoom(room),
    source: MY_ROOM_SOURCE,
  }));
  return { items, nextPage: data.hasNext ? data.page + 1 : null };
};
