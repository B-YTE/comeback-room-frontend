import { readAfterRoomStart } from '@/features/room/api/readAfterRoomStart';
import { api } from '@/shared/api/axios';
import type { ApiResponse } from '@/types/api';
import type {
  Poll,
  PollListResponse,
  CreatePollRequest,
  VotePollRequest,
} from '@/features/vote/types/poll';

// 투표 목록 조회
export const getPolls = async (roomId: number, signal?: AbortSignal) => {
  const { data } = await readAfterRoomStart(
    () =>
      api.get<ApiResponse<PollListResponse>>(`/api/v1/watching-rooms/${roomId}/polls`, { signal }),
    'NOT_WATCHING_ROOM_PARTICIPANT',
    signal,
  );

  if (
    !Array.isArray(data.data?.polls) ||
    data.data.polls.some(
      (p) =>
        !Number.isSafeInteger(p?.pollId) ||
        typeof p.question !== 'string' ||
        !['ONGOING', 'ENDED'].includes(p.status) ||
        !Number.isSafeInteger(p.totalVoteCount) ||
        p.totalVoteCount < 0 ||
        !Array.isArray(p.pollOptions) ||
        p.pollOptions.some(
          (o) =>
            !Number.isSafeInteger(o?.pollOptionId) ||
            typeof o.content !== 'string' ||
            !Number.isSafeInteger(o.voteCount) ||
            o.voteCount < 0,
        ),
    )
  ) {
    throw new Error('투표 목록 응답이 올바르지 않습니다.');
  }

  return data.data.polls;
};

// 투표 생성
export const createPoll = async (roomId: number, request: CreatePollRequest) => {
  const { data } = await api.post<ApiResponse<Poll>>(
    `/api/v1/watching-rooms/${roomId}/polls`,
    request,
  );

  return data.data;
};

// 투표 참여
export const votePoll = async (pollId: number, request: VotePollRequest) => {
  const { data } = await api.post<ApiResponse<Poll>>(`/api/v1/polls/${pollId}/votes`, request);

  return data.data;
};

// 투표 삭제
export const deletePoll = async (pollId: number) => {
  const { data } = await api.delete<ApiResponse<null>>(`/api/v1/polls/${pollId}`);

  return data.data;
};
