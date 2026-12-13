import { queryOptions } from '@tanstack/react-query';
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
  signal?: AbortSignal,
): Promise<T> => {
  const path = `${encodeURIComponent(id)}${suffix}`;
  if (source === 'mock') return pendingApi<T>(`rooms/${path}`, { method, data, signal });

  const response = await api.request<ApiResponse<T>>({
    url: `/api/v1/watching-rooms/${path}`,
    method,
    timeout: method === 'DELETE' ? 2000 : undefined,
    data,
    signal,
  });
  return response.data.data;
};

export const getRoomDetail = async (room: RoomEntryTarget, signal?: AbortSignal) => {
  const sent = performance.now();
  const detail = await requestRoom<RoomDetailDto>(room, '', 'GET', undefined, signal);
  if (
    !detail ||
    !Number.isSafeInteger(detail.roomId) ||
    typeof detail.title !== 'string' ||
    !detail.title.trim() ||
    typeof detail.host?.nickname !== 'string' ||
    (detail.tags != null &&
      (!Array.isArray(detail.tags) || detail.tags.some((t) => typeof t !== 'string'))) ||
    String(detail.roomId) !== room.id ||
    !['SCHEDULED', 'LIVE', 'ENDED'].includes(detail.status)
  ) {
    throw new Error('삭제되었거나 확인할 수 없는 시청방입니다.');
  }
  // HTTP 왕복 시간의 중간을 서버 표본 시점으로 추정한다.
  return { ...detail, sampledAt: (sent + performance.now()) / 2 };
};
// 입장, 재연결, 탭 복귀, 상태 전환 시점에만 명시적으로 조회한다. 방장 전용 정보는 조회가 끝나면 캐시에 남기지 않는다.
export const roomDetailOptions = (room: RoomEntryTarget, sessionId: number) =>
  queryOptions({
    queryKey: ['room-detail', sessionId, room.source, room.id],
    queryFn: ({ signal }) => getRoomDetail(room, signal),
    gcTime: 0,
    staleTime: 0,
    retry: false,
  });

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
export const getParticipants = async (room: RoomEntryTarget, signal?: AbortSignal) =>
  (
    await requestRoom<{ participants: ParticipantDto[] }>(
      room,
      '/participants',
      'GET',
      undefined,
      signal,
    )
  ).participants;
export const leaveRoom = (room: RoomEntryTarget, tabId: string) =>
  requestRoom<null>(room, `/participants?tabId=${encodeURIComponent(tabId)}`, 'DELETE');
