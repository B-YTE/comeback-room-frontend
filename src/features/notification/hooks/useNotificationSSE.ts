import { useEffect, useEffectEvent, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { EventSourcePolyfill } from 'event-source-polyfill';

import { refreshAccessToken } from '@/features/auth/api/auth';
import { notificationsKey } from '@/features/notification/hooks/useNotifications';
import type { Notification } from '@/features/notification/types/notification';
import { apiBaseUrl } from '@/shared/config/api';
import { useAuthStore } from '@/stores/useAuthStore';

export const useNotificationSSE = (onExpired: (sessionId: number) => void, signingOut: boolean) => {
  const sessionId = useAuthStore((state) => state.sessionId);
  const accessToken = useAuthStore((state) => state.accessToken);
  const queryClient = useQueryClient();
  const expire = useEffectEvent(onExpired);
  const cursor = useRef({ sessionId, lastEventId: '', refreshed: false });

  useEffect(() => {
    if (cursor.current.sessionId !== sessionId) {
      cursor.current = { sessionId, lastEventId: '', refreshed: false };
    }
    if (!accessToken || !apiBaseUrl || signingOut) return;

    const session = cursor.current;
    const controller = new AbortController();
    const active = () => {
      const auth = useAuthStore.getState();
      return (
        !controller.signal.aborted &&
        auth.sessionId === sessionId &&
        auth.accessToken === accessToken
      );
    };
    const invalidate = () =>
      void queryClient.invalidateQueries({ queryKey: notificationsKey(sessionId) });
    let eventSource: EventSourcePolyfill | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let retryDelay = 1000;

    // 새 토큰으로도 connect를 받지 못하면 재발급을 반복하지 않는다.
    const recover = async () => {
      if (session.refreshed) return expire(sessionId);
      const token = await refreshAccessToken(controller.signal).catch(() => null);
      if (!active()) return;
      if (typeof token !== 'string' || !token.trim() || token.trim() === accessToken) {
        expire(sessionId);
        return;
      }
      session.refreshed = true;
      // 쿠키로 복원한 동일 세션의 커서와 시청방 연결은 유지한다.
      useAuthStore.getState().renewAccessToken(token.trim());
    };

    const connect = () => {
      if (!active()) return;
      const headers: Record<string, string> = {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'text/event-stream',
      };
      if (session.lastEventId) headers['Last-Event-ID'] = session.lastEventId;

      const source = new EventSourcePolyfill(`${apiBaseUrl}/api/v1/notifications/stream`, {
        headers,
        heartbeatTimeout: 90000,
      });
      eventSource = source;
      const current = () => active() && source === eventSource;

      source.addEventListener('connect', () => {
        if (!current()) return;
        session.refreshed = false;
        retryDelay = 1000;
        invalidate();
      });
      source.addEventListener('heartbeat', () => {
        if (current()) console.debug('[Notification SSE] Heartbeat');
      });
      source.addEventListener('notification', (event) => {
        if (!current()) return;
        const message = event as MessageEvent<string>;
        try {
          const notification = JSON.parse(message.data) as Notification;
          session.lastEventId = message.lastEventId || String(notification.notificationId);
          invalidate();
        } catch {
          console.error('[Notification SSE] Invalid notification');
        }
      });

      source.onerror = (event) => {
        if (!current()) return;
        eventSource = null;
        source.close();
        // event-source-polyfill 1.0.31의 HTTP ConnectionEvent에만 status가 있다.
        if ('status' in event && event.status === 401) {
          void recover();
          return;
        }
        reconnectTimer = setTimeout(connect, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 30000);
      };
    };

    connect();
    return () => {
      controller.abort();
      eventSource?.close();
      if (reconnectTimer !== null) clearTimeout(reconnectTimer);
    };
  }, [accessToken, sessionId, queryClient, signingOut]);
};
