import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { EventSourcePolyfill } from 'event-source-polyfill';

import { NOTIFICATIONS_KEY } from '@/features/notification/hooks/useNotifications';
import type { Notification } from '@/features/notification/types/notification';
import { useAuthStore } from '@/stores/useAuthStore';

export const useNotificationSSE = () => {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isLoggedIn) return;

    let eventSource: EventSourcePolyfill | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let lastEventId = '';
    let disposed = false;
    let retryDelay = 1000;

    const connect = () => {
      const accessToken = useAuthStore.getState().accessToken;

      if (disposed || !accessToken) return;

      const headers: Record<string, string> = {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'text/event-stream',
      };

      if (lastEventId) {
        headers['Last-Event-ID'] = lastEventId;
      }

      const baseURL = import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, '');

      const source = new EventSourcePolyfill(`${baseURL}/api/v1/notifications/stream`, {
        headers,
        heartbeatTimeout: 90000,
      });

      eventSource = source;

      source.addEventListener('connect', () => {
        retryDelay = 1000;

        void queryClient.invalidateQueries({
          queryKey: NOTIFICATIONS_KEY,
        });

        console.info('[Notification SSE] Connected');
      });

      source.addEventListener('heartbeat', () => {
        console.debug('[Notification SSE] Heartbeat');
      });

      source.addEventListener('notification', (event) => {
        const message = event as MessageEvent<string>;

        try {
          const notification = JSON.parse(message.data) as Notification;

          lastEventId = message.lastEventId || String(notification.notificationId);

          void queryClient.invalidateQueries({
            queryKey: NOTIFICATIONS_KEY,
          });

          console.info('[Notification SSE] Received notification');
        } catch {
          console.error('[Notification SSE] Invalid notification');
        }
      });

      source.onerror = () => {
        source.close();

        if (disposed || !useAuthStore.getState().isLoggedIn) return;

        reconnectTimer = setTimeout(connect, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 30000);
      };
    };

    connect();

    return () => {
      disposed = true;
      eventSource?.close();

      if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer);
      }
    };
  }, [isLoggedIn, queryClient]);
};
