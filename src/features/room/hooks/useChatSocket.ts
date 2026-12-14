import { useCallback, useRef, useState } from 'react';

import { useRoomChats } from '@/features/room/hooks/useRoomChats';

import type {
  ChatMessageEvent,
  ChatSocketError,
  SendChatRequest,
} from '@/features/room/types/chat';

import { getErrorMessage } from '@/shared/api/getErrorMessage';
import type { createRoomSocket } from '@/shared/socket/createRoomSocket';

type RoomSocketClient = ReturnType<typeof createRoomSocket>;

export const useChatSocket = (roomId: string, enabled: boolean, historyEnabled: boolean) => {
  const clientRef = useRef<RoomSocketClient | null>(null);

  const lastSent = useRef('');
  const [recoverable, setRecoverable] = useState('');
  const [chatError, setChatError] = useState<string | null>(null);

  const {
    messages,
    isLoading: isChatLoading,
    error: chatHistoryError,
    addMessage,
    hasMore,
    loadMore,
  } = useRoomChats(Number(roomId), historyEnabled);

  // 기존 시청방 WebSocket에 채팅 구독 추가
  const connectChat = useCallback(
    (
      client: RoomSocketClient,
      handleReactionError: (target: string, message: string) => boolean,
    ) => {
      clientRef.current = client;
      setChatError(null);

      // 실시간 채팅 수신
      client.subscribe(`/sub/watching-rooms/${roomId}/chats`, (message) => {
        if (clientRef.current !== client) return;

        try {
          const event = JSON.parse(message.body) as ChatMessageEvent;

          if (event.type === 'CHAT_MESSAGE' && event.roomId === Number(roomId)) {
            addMessage(event.payload);
          }
        } catch {
          setChatError('채팅 메시지를 읽을 수 없습니다.');
        }
      });

      // 개인 오류 구독은 채팅과 리액션이 공유한다.
      client.subscribe('/user/sub/errors', (message) => {
        if (clientRef.current !== client) return;

        try {
          const event = JSON.parse(message.body) as ChatSocketError;

          if (handleReactionError(event.destination, event.message)) return;
          if (event.destination === `/pub/watching-rooms/${roomId}/chats`) {
            setChatError(event.message);
            setRecoverable(lastSent.current);
          }
        } catch {
          setChatError('채팅 오류를 읽을 수 없습니다.');
        }
      });
    },
    [roomId, addMessage],
  );

  // 채팅 연결 참조 정리
  const disconnectChat = useCallback((client: RoomSocketClient) => {
    if (clientRef.current === client) {
      clientRef.current = null;
    }
  }, []);

  // 채팅 보내기
  const sendChat = useCallback(
    (content: string): boolean => {
      const trimmedContent = content.trim();

      setChatError(null);
      setRecoverable('');

      if (!trimmedContent || Array.from(trimmedContent).length > 200) {
        setChatError('채팅은 1자 이상 200자 이하로 입력해주세요.');
        return false;
      }

      const client = clientRef.current;

      if (!enabled || !client?.connected) {
        setChatError('시청방에 연결되어 있지 않습니다.');
        return false;
      }

      const request: SendChatRequest = {
        content: trimmedContent,
      };

      try {
        client.publish({
          destination: `/pub/watching-rooms/${roomId}/chats`,
          headers: {
            'content-type': 'application/json',
          },
          body: JSON.stringify(request),
        });

        lastSent.current = trimmedContent;
        return true;
      } catch (error) {
        setChatError(getErrorMessage(error));
        return false;
      }
    },
    [roomId, enabled],
  );

  return {
    messages,
    isChatLoading,
    chatError,
    chatHistoryError,
    connectChat,
    disconnectChat,
    sendChat,
    hasMore,
    loadMore,
    recoverable,
  };
};
