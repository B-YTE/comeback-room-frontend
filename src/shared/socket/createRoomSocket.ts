import { Client } from '@stomp/stompjs';

import { apiBaseUrl } from '@/shared/config/api';

function roomSocketUrl() {
  if (!apiBaseUrl) throw new Error('VITE_API_BASE_URL 설정을 확인해 주세요.');
  const url = new URL('/ws/watching-rooms', apiBaseUrl);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  return url.href;
}

// One STOMP connection per tab; room events, chat and user errors all subscribe on it.
// The ticket is single-use, so every (re)connect asks getTicket for a fresh one.
export const createRoomSocket = (getTicket: () => Promise<string>) =>
  new Client({
    brokerURL: roomSocketUrl(),
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    reconnectDelay: 3000,
    beforeConnect: async (client) => {
      client.connectHeaders = { ticket: await getTicket() };
    },
  });
