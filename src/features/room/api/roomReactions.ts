import type { Client } from '@stomp/stompjs';
import { z } from 'zod';

export const reactionTypes = ['HEART', 'LAUGH', 'SURPRISED', 'FIRE', 'CLAP'] as const;
export type ReactionType = (typeof reactionTypes)[number];

const burstSchema = z.object({
  type: z.literal('REACTION_BURST'),
  roomId: z.number().int().positive(),
  payload: z.object({
    counts: z.record(z.enum(reactionTypes), z.number().int().nonnegative()),
  }),
});

type Counts = z.infer<typeof burstSchema>['payload']['counts'];
interface Snapshot {
  bursts: { id: number; counts: Counts }[];
  error: string;
}

const FRAME_MS = 200;
const MAX_FRAMES = 4;

// 한 방의 기존 STOMP 연결에 붙는다. 빠른 수신은 묶어서 리액션 영역만 갱신한다.
export const createRoomReactions = (roomId: number) => {
  const destination = `/pub/watching-rooms/${roomId}/reactions`;
  const listeners = new Set<() => void>();
  let snapshot: Snapshot = { bursts: [], error: '' };
  let pending: Counts | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let sequence = 0;
  let nextSend = 0;
  let connection: { client: Client; isLive: () => boolean } | undefined;

  const update = (next: Snapshot) => {
    snapshot = next;
    listeners.forEach((listener) => listener());
  };

  const flush = () => {
    const id = ++sequence;
    const bursts = snapshot.bursts.filter((burst) => id - burst.id < MAX_FRAMES);
    if (pending) bursts.push({ id, counts: pending });
    pending = undefined;
    update({ ...snapshot, bursts });
    timer = bursts.length ? setTimeout(flush, FRAME_MS) : undefined;
  };

  const disconnect = () => {
    connection = undefined;
    clearTimeout(timer);
    timer = undefined;
    pending = undefined;
    nextSend = 0;
    update({ bursts: [], error: '' });
  };

  const connect = (client: Client, isLive: () => boolean) => {
    const current = { client, isLive };
    connection = current;
    client.subscribe(`/sub/watching-rooms/${roomId}/reactions`, ({ body }) => {
      if (connection !== current || !isLive()) return;
      let raw: unknown;
      try {
        raw = JSON.parse(body);
      } catch {
        return;
      }
      const result = burstSchema.safeParse(raw);
      if (!result.success || result.data.roomId !== roomId) return;
      const { counts } = result.data.payload;
      if (!reactionTypes.some((type) => counts[type] > 0)) return;
      if (pending) {
        for (const type of reactionTypes) pending[type] += counts[type];
      } else pending = counts;
      timer ??= setTimeout(flush, FRAME_MS);
    });
  };

  const send = (reactionType: ReactionType) => {
    const now = performance.now();
    if (!connection?.client.connected || !connection.isLive() || now < nextSend) return;
    nextSend = now + 100;
    try {
      connection.client.publish({
        destination,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ reactionType }),
      });
      if (snapshot.error) update({ ...snapshot, error: '' });
    } catch {
      update({ ...snapshot, error: '리액션을 보내지 못했습니다. 다시 시도해주세요.' });
    }
  };

  return {
    connect,
    disconnect,
    send,
    destination,
    reportError(code: string, message: string) {
      if (!connection) return;
      if (code === 'REACTION_RATE_LIMITED') nextSend = performance.now() + 1000;
      update({ ...snapshot, error: message || '리액션을 보내지 못했습니다.' });
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
  };
};
