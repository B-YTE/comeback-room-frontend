import { isAxiosError } from 'axios';
import { api } from '@/shared/api/axios';
import { pendingApi } from '@/shared/api/pendingApi';
import { getErrorMessage } from '@/shared/api/getErrorMessage';
import { getMyRoomPage, MY_ROOM_SOURCE } from '@/features/room/api/myRoomPage';
import { mapCreatedRoom } from '@/features/room/api/roomMapping';
import type { CreatedRoomDto } from '@/features/room/types/roomApi';
import type { CreatedRoom } from '@/features/room/types/createdRooms';
import type { ApiResponse, ApiErrorResponse } from '@/types/api';

export const getCreatedRooms = async (artist: string, page: number, signal: AbortSignal) => {
  const data = await getMyRoomPage<CreatedRoomDto>('created-rooms', artist, page, signal);
  const rooms: CreatedRoom[] = data.rooms.map((room) => {
    if (!['LIVE', 'ENDED', 'SCHEDULED'].includes(room.status))
      throw new Error('지원하지 않는 시청방 상태입니다.');
    return { ...mapCreatedRoom(room), source: MY_ROOM_SOURCE };
  });
  return { ...data, rooms };
};

export const deleteCreatedRoom = async (room: CreatedRoom) => {
  if (room.source !== MY_ROOM_SOURCE || room.status !== 'scheduled' || room.deletable !== true) {
    throw new Error('삭제할 수 없는 시청방입니다.');
  }
  if (room.source === 'mock') return pendingApi<null>(`rooms/${room.id}`, { method: 'DELETE' });
  const { data } = await api.delete<ApiResponse<null>>(`/api/v1/watching-rooms/${room.id}`);
  if (data.code !== 'WATCHING_ROOM_DELETED' || data.status !== 200)
    throw new Error('삭제 결과를 확인할 수 없습니다.');
  return data.data;
};

export const getDeleteError = (error: unknown) => {
  if (isAxiosError<ApiErrorResponse>(error)) {
    switch (error.response?.data?.code) {
      case 'NOT_WATCHING_ROOM_HOST':
        return '방장만 시청방을 삭제할 수 있습니다.';
      case 'WATCHING_ROOM_NOT_DELETABLE':
        return '진행 예정인 시청방만 삭제할 수 있습니다.';
      case 'WATCHING_ROOM_NOT_FOUND':
        return '이미 삭제되었거나 존재하지 않는 시청방입니다.';
    }
  }
  return getErrorMessage(error);
};
