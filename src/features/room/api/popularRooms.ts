import { api } from '@/shared/api/axios';
import type { ApiResponse } from '@/types/api';
import type { PopularRoomDto } from '@/features/room/types/roomApi';

export const getPopularRooms = async (signal: AbortSignal) => {
  const { data } = await api.get<ApiResponse<{ rooms: PopularRoomDto[] }>>(
    '/api/v1/watching-rooms/popular',
    { signal },
  );
  if (!Array.isArray(data.data?.rooms)) throw new Error('인기 시청방 응답이 올바르지 않습니다.');
  return data.data.rooms;
};
