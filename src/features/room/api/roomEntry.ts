import { api } from '@/shared/api/axios';
import { pendingApi } from '@/shared/api/pendingApi';
import type {
  JoinRoomDto,
  JoinRoomRequest,
  ParticipantDto,
  RoomDetailDto,
  SubscriptionDto,
} from '@/features/room/types/roomApi';
import type { RoomEntryTarget } from '@/features/room/types/roomEntry';
import type { ApiResponse } from '@/types/api';

const requestRoom = async <T>(
  { id, source }: RoomEntryTarget,
  suffix = '',
  method: 'GET' | 'POST' | 'DELETE' = 'GET',
  data?: JoinRoomRequest,
): Promise<T> => {
  const path = `${encodeURIComponent(id)}${suffix}`;
  if (source === 'mock') return pendingApi<T>(`rooms/${path}`, { method, data });

  const response = await api.request<ApiResponse<T>>({
    url: `/api/v1/watching-rooms/${path}`,
    method,
    data,
  });
  return response.data.data;
};

export const getRoomDetail = async (room: RoomEntryTarget) => {
  const detail = await requestRoom<RoomDetailDto>(room);
  if (
    String(detail.roomId) !== room.id ||
    !['SCHEDULED', 'LIVE', 'ENDED'].includes(detail.status)
  ) {
    throw new Error('삭제되었거나 확인할 수 없는 시청방입니다.');
  }
  return detail;
};
export const getSubscription = (room: RoomEntryTarget) =>
  requestRoom<SubscriptionDto>(room, '/notification-subscription');
export const subscribeRoom = (room: RoomEntryTarget) =>
  requestRoom<SubscriptionDto>(room, '/notification-subscription', 'POST');
export const joinRoom = async (room: RoomEntryTarget, data: JoinRoomRequest) => {
  const result = await requestRoom<JoinRoomDto>(room, '/participants', 'POST', data);
  if (
    String(result.roomId) !== room.id ||
    !result.ticket ||
    !result.tabId ||
    !['LIVE', 'SCHEDULED'].includes(result.status)
  )
    throw new Error('시청방 참가 정보를 확인할 수 없습니다.');
  return result;
};
export const getParticipants = async (room: RoomEntryTarget) =>
  (await requestRoom<{ participants: ParticipantDto[] }>(room, '/participants')).participants;
export const leaveRoom = (room: RoomEntryTarget, tabId: string) =>
  requestRoom<null>(room, `/participants?tabId=${encodeURIComponent(tabId)}`, 'DELETE');
