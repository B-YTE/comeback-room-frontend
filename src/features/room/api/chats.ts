import { readAfterRoomStart } from '@/features/room/api/readAfterRoomStart';
import { api } from '@/shared/api/axios';
import type { ApiResponse } from '@/types/api';

import type { ChatListParams, ChatListResponse } from '@/features/room/types/chat';

export const getChats = async (
  roomId: number,
  params: ChatListParams = {},
  signal?: AbortSignal,
): Promise<ChatListResponse> => {
  const { data } = await readAfterRoomStart(
    () =>
      api.get<ApiResponse<ChatListResponse>>(`/api/v1/watching-rooms/${roomId}/chats`, {
        params: {
          cursor: params.cursor,
          size: params.size ?? 30,
        },
        signal,
      }),
    'WATCHING_ROOM_NOT_JOINED',
    signal,
  );

  const page = data.data;
  if (
    !Array.isArray(page?.messages) ||
    typeof page.hasNext !== 'boolean' ||
    (page.hasNext && !Number.isSafeInteger(page.nextCursor)) ||
    page.messages.some(
      (m) =>
        !Number.isSafeInteger(m?.chatId) ||
        !m.sender ||
        typeof m.content !== 'string' ||
        (m.sender.nickname != null && typeof m.sender.nickname !== 'string'),
    )
  ) {
    throw new Error('채팅 목록 응답이 올바르지 않습니다.');
  }
  return page;
};
