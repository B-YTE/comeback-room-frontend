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

export const getRoomDetail = (room: RoomEntryTarget) => requestRoom<RoomDetailDto>(room);
export const getSubscription = (room: RoomEntryTarget) =>
  requestRoom<SubscriptionDto>(room, '/notification-subscription');
export const subscribeRoom = (room: RoomEntryTarget) =>
  requestRoom<SubscriptionDto>(room, '/notification-subscription', 'POST');
export const joinRoom = (room: RoomEntryTarget, data: JoinRoomRequest) =>
  requestRoom<JoinRoomDto>(room, '/participants', 'POST', data);
export const getParticipants = async (room: RoomEntryTarget) =>
  (await requestRoom<{ participants: ParticipantDto[] }>(room, '/participants')).participants;
export const leaveRoom = (room: RoomEntryTarget, tabId: string) =>
  requestRoom<null>(room, `/participants?tabId=${encodeURIComponent(tabId)}`, 'DELETE');
