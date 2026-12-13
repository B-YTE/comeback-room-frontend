import { api } from '@/shared/api/axios';
import type { ApiResponse } from '@/types/api';

import type { ChatListParams, ChatListResponse } from '@/features/room/types/chat';

export const getChats = async (
  roomId: number,
  params: ChatListParams = {},
  signal?: AbortSignal,
): Promise<ChatListResponse> => {
  const { data } = await api.get<ApiResponse<ChatListResponse>>(
    `/api/v1/watching-rooms/${roomId}/chats`,
    {
      params: {
        cursor: params.cursor,
        size: params.size ?? 30,
      },
      signal,
    },
  );

  return data.data;
};
