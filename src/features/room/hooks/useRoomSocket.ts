import { useReactions } from './useReactions';
import { useContext, useEffect, useEffectEvent, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { roomDetailOptions, joinRoom, leaveRoom } from '@/features/room/api/roomEntry';
import { roomTime } from '@/features/room/api/roomMapping';
import { useChatSocket } from '@/features/room/hooks/useChatSocket';
import type { RoomEventDto, RoomStatus } from '@/features/room/types/roomApi';
import type { JoinedRoom, RoomSnapshot } from '@/features/room/types/roomEntry';
import { getErrorMessage } from '@/shared/api/getErrorMessage';
import { LogoutContext } from '@/shared/hooks/useLogout';
import { createRoomSocket } from '@/shared/socket/createRoomSocket';
import { useAuthStore } from '@/stores/useAuthStore';

interface RoomSocketState {
  connection: 'connecting' | 'connected' | 'closed';
  status: RoomStatus | 'DELETED';
  clock: RoomSnapshot;
  participants?: number;
  error?: string;
}

export const useRoomSocket = ({ detail, entry }: JoinedRoom, onCodeRequired: () => void) => {
  const requestCode = useEffectEvent(onCodeRequired);
  const roomId = String(entry.roomId);
  const sessionId = useAuthStore((state) => state.sessionId);
  const queries = useQueryClient();
  const registerBeforeSessionClear = useContext(LogoutContext)?.registerBeforeSessionClear;
  const [state, setState] = useState<RoomSocketState>({
    connection: 'connecting',
    status: entry.status,
    clock: detail,
  });
  const { connectReactions, disconnectReactions, handleReactionError, ...reactions } = useReactions(
    entry.roomId,
  );
  const connected = state.connection === 'connected';
  const { connectChat, disconnectChat, ...chat } = useChatSocket(
    roomId,
    connected,
    connected && (state.status === 'SCHEDULED' || state.status === 'LIVE'),
  );

  useEffect(() => {
    const room = { id: roomId, source: 'backend' } as const;
    const refresh = () => queries.fetchQuery(roomDetailOptions(room, sessionId));
    let initial = true;
    let needsLiveSample = detail.status === 'SCHEDULED';
    let status: RoomStatus = entry.status;
    let serverTime = entry.serverTime ?? detail.serverTime;
    let tabId: string | undefined;
    let pendingTabId: string | undefined;
    let closed = false;
    let revision = 0;
    let timer: number | undefined;
    const active = () => !closed && useAuthStore.getState().sessionId === sessionId;
    const update = (next: Partial<RoomSocketState>) => {
      if (active()) setState((prev) => ({ ...prev, ...next }));
    };
    const cancelCheck = () => {
      revision++;
      window.clearTimeout(timer);
    };
    const close = () => {
      closed = true;
      document.removeEventListener('visibilitychange', syncClock);
      cancelCheck();
      disconnectChat(client);
      disconnectReactions();
      void client.deactivate();
    };
    const stop = (next: Partial<RoomSocketState>) => {
      update({ ...next, connection: 'closed' });
      tabId = undefined;
      close();
    };
    const fail = (error: unknown) =>
      stop({
        error:
          error instanceof Error && !isAxiosError(error) ? error.message : getErrorMessage(error),
      });

    // 서버가 시작/종료 이벤트를 보내지 않는 경우에도 상태 판단은 상세 응답에 맡긴다.
    const scheduleCheck = (now: string) => {
      cancelCheck();
      const version = revision;
      const boundary = status === 'SCHEDULED' ? detail.startAt : detail.endAt;
      const delay = Date.parse(roomTime(boundary)) - Date.parse(roomTime(now));
      if (!Number.isFinite(delay)) return;
      timer = window.setTimeout(
        async () => {
          if (!active() || revision !== version) return;
          try {
            const latest = await refresh();
            if (!active() || revision !== version) return;
            if (latest.status === 'ENDED') return stop({ status: 'ENDED' });
            if (latest.status === 'LIVE') status = 'LIVE';
            update({ status, clock: latest });
            scheduleCheck(latest.serverTime);
          } catch (error) {
            if (!active() || revision !== version) return;
            if (isAxiosError(error) && error.response?.status === 404)
              return stop({ status: 'DELETED' });
            fail(error);
          }
        },
        Math.min(2_147_483_647, delay > 0 ? delay + 500 : 15000),
      );
    };

    let lastSync = -Infinity;
    const syncClock = async () => {
      if (!active() || document.hidden || status !== 'LIVE' || performance.now() - lastSync < 10000)
        return;
      lastSync = performance.now();
      const version = revision;
      try {
        const latest = await refresh();
        if (!active() || version !== revision) return;
        if (latest.status === 'ENDED') return stop({ status: 'ENDED' });
        if (latest.status === 'LIVE') {
          update({ clock: latest });
          scheduleCheck(latest.serverTime);
        }
      } catch (error) {
        if (!active() || version !== revision) return;
        if (isAxiosError(error) && error.response?.status === 404) stop({ status: 'DELETED' });
        // 일시적인 조회 오류 시 마지막 표본과 기존 종료 확인 타이머를 유지한다.
      }
    };
    const client = createRoomSocket(async () => {
      try {
        if (!active()) return '';
        if (!initial) {
          const latest = await refresh();
          if (!active()) return '';
          if (latest.status === 'ENDED') {
            stop({ status: 'ENDED' });
            return '';
          }
          if (!latest.joinable) throw new Error('지금은 입장할 수 없는 시청방입니다.');
          if (latest.status === 'LIVE') status = 'LIVE';
          needsLiveSample = latest.status === 'SCHEDULED';
          update({ clock: latest });
          serverTime = latest.serverTime;
        }
        const next = initial ? entry : await joinRoom(room, {});
        if (!active()) return '';
        initial = false;
        if (next.status === 'LIVE') status = 'LIVE';
        serverTime = next.serverTime ?? serverTime;
        pendingTabId = next.tabId;
        return next.ticket;
      } catch (error) {
        if (!active()) return '';
        if (
          isAxiosError<{ code?: string }>(error) &&
          error.response?.data?.code === 'PRIVATE_CODE_REQUIRED'
        ) {
          close();
          requestCode();
        } else fail(error);
        return '';
      }
    });

    client.onConnect = () => {
      if (!active()) return;
      tabId = pendingTabId;
      update({ connection: 'connected', status, error: undefined, participants: undefined });
      client.subscribe(`/sub/watching-rooms/${roomId}/events`, (message) => {
        if (!active()) return;
        const event = JSON.parse(message.body) as RoomEventDto;
        if (event.roomId !== entry.roomId) return;
        switch (event.type) {
          case 'PARTICIPANT_COUNT_CHANGED':
            update({ participants: event.payload.currentParticipants });
            break;
          case 'ROOM_STARTED':
            status = 'LIVE';
            update({ status });
            scheduleCheck(event.serverTime ?? detail.startAt);
            void syncClock();
            break;
          case 'ROOM_ENDED':
            stop({ status: 'ENDED' });
            break;
          case 'ROOM_DELETED':
            stop({ status: 'DELETED' });
            break;
        }
      });
      connectChat(client, handleReactionError);
      connectReactions(client, () => active() && !!tabId && status === 'LIVE');
      scheduleCheck(serverTime);
      if (status === 'LIVE' && needsLiveSample) void syncClock();
    };
    client.onStompError = (frame) => {
      let message = frame.headers.message;
      try {
        message = (JSON.parse(frame.body) as { message?: string }).message ?? message;
      } catch {
        // 본문이 JSON이 아니면 헤더 메시지를 유지한다.
      }
      update({ error: message });
    };
    client.onWebSocketClose = () => {
      if (closed) return;
      cancelCheck();
      disconnectChat(client);
      disconnectReactions();
      if (client.active) update({ connection: 'connecting' });
    };

    const leave = async () => {
      if (closed) return;
      close();
      if (tabId && useAuthStore.getState().sessionId === sessionId)
        await leaveRoom(room, tabId).catch(() => undefined);
    };
    const unregister = registerBeforeSessionClear?.(leave);
    document.addEventListener('visibilitychange', syncClock);
    client.activate();
    return () => {
      unregister?.();
      void leave();
    };
  }, [
    roomId,
    detail,
    entry,
    connectChat,
    disconnectChat,
    connectReactions,
    disconnectReactions,
    handleReactionError,
    queries,
    sessionId,
    registerBeforeSessionClear,
  ]);

  return { ...state, ...chat, ...reactions };
};
