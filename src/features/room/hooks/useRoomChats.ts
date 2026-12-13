import { useCallback, useEffect, useRef, useState } from 'react';

import { getChats } from '@/features/room/api/chats';
import type { ChatMessage } from '@/features/room/types/chat';
import { getErrorMessage } from '@/shared/api/getErrorMessage';

const mergeMessages = (previous: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] => {
  const messageMap = new Map<number, ChatMessage>();

  [...previous, ...incoming].forEach((message) => {
    messageMap.set(message.chatId, message);
  });

  return Array.from(messageMap.values()).sort((a, b) => a.chatId - b.chatId);
};

export const useRoomChats = (roomId: number, enabled: boolean) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lastChatIdRef = useRef<number | undefined>(undefined);
  const activeRoomIdRef = useRef(roomId);

  const addMessage = useCallback((message: ChatMessage) => {
    setMessages((previous) => mergeMessages(previous, [message]));
  }, []);

  useEffect(() => {
    if (activeRoomIdRef.current !== roomId) {
      activeRoomIdRef.current = roomId;
      lastChatIdRef.current = undefined;
      setMessages([]);
      setError(null);
    }

    if (!enabled || !Number.isSafeInteger(roomId) || roomId <= 0) {
      return;
    }

    const controller = new AbortController();

    const loadMessages = async () => {
      setIsLoading(true);
      setError(null);

      let cursor = lastChatIdRef.current;

      try {
        while (!controller.signal.aborted) {
          const result = await getChats(
            roomId,
            {
              cursor,
              size: 50,
            },
            controller.signal,
          );

          if (controller.signal.aborted) return;

          setMessages((previous) => mergeMessages(previous, result.messages));

          const lastMessage = result.messages[result.messages.length - 1];

          if (lastMessage) {
            lastChatIdRef.current = lastMessage.chatId;
          }

          if (
            !result.hasNext ||
            result.nextCursor === null ||
            (cursor !== undefined && result.nextCursor <= cursor)
          ) {
            break;
          }

          cursor = result.nextCursor;
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void loadMessages();

    return () => controller.abort();
  }, [roomId, enabled]);

  return {
    messages,
    isLoading,
    error,
    addMessage,
  };
};
