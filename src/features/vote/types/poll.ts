export type PollStatus = 'ONGOING' | 'ENDED';

// 투표 선택지
export interface PollOption {
  pollOptionId: number;
  content: string;
  voteCount: number;
  isSelected: boolean;
}

// 투표 정보
export interface Poll {
  pollId: number;
  question: string;
  status: PollStatus;
  totalVoteCount: number;
  pollOptions: PollOption[];
  expiresAt: string;
  createdAt: string;
}

// 투표 목록 조회 응답
export interface PollListResponse {
  polls: Poll[];
}

// 투표 생성 요청
export interface CreatePollRequest {
  question: string;
  pollOptions: {
    content: string;
  }[];
  durationMinutes: number;
}

// 투표 참여 요청
export interface VotePollRequest {
  pollOptionId: number;
}
