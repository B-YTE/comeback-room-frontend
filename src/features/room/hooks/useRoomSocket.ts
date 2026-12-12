import { useEffect, useState } from 'react';

import { getRoomDetail, joinRoom, leaveRoom } from '@/features/room/api/roomEntry';
import type { JoinRoomDto, RoomEventDto, RoomStatus } from '@/features/room/types/roomApi';
import { getErrorMessage } from '@/shared/api/getErrorMessage';
import { createRoomSocket } from '@/shared/socket/createRoomSocket';

interface RoomSocketState {
  connection: 'connecting' | 'connected' | 'closed';
  status?: RoomStatus | 'DELETED';
  participants?: number;
  error?: string;
}

export const useRoomSocket = (roomId: string, initialEntry?: JoinRoomDto) => {
  const [state, setState] = useState<RoomSocketState>({ connection: 'connecting' });

  useEffect(() => {
    const room = { id: roomId, source: 'backend' } as const;
    // Use the ticket from the entry dialog once; refreshes and reconnects call the join API again.
    let entry = initialEntry?.roomId === Number(roomId) ? initialEntry : undefined;
    // The tab to leave on unmount; set only once connected, so StrictMode's discarded mount leaves nothing.
    let tabId: string | undefined;
    let pendingTabId: string | undefined;
    const update = (next: Partial<RoomSocketState>) => setState((prev) => ({ ...prev, ...next }));
    const stop = (next: Partial<RoomSocketState>) => {
      update({ ...next, connection: 'closed' });
      tabId = undefined;
      void client.deactivate();
    };

    const client = createRoomSocket(async () => {
      try {
        const next = entry ?? (await joinRoom(room, {}));
        entry = undefined;
        pendingTabId = next.tabId;
        return next.ticket;
      } catch (error) {
        // Deactivating here makes stompjs skip this connect attempt and stop retrying.
        stop({ error: getErrorMessage(error) });
        return '';
      }
    });

    client.onConnect = () => {
      tabId = pendingTabId;
      update({ connection: 'connected', error: undefined });
      client.subscribe(`/sub/watching-rooms/${roomId}/events`, (message) => {
        const event = JSON.parse(message.body) as RoomEventDto;
        switch (event.type) {
          case 'PARTICIPANT_COUNT_CHANGED':
            update({ participants: event.payload.currentParticipants });
            break;
          case 'ROOM_STARTED':
            update({ status: 'LIVE' });
            break;
          // The server closes the connection after these two.
          case 'ROOM_ENDED':
            stop({ status: 'ENDED' });
            break;
          case 'ROOM_DELETED':
            stop({ status: 'DELETED' });
            break;
        }
      });
      // Events missed while disconnected are not resent, so read the current state.
      getRoomDetail(room)
        .then((detail) =>
          update({ status: detail.status, participants: detail.currentParticipants ?? undefined }),
        )
        .catch((error: unknown) => update({ error: getErrorMessage(error) }));
    };
    client.onStompError = (frame) => {
      let message = frame.headers.message;
      try {
        message = (JSON.parse(frame.body) as { message?: string }).message ?? message;
      } catch {
        // Keep the header text when the body is not JSON.
      }
      update({ error: message });
    };
    client.onWebSocketClose = () => {
      if (client.active) update({ connection: 'connecting' });
    };

    client.activate();
    return () => {
      void client.deactivate();
      // Leaving is best-effort: the page is gone, so there is nowhere to show an error.
      if (tabId) leaveRoom(room, tabId).catch(() => undefined);
    };
  }, [roomId, initialEntry]);

  return state;
};
