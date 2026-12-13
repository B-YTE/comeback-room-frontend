import { useCallback, useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';

import { getChats } from '@/features/room/api/chats';
import type { ChatMessage } from '@/features/room/types/chat';
import { getErrorMessage } from '@/shared/api/getErrorMessage';

const mergeMessages = (previous: ChatMessage[], incoming: ChatMessage[]) => {
  if (incoming.length === 1 && (previous.at(-1)?.chatId ?? 0) < incoming[0].chatId)
    return [...previous, incoming[0]];
  const messages = new Map(previous.map((message) => [message.chatId, message]));
  for (const message of incoming) messages.set(message.chatId, message);
  return [...messages.values()].sort((a, b) => a.chatId - b.chatId);
};

// 방/계정 변경 시 RoomEntryContent의 key가 변경되어 새 기록으로 시작한다.
export const useRoomChats = (roomId: number, enabled: boolean) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [complete, setComplete] = useState(false);
  const cursor = useRef(0);
  const request = useRef<AbortController | null>(null);

  // 소켓 메시지는 순서가 바뀌거나 중간 ID가 누락될 수 있어 HTTP 확인 지점만 커서로 쓴다.
  const addMessage = useCallback((message: ChatMessage) => {
    if (
      !Number.isSafeInteger(message?.chatId) ||
      !message.sender ||
      typeof message.content !== 'string'
    )
      throw new Error('채팅 응답 형식 오류');
    setMessages((previous) => mergeMessages(previous, [message]));
  }, []);

  const loadMore = useCallback(async () => {
    if (!enabled || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setIsLoading(true);
    setError(null);
    try {
      // 백엔드가 오래된 순으로만 제공한다. 한 번에 최대 150개씩 이어서 불러온다.
      for (let page = 0; page < 3; page++) {
        const result = await getChats(
          roomId,
          { cursor: cursor.current, size: 50 },
          controller.signal,
        );
        if (controller.signal.aborted) return;
        const next = result.nextCursor ?? result.messages.at(-1)?.chatId ?? cursor.current;
        if (result.hasNext && next <= cursor.current) throw new Error('잘못된 채팅 커서');
        setMessages((previous) => mergeMessages(previous, result.messages));
        cursor.current = next;
        setHasMore(result.hasNext);
        setComplete(!result.hasNext);
        if (!result.hasNext) break;
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        if (isAxiosError(err) && [401, 403].includes(err.response?.status ?? 0)) {
          setMessages([]);
          cursor.current = 0;
        }
        setError(getErrorMessage(err));
      }
    } finally {
      if (request.current === controller) {
        request.current = null;
        setIsLoading(false);
      }
    }
  }, [enabled, roomId]);

  useEffect(() => {
    void loadMore();
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [loadMore]);

  return {
    complete: complete && !error && !isLoading,
    messages,
    isLoading: enabled && isLoading,
    error,
    addMessage,
    hasMore,
    loadMore,
  };
};
