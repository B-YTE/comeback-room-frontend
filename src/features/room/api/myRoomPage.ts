import { roomPageParams, PAGE_SIZE } from '@/features/room/roomTags';
import { api } from '@/shared/api/axios';
import { pendingApi } from '@/shared/api/pendingApi';
import type { ApiResponse } from '@/types/api';
import type { RoomPageDto } from '@/features/room/types/roomApi';

export const MY_ROOM_SOURCE =
  import.meta.env.VITE_ENABLE_MY_ROOMS_API === 'true' ? 'backend' : 'mock';

const endpoints = {
  'viewing-list': '/api/v1/members/me/watching-histories',
  'created-rooms': '/api/v1/members/me/watching-rooms',
};

export const getMyRoomPage = async <T extends { roomId: number; startAt: string }>(
  list: keyof typeof endpoints,
  tags: string[],
  page: number,
  signal: AbortSignal,
) => {
  const config = {
    params: roomPageParams(tags, page),
    signal,
  };
  const data =
    MY_ROOM_SOURCE === 'backend'
      ? (await api.get<ApiResponse<RoomPageDto<T>>>(endpoints[list], config)).data.data
      : await pendingApi<RoomPageDto<T>>(list, config);

  const expectedNext = page + 1 < data.totalPages;
  const outsideRange = page >= data.totalPages;
  if (
    data.page !== page ||
    data.size !== PAGE_SIZE ||
    !Number.isSafeInteger(data.totalPages) ||
    data.totalPages < 0 ||
    data.hasNext !== expectedNext ||
    !Array.isArray(data.rooms) ||
    data.rooms.length > PAGE_SIZE ||
    (data.rooms.length === 0) !== outsideRange ||
    data.rooms.some(
      (room) =>
        !Number.isSafeInteger(room.roomId) ||
        room.roomId <= 0 ||
        !Number.isFinite(Date.parse(room.startAt)),
    )
  ) {
    throw new Error('시청방 목록 응답이 올바르지 않습니다.');
  }
  return data;
};
