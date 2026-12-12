import { api } from '@/shared/api/axios';
import type { WatchingRoomListDto } from '@/features/room/types/roomApi';
import type { ApiResponse } from '@/types/api';

export interface WatchingRoomQuery {
  sort: 'LATEST' | 'PARTICIPANT' | 'START';
  status: 'ALL' | 'LIVE' | 'SCHEDULED';
  visibility: 'ALL' | 'PUBLIC' | 'PRIVATE';
  keyword: string;
}

export const DEFAULT_WATCHING_ROOM_QUERY: WatchingRoomQuery = {
  sort: 'LATEST',
  status: 'ALL',
  visibility: 'ALL',
  keyword: '',
};

// shortcut: 첫 페이지(기본 50개)만 불러온다, 방이 50개를 넘기 시작하면 hasNext로 더 불러오기 추가
export const getWatchingRooms = async (query: WatchingRoomQuery, signal: AbortSignal) => {
  // 명세: keyword는 1~50자, 비어 있으면 보내지 않는다
  const keyword = query.keyword.trim().slice(0, 50) || undefined;
  const { data } = await api.get<ApiResponse<WatchingRoomListDto>>('/api/v1/watching-rooms', {
    params: { ...query, keyword },
    signal,
  });
  if (!Array.isArray(data.data?.rooms)) throw new Error('시청방 목록 응답이 올바르지 않습니다.');
  return data.data;
};
