import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useAuthStore } from '@/stores/useAuthStore';
import { getPolls, createPoll, votePoll, deletePoll } from '@/features/vote/api/polls';
import type { CreatePollRequest } from '@/features/vote/types/poll';

export const pollTime = (value: string) =>
  Date.parse(/(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? value : `${value}+09:00`);

const usePollKey = (roomId: number) => {
  const sessionId = useAuthStore((state) => state.sessionId);
  return ['polls', sessionId, roomId] as const;
};

export const usePolls = (roomId: number, enabled: boolean) => {
  const queryKey = usePollKey(roomId);
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => getPolls(roomId, signal),
    enabled,
    retry: false,
    gcTime: 0,
    // 투표 이벤트가 없어 연결된 방에서만 다른 사용자의 변경을 확인한다.
    refetchInterval: ({ state }) => {
      if (isAxiosError(state.error) && [401, 403].includes(state.error.response?.status ?? 0))
        return false;
      return state.data?.some((poll) => poll.status === 'ONGOING') ? 15000 : 30000;
    },
  });
  const { data, refetch, isSuccess } = query;
  useEffect(() => {
    if (!enabled || !isSuccess || !data) return;
    const next = Math.min(
      ...data
        .filter((p) => p.status === 'ONGOING')
        .map((p) => pollTime(p.expiresAt))
        .filter((t) => t > Date.now()),
    );
    if (!Number.isFinite(next)) return;
    const timer = window.setTimeout(
      () => void refetch({ cancelRefetch: false }),
      next - Date.now() + 300,
    );
    return () => window.clearTimeout(timer);
  }, [enabled, data, refetch, isSuccess]);
  return query;
};

const useRefreshPolls = (roomId: number) => {
  const client = useQueryClient();
  const queryKey = usePollKey(roomId);
  return {
    onSuccess: () => client.invalidateQueries({ queryKey }),
    onError: (error: Error) => {
      if (isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0)) {
        return client.resetQueries({ queryKey });
      }
    },
  };
};

export const useCreatePoll = (roomId: number) =>
  useMutation({
    mutationFn: (request: CreatePollRequest) => createPoll(roomId, request),
    ...useRefreshPolls(roomId),
  });

export const useVotePoll = (roomId: number) =>
  useMutation({
    mutationFn: ({ pollId, pollOptionId }: { pollId: number; pollOptionId: number }) =>
      votePoll(pollId, { pollOptionId }),
    ...useRefreshPolls(roomId),
  });

export const useDeletePoll = (roomId: number) =>
  useMutation({
    mutationFn: (pollId: number) => deletePoll(pollId),
    ...useRefreshPolls(roomId),
  });
