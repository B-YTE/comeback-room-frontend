import { api } from '@/shared/api/axios';
import type { WatchingRoomListDto } from '@/features/room/types/roomApi';
import type { ApiResponse } from '@/types/api';
import { validatePage, type readRoomList } from './roomList';

export type WatchingRoomQuery = ReturnType<typeof readRoomList>['query'];

export const getWatchingRooms = async (query: WatchingRoomQuery, signal: AbortSignal) => {
  const { data } = await api.get<ApiResponse<WatchingRoomListDto>>('/api/v1/watching-rooms', {
    params: { ...query, keyword: query.keyword || undefined },
    signal,
  });
  return validatePage(data.data, query);
};
