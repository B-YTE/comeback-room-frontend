import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import type { RoomDetailDto } from '@/features/room/types/roomApi';
import arrowIcon from '@/assets/mypage/arrow.svg';

import heart from '@/assets/room/heart.png';
import laugh from '@/assets/room/Laugh.png';
import surprise from '@/assets/room/surprise.png';
import fire from '@/assets/room/fire.png';
import clap from '@/assets/room/clap.png';

const REACTIONS = [heart, laugh, surprise, fire, clap];
const REACTION_LABELS = ['하트', '웃음', '놀람', '불꽃', '박수'];

const VOTE_OPTIONS = [
  { label: 'A. 유진', percent: 44 },
  { label: 'B. 원영', percent: 31 },
  { label: 'C. 레이', percent: 31 },
  { label: 'D. 가을', percent: 31 },
];

const INITIAL_MESSAGES = [
  { nickname: '사자', text: '여기 너무 좋다ㅠㅠ' },
  { nickname: '곰', text: '와 미쳤다' },
  { nickname: '수달', text: 'ㅠㅠㅠ' },
  { nickname: '수달', text: 'ㅠㅠㅠ' },
  { nickname: '수달', text: 'ㅠㅠㅠ' },
];

interface LiveRoomContentProps {
  room: RoomDetailDto;
  status: 'SCHEDULED' | 'LIVE';
  participants: number;
}

export const LiveRoomContent = ({ room, status, participants }: LiveRoomContentProps) => {
  const navigate = useNavigate();
  const isWaiting = status === 'SCHEDULED';
  const [searchParams] = useSearchParams();
  const isVoteEnded = import.meta.env.DEV && searchParams.get('ui') === 'after';

  const [selectedVote, setSelectedVote] = useState<number | null>(null);
  const [selectedReaction, setSelectedReaction] = useState<string | null>(null);

  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [message, setMessage] = useState('');

  const sendMessage = () => {
    if (!message.trim()) return;

    setMessages((prev) => [...prev, { nickname: '나', text: message.trim() }]);

    setMessage('');
  };

  return (
    <main className="w-full pt-10 pb-24">
      {/* 1. 시청방 제목 영역 */}
      <section className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          {/* 뒤로가기 버튼 */}
          <button
            type="button"
            aria-label="뒤로가기"
            onClick={() => navigate('/')}
            className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[8px] bg-[#22222A]"
          >
            <img
              src={arrowIcon}
              alt=""
              className="h-[24px] w-[24px] rotate-180 brightness-0 invert"
            />
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-5">
              <h1 className="text-[32px] font-bold text-white">{room.title}</h1>

              {/* 시청방 태그 */}
              {!isWaiting && (
                <div className="flex flex-wrap items-center gap-3">
                  {room.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-[#22222A] px-6 py-2 text-sm text-[#B9BAC1]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <p className="mt-2 text-sm text-[#92929E]">
              방장 @{room.host.nickname} · {participants}/{room.maxParticipants}명 참여
            </p>
          </div>
        </div>

        {/* 대기 화면에서만 투표 만들기 버튼 표시 */}
        {isWaiting && (
          <button
            type="button"
            disabled
            title="투표 생성 기능은 추후 연결 예정"
            className="flex h-[44px] shrink-0 items-center justify-center gap-2 rounded-[8px] bg-primary-normal px-[16px] text-[16px] font-normal text-static-white"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            투표 만들기
          </button>
        )}
      </section>

      {/* 2. 영상 및 채팅 전체 레이아웃 */}
      <div className="grid grid-cols-1 items-stretch gap-[32px] lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
        {/* 왼쪽 영역 */}
        <div className="min-w-0">
          {/* 유튜브 영상 영역 */}
          <div className="relative aspect-video overflow-hidden rounded-[20px] bg-black">
            <img
              src={room.videoThumbnailUrl}
              alt={room.videoTitle}
              className="h-full w-full object-cover"
            />

            {/* 유튜브 재생 버튼 */}
            <div
              aria-hidden="true"
              className="absolute top-1/2 left-1/2 flex h-[56px] w-[82px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[16px] bg-[#FF0000]"
            >
              <svg width="36" height="36" viewBox="0 0 24 24" fill="white">
                <path d="M8 5v14l12-7z" />
              </svg>
            </div>
          </div>

          {/* 3. 리액션 버튼 */}
          <div className="mt-3 flex items-center gap-3">
            {REACTIONS.map((reaction, index) => (
              <button
                key={reaction}
                type="button"
                aria-label={REACTION_LABELS[index]}
                aria-pressed={selectedReaction === reaction}
                onClick={() => setSelectedReaction(reaction)}
                className={`flex h-12 w-14 items-center justify-center rounded-[12px] transition-colors ${
                  selectedReaction === reaction ? 'bg-[#503044]' : 'bg-[#17171C] hover:bg-[#303039]'
                }`}
              >
                <img src={reaction} alt="" className="size-7 object-contain" />
              </button>
            ))}
          </div>

          {/* 4. 투표 영역 */}
          <section className="mt-4 rounded-[16px] bg-[#17171C] p-5">
            {/* 투표 상태 및 참여 인원 */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs text-[#92929E]">
                <span className="rounded-full bg-[#22222A] px-3 py-1">
                  {isVoteEnded ? '투표 종료' : '투표 진행 중'}
                </span>

                <span>투표 참여 120명</span>

                {/* 투표 종료 후 타이머 숨김 */}
                {!isVoteEnded && (
                  <span className="flex items-center gap-1">
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#FF376F"
                      strokeWidth="1.5"
                    >
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v5l3 2" />
                    </svg>
                    8:22
                  </span>
                )}
              </div>

              {/* 투표 페이지 표시 */}
              <div className="flex items-center gap-4 text-sm text-[#92929E]">
                {!isVoteEnded && (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" />
                  </svg>
                )}

                <img src={arrowIcon} alt="" className="size-4 rotate-180" />

                <span>1 / 3</span>

                <img src={arrowIcon} alt="" className="size-4" />
              </div>
            </div>

            {/* 투표 질문 */}
            <h2 className="mb-4 text-base font-semibold text-white">
              다음 하이라이트 파트, 센터에 서는 멤버는?
            </h2>

            {/* 투표 선택지 */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {VOTE_OPTIONS.map((option, index) => (
                <button
                  key={option.label}
                  type="button"
                  disabled={isVoteEnded}
                  aria-pressed={selectedVote === index}
                  onClick={() => setSelectedVote(index)}
                  className={`relative h-[40px] overflow-hidden rounded-[8px] bg-[#22222A] text-sm ${
                    selectedVote === index ? 'ring-1 ring-[#FF376F]' : ''
                  }`}
                >
                  {/* 투표 진행 바 */}
                  <div
                    className={`absolute inset-y-0 left-0 rounded-[8px] ${
                      index === 0 ? 'bg-[#7B0929]' : 'bg-[#32323B]'
                    }`}
                    style={{
                      width: `${option.percent}%`,
                    }}
                  />

                  <div className="relative z-10 flex h-full items-center justify-between px-3">
                    <span className="text-[#E4E4EA]">{option.label}</span>

                    <span className={index === 0 ? 'text-[#FF376F]' : 'text-[#B9BAC1]'}>
                      {option.percent}%
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* 5. 오른쪽 채팅 영역 */}
        <aside className="flex min-h-[500px] min-w-0 flex-col overflow-hidden rounded-[16px] bg-[#17171C]">
          {/* 채팅 헤더 */}
          <div className="flex items-center justify-between border-b border-[#22222A] px-5 py-5">
            <h2 className="text-base font-semibold text-white">채팅 다시보기</h2>

            <div className="flex items-center gap-2 text-sm text-[#B9BAC1]">
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <circle cx="9" cy="7" r="3" />

                <path d="M3 20v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M17 13a5 5 0 0 1 4 5v2" />
              </svg>

              <span>100</span>

              <img src={arrowIcon} alt="" className="size-4" />
            </div>
          </div>

          {/* 채팅 메시지 목록 */}
          <div className="flex min-h-0 flex-1 flex-col gap-[40px] overflow-y-auto p-5">
            {messages.map((item, index) => (
              <div key={index} className="flex items-start gap-3">
                {/* 프로필 */}
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#8052FF] text-xs text-white">
                  {item.nickname.slice(0, 1)}
                </span>

                {/* 닉네임 및 메시지 */}
                <div className="min-w-0">
                  <p className="mb-1 text-xs text-[#AC91FF]">@{item.nickname}</p>

                  <p className="break-words text-sm text-[#D5D5DD]">{item.text}</p>
                </div>
              </div>
            ))}
          </div>

          {/* 6. 채팅 입력창 */}
          <div className="p-4">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                sendMessage();
              }}
              className="flex min-h-[48px] items-center gap-2 rounded-[8px] border border-[#595B64] bg-[#22222A] px-4 py-3 focus-within:border-[#FF376F]"
            >
              <input
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="메시지를 입력해보세요"
                className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-[#B9BAC1]"
              />

              <button type="submit" aria-label="메시지 전송" className="shrink-0 text-[#FF376F]">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m22 2-7 20-4-9-9-4 20-7Z" />
                  <path d="M22 2 11 13" />
                </svg>
              </button>
            </form>
          </div>
        </aside>
      </div>
    </main>
  );
};
