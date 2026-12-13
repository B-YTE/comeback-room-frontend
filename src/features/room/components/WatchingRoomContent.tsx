import { useEffect, useId, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';

import arrowIcon from '@/assets/mypage/arrow.svg';
import heart from '@/assets/room/heart.png';
import laugh from '@/assets/room/Laugh.png';
import surprise from '@/assets/room/surprise.png';
import fire from '@/assets/room/fire.png';
import clap from '@/assets/room/clap.png';

import { ParticipantListPopover } from '@/features/room/components/ParticipantListPopover';
import { RoomEndedDialog } from '@/features/room/components/RoomEndedDialog';
import { useRoomParticipants } from '@/features/room/hooks/useRoomParticipants';
import { useRoomSocket } from '@/features/room/hooks/useRoomSocket';
import { getRoomDetail } from '@/features/room/api/roomEntry';
import type { RoomPageState } from '@/features/room/types/roomEntry';

import {
  CreateVoteDialog,
  type CreateVoteValues,
} from '@/features/vote/components/CreateVoteDialog';

import {
  usePolls,
  useCreatePoll,
  useVotePoll,
  useDeletePoll,
} from '@/features/vote/hooks/usePolls';

import { getErrorMessage } from '@/shared/api/getErrorMessage';

const REACTIONS = [heart, laugh, surprise, fire, clap];
const REACTION_LABELS = ['하트', '웃음', '놀람', '불꽃', '박수'];

export const WatchingRoomContent = () => {
  const { roomId = '' } = useParams();
  const numericRoomId = Number(roomId);
  const navigate = useNavigate();

  const entry = (useLocation().state as RoomPageState | null)?.entry;

  const {
    connection,
    status,
    participants,
    error,
    messages,
    isChatLoading,
    chatError,
    chatHistoryError,
    sendChat,
  } = useRoomSocket(roomId, entry);

  const members = useRoomParticipants(roomId, connection === 'connected', participants);

  const participantListId = useId();

  const [isParticipantListOpen, setIsParticipantListOpen] = useState(false);
  const [isEndedDialogDismissed, setIsEndedDialogDismissed] = useState(false);
  const [isVoteDialogOpen, setIsVoteDialogOpen] = useState(false);
  const [pollIndex, setPollIndex] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const [chatInput, setChatInput] = useState('');
  const chatListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = chatListRef.current;

    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const roomDetail = useQuery({
    queryKey: ['room-detail', roomId],
    queryFn: () => getRoomDetail({ id: roomId, source: 'backend' }),
    enabled: Number.isSafeInteger(numericRoomId) && numericRoomId > 0,
  });

  const detail = roomDetail.data;
  const roomStatus = status ?? detail?.status;
  const isWaiting = roomStatus === 'SCHEDULED';

  const canInteract =
    connection === 'connected' && (roomStatus === 'SCHEDULED' || roomStatus === 'LIVE');

  const canManagePoll = Boolean(detail?.isHost) && canInteract;

  const polls = usePolls(numericRoomId);
  const createPollMutation = useCreatePoll(numericRoomId);
  const votePollMutation = useVotePoll(numericRoomId);
  const deletePollMutation = useDeletePoll(numericRoomId);

  const pollList = polls.data ?? [];

  const currentIndex = Math.min(pollIndex, Math.max(0, pollList.length - 1));

  const currentPoll = pollList[currentIndex];

  const hasVoted = currentPoll?.pollOptions.some((option) => option.isSelected) ?? false;

  const expires = currentPoll ? new Date(currentPoll.expiresAt).getTime() : 0;

  const remainingSeconds = Number.isFinite(expires)
    ? Math.max(0, Math.ceil((expires - now) / 1000))
    : 0;

  const isVoteEnded =
    currentPoll?.status === 'ENDED' || (Number.isFinite(expires) && remainingSeconds === 0);

  const countdown =
    `${Math.floor(remainingSeconds / 60)}:` + String(remainingSeconds % 60).padStart(2, '0');

  const handleCreatePoll = (values: CreateVoteValues) => {
    if (!canManagePoll || createPollMutation.isPending) return;

    createPollMutation.mutate(
      {
        question: values.question,
        pollOptions: values.options.map((option) => ({
          content: option.value,
        })),
        durationMinutes: values.deadlineMinutes,
      },
      {
        onSuccess: () => {
          setIsVoteDialogOpen(false);
          setPollIndex(0);
        },
      },
    );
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
              <h1 className="text-[32px] font-bold text-white">{detail?.title ?? '시청방'}</h1>

              {/* 시청방 태그 */}
              {!isWaiting && (
                <div className="flex flex-wrap items-center gap-3">
                  {(detail?.tags ?? []).map((tag) => (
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
              방장 @{detail?.host.nickname ?? '-'}
              {' · '}
              {participants ?? detail?.currentParticipants ?? 0}명 참여
            </p>
          </div>
        </div>

        {/* 방장에게만 투표 만들기 버튼 표시 */}
        {canManagePoll && (
          <button
            type="button"
            onClick={() => {
              createPollMutation.reset();
              setIsVoteDialogOpen(true);
            }}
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

      {/* 연결 오류가 있는 경우에만 표시 */}
      {connection !== 'connected' && (
        <p className="mb-4 text-[#92929E]">
          {connection === 'connecting' ? '연결 중...' : '연결 종료'}
        </p>
      )}

      {(error || roomDetail.error || status === 'DELETED') && (
        <p role="alert" className="mb-4 text-status-negative">
          {error ||
            (roomDetail.error
              ? getErrorMessage(roomDetail.error)
              : '방장이 시청방을 삭제했습니다.')}
        </p>
      )}

      {/* 2. 영상 및 채팅 전체 레이아웃 */}
      <div className="grid grid-cols-1 items-stretch gap-[32px] lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
        {/* 왼쪽 영역 */}
        <div className="min-w-0">
          {/* 유튜브 영상 영역 */}
          <div className="relative aspect-video overflow-hidden rounded-[20px] bg-black">
            {detail?.videoThumbnailUrl && (
              <img
                src={detail.videoThumbnailUrl}
                alt={detail.videoTitle}
                className="h-full w-full object-cover"
              />
            )}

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
                disabled
                className="flex h-12 w-14 items-center justify-center rounded-[12px] transition-colors bg-[#17171C]"
              >
                <img src={reaction} alt="" className="size-7 object-contain" />
              </button>
            ))}
          </div>

          {/* 4. 투표 영역 */}
          <section className="mt-4 rounded-[16px] bg-[#17171C] p-5">
            {polls.isLoading && <p className="text-[#92929E]">투표 목록을 불러오는 중...</p>}

            {polls.isError && (
              <p role="alert" className="text-status-negative">
                {getErrorMessage(polls.error)}
              </p>
            )}

            {polls.isSuccess && pollList.length === 0 && (
              <p className="text-[#92929E]">아직 생성된 투표가 없습니다.</p>
            )}

            {currentPoll && (
              <>
                {/* 투표 상태 및 참여 인원 */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs text-[#92929E]">
                    <span className="rounded-full bg-[#22222A] px-3 py-1">
                      {isVoteEnded ? '투표 종료' : '투표 진행 중'}
                    </span>

                    <span>투표 참여 {currentPoll.totalVoteCount}명</span>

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
                        {countdown}
                      </span>
                    )}
                  </div>

                  {/* 투표 페이지 표시 */}
                  <div className="flex items-center gap-4 text-sm text-[#92929E]">
                    {/* 투표 삭제 */}
                    {canManagePoll && !isVoteEnded && (
                      <button
                        type="button"
                        aria-label="투표 삭제"
                        disabled={deletePollMutation.isPending}
                        onClick={() => {
                          if (window.confirm('이 투표를 삭제하시겠습니까?')) {
                            deletePollMutation.mutate(currentPoll.pollId);
                          }
                        }}
                      >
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
                      </button>
                    )}

                    <button
                      type="button"
                      aria-label="이전 투표"
                      disabled={currentIndex === 0}
                      onClick={() => setPollIndex(currentIndex - 1)}
                      className="disabled:opacity-30"
                    >
                      <img src={arrowIcon} alt="" className="size-4 rotate-180" />
                    </button>

                    <span>
                      {currentIndex + 1} / {pollList.length}
                    </span>

                    <button
                      type="button"
                      aria-label="다음 투표"
                      disabled={currentIndex >= pollList.length - 1}
                      onClick={() => setPollIndex(currentIndex + 1)}
                      className="disabled:opacity-30"
                    >
                      <img src={arrowIcon} alt="" className="size-4" />
                    </button>
                  </div>
                </div>

                {/* 투표 질문 */}
                <h2 className="mb-4 text-base font-semibold text-white">{currentPoll.question}</h2>

                {/* 투표 선택지 */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {currentPoll.pollOptions.map((option, index) => {
                    const percent =
                      currentPoll.totalVoteCount > 0
                        ? Math.round((option.voteCount / currentPoll.totalVoteCount) * 100)
                        : 0;

                    return (
                      <button
                        key={option.pollOptionId}
                        type="button"
                        disabled={
                          !canInteract || isVoteEnded || hasVoted || votePollMutation.isPending
                        }
                        aria-pressed={option.isSelected}
                        onClick={() =>
                          votePollMutation.mutate({
                            pollId: currentPoll.pollId,
                            pollOptionId: option.pollOptionId,
                          })
                        }
                        className={`relative h-[40px] overflow-hidden rounded-[8px] bg-[#22222A] text-sm ${
                          option.isSelected ? 'ring-1 ring-[#FF376F]' : ''
                        }`}
                      >
                        {/* 투표 진행 바 */}
                        <div
                          className={`absolute inset-y-0 left-0 rounded-[8px] ${
                            option.isSelected ? 'bg-[#7B0929]' : 'bg-[#32323B]'
                          }`}
                          style={{
                            width: `${percent}%`,
                          }}
                        />

                        <div className="relative z-10 flex h-full items-center justify-between px-3">
                          <span className="text-[#E4E4EA]">
                            {String.fromCharCode(65 + index)}. {option.content}
                          </span>

                          <span className={option.isSelected ? 'text-[#FF376F]' : 'text-[#B9BAC1]'}>
                            {percent}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {votePollMutation.isError && (
              <p role="alert" className="mt-3 text-status-negative">
                {getErrorMessage(votePollMutation.error)}
              </p>
            )}

            {deletePollMutation.isError && (
              <p role="alert" className="mt-3 text-status-negative">
                {getErrorMessage(deletePollMutation.error)}
              </p>
            )}
          </section>
        </div>

        {/* 5. 오른쪽 채팅 영역 */}
        <aside className="flex min-h-[500px] min-w-0 flex-col overflow-hidden rounded-[16px] bg-[#17171C]">
          {/* 채팅 헤더 */}
          <div className="flex items-center justify-between border-b border-[#22222A] px-5 py-5">
            <h2 className="text-base font-semibold text-white">실시간 채팅</h2>

            <div className="relative">
              <button
                type="button"
                disabled={!members.data}
                aria-expanded={isParticipantListOpen}
                aria-controls={participantListId}
                onClick={() => setIsParticipantListOpen((open) => !open)}
                className="flex items-center gap-2 text-sm text-[#B9BAC1]"
              >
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

                <span>{participants ?? detail?.currentParticipants ?? 0}</span>

                <img src={arrowIcon} alt="" className="size-4" />
              </button>

              {isParticipantListOpen && members.data && (
                <ParticipantListPopover
                  id={participantListId}
                  participants={members.data}
                  onClose={() => setIsParticipantListOpen(false)}
                  className="absolute top-full right-0 z-20 mt-2"
                />
              )}
            </div>
          </div>

          {/* 채팅 메시지 목록 */}
          <div
            ref={chatListRef}
            className="flex min-h-0 flex-1 flex-col gap-[40px] overflow-y-auto p-5"
            style={{ maxHeight: '650px' }}
          >
            {members.error && (
              <p role="alert" className="text-status-negative">
                {getErrorMessage(members.error)}
              </p>
            )}

            {isChatLoading && <p className="text-sm text-[#92929E]">채팅을 불러오는 중...</p>}

            {chatHistoryError && (
              <p role="alert" className="text-status-negative">
                {chatHistoryError}
              </p>
            )}

            {!isChatLoading && !chatHistoryError && messages.length === 0 && (
              <p className="text-sm text-[#92929E]">첫 번째 채팅을 남겨보세요!</p>
            )}

            {messages.map((message) => {
              const minutes = Math.floor(message.videoPositionSecond / 60);
              const seconds = message.videoPositionSecond % 60;

              const chatTime =
                String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');

              return (
                <div key={message.chatId} className="flex items-start gap-3">
                  {/* 프로필 이미지 */}
                  {message.sender.profileImageUrl ? (
                    <img
                      src={message.sender.profileImageUrl}
                      alt=""
                      className="h-9 w-9 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#32323B] text-sm text-white">
                      {(message.sender.nickname ?? '?').slice(0, 1)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    {/* 닉네임 및 채팅 시간 */}
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-white">
                        {message.sender.nickname ?? '알 수 없는 사용자'}
                      </span>

                      {message.sender.isHost && (
                        <span className="rounded-[4px] bg-[#7B0929] px-2 py-1 text-xs text-[#FF376F]">
                          방장
                        </span>
                      )}

                      <span className="text-xs text-[#92929E]">{chatTime}</span>
                    </div>

                    {/* 실제 채팅 내용 */}
                    <p className="text-sm break-words whitespace-pre-wrap text-[#E4E4EA]">
                      {message.content}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 6. 채팅 입력창 */}
          <div className="p-4">
            {chatError && (
              <p role="alert" className="mb-2 text-sm text-status-negative">
                {chatError}
              </p>
            )}

            <form
              onSubmit={(event) => {
                event.preventDefault();

                if (!canInteract || !chatInput.trim()) return;

                const sent = sendChat(chatInput);

                if (sent) {
                  setChatInput('');
                }
              }}
              className="flex min-h-[48px] items-center gap-2 rounded-[8px] border border-[#595B64] bg-[#22222A] px-4 py-3 focus-within:border-[#FF376F]"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(event) => setChatInput(event.target.value)}
                maxLength={200}
                disabled={!canInteract}
                placeholder="메시지를 입력해보세요"
                aria-label="채팅 메시지"
                className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-[#B9BAC1]"
              />

              <button
                type="submit"
                disabled={!canInteract || !chatInput.trim()}
                aria-label="메시지 전송"
                className="shrink-0 text-[#FF376F] disabled:opacity-40"
              >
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

      {/* 투표 생성 팝업 */}
      {isVoteDialogOpen && canManagePoll && (
        <>
          <CreateVoteDialog
            onClose={() => {
              setIsVoteDialogOpen(false);
              createPollMutation.reset();
            }}
            onSubmit={handleCreatePoll}
            isPending={createPollMutation.isPending}
          />

          {createPollMutation.isError && (
            <p role="alert" className="text-status-negative">
              {getErrorMessage(createPollMutation.error)}
            </p>
          )}
        </>
      )}

      {/* 시청방 종료 팝업 */}
      {status === 'ENDED' && !isEndedDialogDismissed && (
        <RoomEndedDialog
          onClose={() => setIsEndedDialogDismissed(true)}
          onLeave={() => navigate('/')}
        />
      )}
    </main>
  );
};
