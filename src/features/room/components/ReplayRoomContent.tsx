import { RoomReport } from '@/features/report/components/RoomReport';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getPolls } from '@/features/vote/api/polls';
import { getErrorMessage } from '@/shared/api/getErrorMessage';
import { useAuthStore } from '@/stores/useAuthStore';
import { useRoomChats } from '../hooks/useRoomChats';
import { RecordedReactions } from '@/features/report/components/RecordedReactions';
import { useRoomReport } from '@/features/report/hooks/useRoomReport';
import type { RoomSnapshot } from '../types/roomEntry';
import { YouTubePlayer } from './YouTubePlayer';
import { RoomChatMessage } from './RoomChatMessage';
import back from '@/assets/replay/IconBack.svg';
import share from '@/assets/replay/IconShare.svg';
import clock from '@/assets/replay/IconClock.svg';
import users from '@/assets/replay/IconUsers.svg';
import lock from '@/assets/replay/IconLock.svg';
import prev from '@/assets/replay/PollPrev.svg';
import next from '@/assets/replay/PollNext.svg';
import { ReplayShareDialog } from './ReplayShareDialog';

function useReplayPolls(roomId: number) {
  const sessionId = useAuthStore((s) => s.sessionId);
  const query = useQuery({
    queryKey: ['replay-polls', sessionId, roomId],
    queryFn: ({ signal }) => getPolls(roomId, signal),
    retry: false,
    gcTime: 0,
  });
  const [index, setIndex] = useState(0);
  return { query, index, setIndex };
}

function ReplayPoll({
  polls,
  archived = false,
}: {
  polls: ReturnType<typeof useReplayPolls>;
  archived?: boolean;
}) {
  const { query, index, setIndex } = polls;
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

  const best = Math.max(0, ...poll.pollOptions.map((o) => o.voteCount));
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 typo-title-20-regular text-label-neutral">
        {archived ? (
          <h3 className="mr-auto typo-heading-bold-24 text-label-strong">투표 결과</h3>
        ) : (
          <span className="rounded-full bg-background-elevated px-4 py-1">
            {poll.status === 'ENDED' ? '투표 종료' : '투표 진행 중'}
          </span>
        )}
        <span>
          {archived ? poll.totalVoteCount + '명 참여' : '투표 참여 ' + poll.totalVoteCount + '명'}
        </span>
        <div className={`flex items-center gap-3 ${archived ? '' : 'ml-auto'}`}>
          <button
            type="button"
            aria-label="이전 투표"
            disabled={current === 0}
            className="disabled:opacity-30"
            onClick={() => setIndex(current - 1)}
          >
            <img src={prev} alt="" className="size-6.25" />
          </button>
          {current + 1} / {list.length}
          <button
            type="button"
            aria-label="다음 투표"
            disabled={current === list.length - 1}
            className="disabled:opacity-30"
            onClick={() => setIndex(current + 1)}
          >
            <img src={next} alt="" className="size-6.25" />
          </button>
        </div>
      </div>
      <p className={archived ? 'typo-title-20-regular' : 'typo-heading-bold-24'}>{poll.question}</p>
      <ul className={`grid gap-5 ${archived ? '' : 'sm:grid-cols-2'}`}>
        {poll.pollOptions.map((o, i) => {
          const percent = poll.totalVoteCount
            ? Math.round((o.voteCount * 100) / poll.totalVoteCount)
            : 0;
          const winner = best > 0 && o.voteCount === best;
          const fill = archived
            ? winner
              ? 'bg-purple-900'
              : 'bg-gray-600'
            : winner
              ? 'bg-pink-900'
              : 'bg-[#32323B]';
          return (
            <li
              key={o.pollOptionId}
              title={o.voteCount + '표'}
              className={`relative flex items-center justify-between gap-2 overflow-hidden rounded-medium bg-background-elevated px-4 py-2 typo-title-20-regular ${archived ? 'min-h-13.5' : 'min-h-12'}`}
            >
              <div
                className={`absolute inset-y-0 left-0 rounded-medium ${fill}`}
                style={{ width: percent + '%' }}
              />
              <span className="relative">
                {!archived && String.fromCharCode(65 + i) + '. '}
                {o.content}
              </span>
              <span
                className={`relative shrink-0 ${winner && !archived ? 'text-pink-400' : 'text-label-neutral'}`}
              >
                <span className="sr-only">{o.voteCount}표 </span>
                {percent}%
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
  const playerRef = useRef<HTMLDivElement>(null);
  const seek = useRef<((seconds: number) => void) | null>(null);
  const [notice, setNotice] = useState('');
  const time = useRef<(() => number) | null>(null);
  const [position, setPosition] = useState(0);
  const chatList = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const chats = useRoomChats(detail.roomId, true);
  const { hasMore, isLoading, error: chatError, loadMore } = chats;

  // 재생 위치 기준으로 걸러야 하므로 남은 채팅 기록을 모두 불러온다.
  useEffect(() => {
    if (hasMore && !isLoading && !chatError) void loadMore();
  }, [hasMore, isLoading, chatError, loadMore]);

  // 초 단위로만 갱신해 리렌더링을 1초에 한 번으로 제한한다.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const seconds = time.current?.();
      if (seconds != null && Number.isFinite(seconds)) setPosition(Math.floor(seconds));
    }, 250);
    return () => window.clearInterval(timer);
  }, []);

  // 영상 시간이 없는 채팅(재생 전 채팅)은 0초로 보고, 장면 이동이 있었던 방도 영상 시간 순으로 보여 준다.
  const chatTime = (seconds: number | null | undefined) =>
    seconds != null && Number.isFinite(seconds) ? seconds : 0;
  const visibleMessages = chats.messages
    .filter((message) => chatTime(message.videoPositionSecond) <= position)
    .sort(
      (a, b) =>
        chatTime(a.videoPositionSecond) - chatTime(b.videoPositionSecond) || a.chatId - b.chatId,
    );

  // 사용자가 위로 스크롤해 지난 채팅을 보는 중이 아니면 새 채팅을 따라 내려간다.
  useLayoutEffect(() => {
    const list = chatList.current;
    if (list && stickToBottom.current) list.scrollTop = list.scrollHeight;
  }, [visibleMessages.length, position]);

  const polls = useReplayPolls(detail.roomId);
  const query = useRoomReport(detail.roomId);
  const report = query.isSuccess && query.data.reportStatus === 'COMPLETED' ? query.data : null;
  const total = report?.totalParticipants ?? detail.totalParticipants;
  const participants =
    total != null && Number.isSafeInteger(total) && total >= 0
      ? total.toLocaleString('ko-KR')
      : null;
  return (
    <div
      data-replay-room
      className="max-sm:-mx-16 max-sm:w-screen max-sm:px-6 w-full break-all pt-8 sm:pt-18.75 pb-42 text-label-normal"
    >
      <header className="mb-10 flex items-start gap-3 sm:items-center sm:gap-8">
        <button
          type="button"
          aria-label="뒤로가기"
          onClick={() => navigate('/')}
          className="grid size-13.5 shrink-0 place-items-center rounded-medium bg-background-elevated"
        >
          <img src={back} alt="" className="size-8" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="typo-heading-h1 sm:typo-display-medium text-label-strong">
            {detail.title}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-label-assistive typo-title-18-regular">
            <span className="rounded-full bg-purple-900 px-4 py-1 typo-title-20-regular text-purple-300">
              다시보기
            </span>
            <span>
              방장 @{detail.host.nickname}
              {participants && ' · ' + participants + '명이 함께했던 순간'}
            </span>
          </div>
        </div>
        <div className="relative shrink-0">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={isShareOpen}
            onClick={() => setIsShareOpen(true)}
            className="flex items-center gap-2 rounded-full bg-background-elevated px-4 py-3 sm:px-8 typo-heading-regular text-label-neutral"
          >
            <img src={share} alt="" className="size-8" />
            <span className="max-sm:sr-only">공유하기</span>
          </button>
          {isShareOpen && (
            <ReplayShareDialog
              key={detail.roomId}
              detail={detail}
              onClose={() => setIsShareOpen(false)}
            />
          )}
        </div>
      </header>
      <div className="grid grid-cols-1 gap-9 lg:grid-cols-[minmax(0,1220fr)_minmax(0,537fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <div ref={playerRef} aria-label={detail.videoTitle || '다시보기 영상'} role="group">
            <YouTubePlayer mode="REPLAY" detail={detail} seek={seek} time={time} />
          </div>
          {report && <RecordedReactions data={report.reactionStatistics} />}
          <section
            aria-label="투표 결과"
            className="grid gap-5 rounded-extralarge bg-background-surface p-6"
          >
            <ReplayPoll polls={polls} />
          </section>
        </div>
        <aside className="flex min-w-0 flex-col rounded-extralarge bg-background-surface">
          <h2 className="flex h-22 items-center gap-3 border-b border-line-subtle px-6 typo-heading-bold-24">
            <span>채팅 다시보기</span>
            {participants && (
              <span className="flex items-center gap-1 typo-title-20-regular text-label-neutral">
                <img src={users} alt="참여 인원" className="size-5.5" />
                {participants}
              </span>
            )}
          </h2>
          <p className="mx-6 mt-4 mb-5 flex items-center gap-2 rounded-medium bg-background-elevated px-4 py-2.5 typo-title-18-regular text-label-assistive">
            <img src={clock} className="size-5" alt="" />
            채팅 시간을 누르면 해당 장면으로 이동해요
          </p>
          <div
            ref={chatList}
            onScroll={(event) => {
              const list = event.currentTarget;
              stickToBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
            }}
            className="flex h-120 flex-col gap-7 overflow-y-auto px-6 py-3 lg:h-0 lg:flex-1 lg:[contain:size]"
          >
            {visibleMessages.map((message) => (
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
            {chats.messages.length > 0 && !visibleMessages.length && (
              <p className="text-label-assistive">영상을 재생하면 그 시점의 채팅이 올라와요</p>
            )}
            {!chats.isLoading && chats.error && (
              <button onClick={() => void chats.loadMore()}>채팅 다시 불러오기</button>
            )}
          </div>

          <p
            role="status"
            className="flex min-h-24.5 items-center gap-3 border-t border-line-subtle px-7 typo-title-18-regular text-label-assistive"
          >
            <img src={lock} className="size-5.5" alt="" />
            {notice || '다시보기에서는 채팅을 입력할 수 없어요'}
          </p>
        </aside>
      </div>
      <section className="mt-16 sm:mt-19">
        <h2 className="mb-10 flex flex-wrap items-center gap-5 typo-heading-h1 text-label-strong">
          함께 만든 순간들
          <span className="typo-title-20-regular text-label-neutral">시청방 참여 기록</span>
        </h2>
        <RoomReport
          query={query}
          onSceneSelect={(seconds) => {
            if (!seek.current) return false;
            try {
              seek.current(seconds);
            } catch {
              return false;
            }
            playerRef.current?.scrollIntoView({
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                ? 'instant'
                : 'smooth',
              block: 'start',
            });
            return true;
          }}
          archivedPoll={<ReplayPoll polls={polls} archived />}
        />
      </section>
    </div>
  );
}
