import { useCallback, useRef, useState } from 'react';
import type { Client } from '@stomp/stompjs';
import { createReactionLimiter, readBurst, type ReactionType } from '../api/reaction';

export function useReactions(roomId: number) {
  const [animations, setAnimations] = useState<{ id: number; type: ReactionType }[]>([]);
  const [reactionError, setError] = useState('');
  const nextId = useRef(0);
  const sender = useRef<((type: ReactionType) => void) | null>(null);
  const destination = `/pub/watching-rooms/${roomId}/reactions`;
  const disconnectReactions = useCallback(() => {
    sender.current = null;
    setAnimations([]);
    setError('');
  }, []);
  const connectReactions = useCallback(
    (client: Client, isLive: () => boolean) => {
      const allow = createReactionLimiter();
      const send = (reactionType: ReactionType) => {
        if (!isLive() || !client.connected || !allow(performance.now())) return;
        try {
          client.publish({ destination, body: JSON.stringify({ reactionType }) });
          setError('');
        } catch {
          setError('리액션을 보내지 못했습니다.');
        }
      };
      sender.current = send;
      client.subscribe(`/sub/watching-rooms/${roomId}/reactions`, ({ body }) => {
        if (sender.current !== send || !isLive()) return;
        const batch = readBurst(body, roomId).map((type) => ({ type, id: nextId.current++ }));
        if (batch.length) setAnimations((prev) => [...prev, ...batch].slice(-100));
      });
    },
    [roomId, destination],
  );
  const handleReactionError = useCallback(
    (target: string, message: string) => {
      if (target !== destination) return false;
      if (sender.current)
        setError(typeof message === 'string' ? message : '리액션을 보내지 못했습니다.');
      return true;
    },
    [destination],
  );
  return {
    connectReactions,
    disconnectReactions,
    handleReactionError,
    animations,
    reactionError,
    sendReaction: (type: ReactionType) => sender.current?.(type),
    removeReaction: (id: number) => setAnimations((prev) => prev.filter((item) => item.id !== id)),
  };
}
