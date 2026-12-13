import { useId, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { ParticipantListPopover } from '@/features/room/components/ParticipantListPopover';
import { RoomEndedDialog } from '@/features/room/components/RoomEndedDialog';
import { useRoomParticipants } from '@/features/room/hooks/useRoomParticipants';
import { useRoomSocket } from '@/features/room/hooks/useRoomSocket';
import type { RoomPageState } from '@/features/room/types/roomEntry';
import { getErrorMessage } from '@/shared/api/getErrorMessage';
import { Button } from '@/shared/ui/Button';

const STATUS_TEXT = {
  SCHEDULED: '시작 전 대기 중',
  LIVE: '라이브 진행 중',
  ENDED: '종료된 시청방입니다.',
  DELETED: '방장이 시청방을 삭제했습니다.',
};

// shortcut: shows only connection state and room events until the room UI is designed.
export const WatchingRoomContent = () => {
  const { roomId = '' } = useParams();
  const entry = (useLocation().state as RoomPageState | null)?.entry;
  const { connection, status, participants, error } = useRoomSocket(roomId, entry);
  const members = useRoomParticipants(roomId, connection === 'connected', participants);
  const navigate = useNavigate();
  const participantListId = useId();
  const [isParticipantListOpen, setIsParticipantListOpen] = useState(false);
  const [isEndedDialogDismissed, setIsEndedDialogDismissed] = useState(false);

  return (
    <main className="flex flex-col gap-3 py-12">
      <p className="typo-body-large text-label-strong">
        {connection === 'connected'
          ? '연결됨'
          : connection === 'connecting'
            ? '연결 중...'
            : '연결 종료'}
      </p>
      {status && <p className="typo-body-large text-label-neutral">{STATUS_TEXT[status]}</p>}
      {participants !== undefined && (
        <p className="typo-body-large text-label-neutral">
          {status === 'SCHEDULED' ? '대기' : '시청'} 인원 {participants}명
        </p>
      )}
      {members.data && (
        <div className="relative w-fit">
          <Button
            variant="secondary"
            className="w-fit"
            aria-expanded={isParticipantListOpen}
            aria-controls={participantListId}
            onClick={() => setIsParticipantListOpen((open) => !open)}
          >
            참여자 목록
          </Button>
          {isParticipantListOpen && (
            <ParticipantListPopover
              id={participantListId}
              participants={members.data}
              onClose={() => setIsParticipantListOpen(false)}
              className="absolute top-full left-0 mt-2"
            />
          )}
        </div>
      )}
      {members.error && (
        <p role="alert" className="typo-body-large text-status-negative">
          {getErrorMessage(members.error)}
        </p>
      )}
      {error && (
        <p role="alert" className="typo-body-large text-status-negative">
          {error}
        </p>
      )}
      {/* Unmounting the page calls the leave API (useRoomSocket cleanup). */}
      <Button variant="secondary" className="w-fit" onClick={() => navigate('/')}>
        나가기
      </Button>
      {status === 'ENDED' && !isEndedDialogDismissed && (
        // shortcut: 다시보기 화면 라우트가 없어 '다시보기로 이동'은 비활성, 라우트 생기면 onReplay 연결
        <RoomEndedDialog
          onClose={() => setIsEndedDialogDismissed(true)}
          onLeave={() => navigate('/')}
        />
      )}
    </main>
  );
};
