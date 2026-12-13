import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { getPolls, createPoll, votePoll, deletePoll } from '@/features/vote/api/polls';

import type { CreatePollRequest } from '@/features/vote/types/poll';

// 투표 목록 조회
export const usePolls = (roomId: number) =>
  useQuery({
    queryKey: ['polls', roomId],
    queryFn: ({ signal }) => getPolls(roomId, signal),
    enabled: Number.isSafeInteger(roomId) && roomId > 0,
  });

// 투표 생성
export const useCreatePoll = (roomId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: CreatePollRequest) => createPoll(roomId, request),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['polls', roomId],
      }),
  });
};

// 투표 참여
export const useVotePoll = (roomId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ pollId, pollOptionId }: { pollId: number; pollOptionId: number }) =>
      votePoll(pollId, { pollOptionId }),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['polls', roomId],
      }),
  });
};

// 투표 삭제
export const useDeletePoll = (roomId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (pollId: number) => deletePoll(pollId),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['polls', roomId],
      }),
  });
};
