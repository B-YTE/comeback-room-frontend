import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getPolls } from '@/features/vote/api/polls';
import { getErrorMessage } from '@/shared/api/getErrorMessage';
import { useAuthStore } from '@/stores/useAuthStore';
import { useRoomChats } from '../hooks/useRoomChats';
import { roomTime, formatDuration } from '../api/roomMapping';
import type { RoomSnapshot } from '../types/roomEntry';
import { YouTubePlayer } from './YouTubePlayer';
import { RoomChatMessage } from './RoomChatMessage';
import arrowIcon from '@/assets/mypage/arrow.svg';
import kakao from '@/assets/room/kakao.svg';
import instagram from '@/assets/room/instagram.svg';

function date(value: string) {
  const d = new Date(roomTime(value));
  return Number.isFinite(d.getTime())
    ? d.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })
    : '확인 불가';
}

function ReplayPolls({ roomId }: { roomId: number }) {
  const sessionId = useAuthStore((s) => s.sessionId);
  const query = useQuery({
    queryKey: ['replay-polls', sessionId, roomId],
    queryFn: ({ signal }) => getPolls(roomId, signal),
    retry: false,
    gcTime: 0,
  });
  const [index, setIndex] = useState(0);
  if (query.isPending) return <p>투표 결과를 불러오는 중…</p>;
  if (query.isError)
    return (
      <p role="alert">
        {getErrorMessage(query.error)}{' '}
        <button onClick={() => void query.refetch()}>투표 다시 불러오기</button>
      </p>
    );
  const list = query.data;
  const current = Math.min(index, list.length - 1);
  const poll = list[current];
  if (!poll) return <p>기록된 투표가 없습니다.</p>;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[#B9BAC1]">
        <span>
          {poll.status === 'ENDED' ? '투표 종료' : '투표 진행 중'} · 투표 참여 {poll.totalVoteCount}
          명
        </span>
        <div className="flex items-center gap-3">
          <button
            aria-label="이전 투표"
            disabled={current === 0}
            className="disabled:opacity-30"
            onClick={() => setIndex(current - 1)}
          >
            <img src={arrowIcon} alt="" className="size-4 rotate-180" />
          </button>
          {current + 1} / {list.length}
          <button
            aria-label="다음 투표"
            disabled={current === list.length - 1}
            className="disabled:opacity-30"
            onClick={() => setIndex(current + 1)}
          >
            <img src={arrowIcon} alt="" className="size-4" />
          </button>
        </div>
      </div>
      <h2 className="mb-4 font-semibold text-white">{poll.question}</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {poll.pollOptions.map((option) => {
          const percent = poll.totalVoteCount
            ? Math.round((option.voteCount / poll.totalVoteCount) * 100)
            : 0;
          return (
            <li
              key={option.pollOptionId}
              className="relative flex justify-between gap-2 overflow-hidden rounded-lg bg-[#22222A] p-3 text-sm"
            >
              <div
                className="absolute inset-y-0 left-0 bg-[#32323B]"
                style={{ width: percent + '%' }}
              />
              <span className="relative">{option.content}</span>
              <span className="relative shrink-0">
                {option.voteCount}표 · {percent}%
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function ReplayRoomContent({ detail }: { detail: RoomSnapshot }) {
  const navigate = useNavigate();
  const [isShareOpen, setIsShareOpen] = useState(false);
  const seek = useRef<((seconds: number) => void) | null>(null);
  const [notice, setNotice] = useState('');
  const chats = useRoomChats(detail.roomId, true);
  const total =
    Number.isSafeInteger(detail.totalParticipants) &&
    detail.totalParticipants != null &&
    detail.totalParticipants >= 0
      ? detail.totalParticipants + '명'
      : '확인 불가';
  const count = chats.error
    ? '조회 실패'
    : !chats.complete
      ? '집계 전'
      : chats.messages.length + '개';
  return (
    <main className="max-sm:-mx-16 max-sm:w-screen max-sm:px-[16px] w-full break-all pt-10 pb-24">
      {/* 1. 다시보기 제목 영역 */}
      <section className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          {/* 뒤로가기 */}
          <button
            type="button"
            aria-label="뒤로가기"
            onClick={() => navigate('/')}
            className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[8px] bg-[#22222A]"
          >
            <img src={arrowIcon} alt="" className="size-6 rotate-180 brightness-0 invert" />
          </button>

          <div>
            <h1 className="text-[32px] font-bold text-white">{detail.title}</h1>

            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-[#280B78] px-3 py-1 text-xs text-[#AC91FF]">
                다시보기
              </span>

              <p className="text-sm text-[#92929E]">
                방장 @{detail.host.nickname} · 참여 {total}
              </p>
              {detail.tags?.map((tag) => (
                <span key={tag} className="rounded-full bg-[#22222A] px-3 py-1 text-sm">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 공유하기 버튼 */}
        <div className="relative">
          <button
            type="button"
            aria-expanded={isShareOpen}
            onClick={() => setIsShareOpen(!isShareOpen)}
            className="flex items-center gap-2 rounded-full bg-[#22222A] px-5 py-3 text-sm text-[#B9BAC1]"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 16V3M7 8l5-5 5 5M5 12v9h14v-9" />
            </svg>
            공유하기
          </button>

          {/* 공유하기 팝업 UI */}
          {isShareOpen && (
            <div className="absolute right-0 top-full z-20 mt-3 w-[230px] rounded-[12px] border border-[#797B85] bg-[#17171C]/85 p-3">
              {/* 닫기 버튼 */}
              <div className="mb-3 flex justify-end">
                <button
                  type="button"
                  aria-label="공유창 닫기"
                  onClick={() => setIsShareOpen(false)}
                  className="text-[26px] text-[#B9BAC1]"
                >
                  ×
                </button>
              </div>

              {/* 카카오톡 공유하기 */}
              <button
                type="button"
                disabled
                className="mb-3 flex h-[40px] w-full items-center gap-3 rounded-[8px] bg-[#7B0929] px-3 text-[18px] tracking-tight whitespace-nowrap text-white"
              >
                <img src={kakao} alt="카카오톡" className="size-8 shrink-0 object-contain" />
                카카오톡으로 공유하기
              </button>

              {/* 인스타그램 공유하기 */}
              <button
                type="button"
                disabled
                className="flex h-[40px] w-full items-center gap-3 rounded-[8px] px-3 text-[18px] tracking-tight whitespace-nowrap text-white"
              >
                <img
                  src={instagram}
                  alt="인스타그램"
                  className="size-8 shrink-0 rounded-[3px] object-cover"
                />
                인스타로 공유하기
              </button>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
        <div className="min-w-0">
          <YouTubePlayer mode="REPLAY" detail={detail} seek={seek} />
          <div className="mb-5 flex items-center gap-3">
            {typeof detail.videoThumbnailUrl === 'string' && detail.videoThumbnailUrl && (
              <img
                src={detail.videoThumbnailUrl}
                alt=""
                className="aspect-video w-20 rounded-lg object-cover"
              />
            )}
            <div>
              <h2>
                {(typeof detail.videoTitle === 'string' && detail.videoTitle) ||
                  '영상 제목 확인 불가'}{' '}
                ·{' '}
                {Number.isFinite(detail.videoDurationSeconds) && detail.videoDurationSeconds > 0
                  ? formatDuration(detail.videoDurationSeconds)
                  : '길이 확인 불가'}
              </h2>
              <p className="text-sm text-[#B9BAC1]">
                {date(detail.startAt)} ~ {date(detail.endAt)} (KST)
              </p>
            </div>
          </div>
          <section aria-label="투표 결과" className="rounded-2xl bg-[#17171C] p-5">
            <ReplayPolls roomId={detail.roomId} />
          </section>
        </div>
        <aside className="flex min-h-96 min-w-0 flex-col rounded-2xl bg-[#17171C]">
          <h2 className="border-b border-[#22222A] p-5 font-semibold">채팅 다시보기</h2>
          <div className="flex max-h-[650px] flex-1 flex-col gap-6 overflow-y-auto p-5">
            {chats.messages.map((message) => (
              <RoomChatMessage
                key={message.chatId}
                message={message}
                onSeek={(seconds) => {
                  if (!seek.current) {
                    setNotice('영상을 불러온 후 다시 시도해 주세요.');
                    return;
                  }
                  setNotice('');
                  seek.current(seconds);
                }}
              />
            ))}
            {chats.isLoading && <p>채팅을 불러오는 중…</p>}
            {chats.error && <p role="alert">{chats.error}</p>}
            {chats.complete && !chats.messages.length && <p>기록된 채팅이 없습니다.</p>}
            {!chats.isLoading && (chats.hasMore || chats.error) && (
              <button onClick={() => void chats.loadMore()}>
                {chats.error ? '채팅 다시 불러오기' : '다음 채팅 불러오기'}
              </button>
            )}
          </div>
          <p role="status" className="p-4 text-sm text-[#B9BAC1]">
            {notice || '다시보기에서는 채팅을 입력할 수 없어요'}
          </p>
        </aside>
      </div>
      <section className="mt-14">
        <h2 className="mb-7 text-[26px] font-bold">함께 만든 순간들</h2>
        <dl className="grid gap-5 md:grid-cols-3">
          {[
            ['총 참여 인원', total],
            ['채팅 수', count],
            ['전체 리액션', null],
            ['시간대별 리액션', null],
            ['TOP 리액션', null],
            ['인기 장면', null],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-[#17171C] p-6">
              <dt className="mb-2 text-sm text-[#B9BAC1]">{label}</dt>
              <dd className={value ? 'text-xl font-bold' : 'text-[#92929E]'}>
                {value ?? '데이터 준비 중'}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
