import { Client } from '@stomp/stompjs';

const SOCKET_URL = new URL('/ws/watching-rooms', import.meta.env.VITE_API_BASE_URL);
SOCKET_URL.protocol = SOCKET_URL.protocol === 'https:' ? 'wss:' : 'ws:';

// One STOMP connection per tab; room events, chat and user errors all subscribe on it.
// The ticket is single-use, so every (re)connect asks getTicket for a fresh one.
export const createRoomSocket = (getTicket: () => Promise<string>) =>
  new Client({
    brokerURL: SOCKET_URL.href,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    reconnectDelay: 3000,
    beforeConnect: async (client) => {
      client.connectHeaders = { ticket: await getTicket() };
    },
  });
