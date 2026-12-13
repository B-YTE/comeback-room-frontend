import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { ParticipantListPopover } from '@/features/room/components/ParticipantListPopover';
import { RoomEndedDialog } from '@/features/room/components/RoomEndedDialog';
import { useRoomParticipants } from '@/features/room/hooks/useRoomParticipants';
import { useRoomSocket } from '@/features/room/hooks/useRoomSocket';
import { LiveRoomContent } from '@/features/room/components/LiveRoomContent';
import type { JoinedRoom } from '@/features/room/types/roomEntry';
import { getErrorMessage } from '@/shared/api/getErrorMessage';
import { Button } from '@/shared/ui/Button';

const STATUS_TEXT = {
  SCHEDULED: '시작 전 대기 중',
  LIVE: '라이브 진행 중',
  ENDED: '종료된 시청방입니다.',
  DELETED: '방장이 시청방을 삭제했습니다.',
};

export const WatchingRoomContent = ({
  session,
  onRetry,
}: {
  session: JoinedRoom;
  onRetry: () => void;
}) => {
  const { detail, entry } = session;
  const roomId = String(entry.roomId);
  const { connection, status = entry.status, participants, error } = useRoomSocket(roomId, entry);
  const members = useRoomParticipants(roomId, connection === 'connected', participants);
  const navigate = useNavigate();
  const participantListId = useId();
  const [isParticipantListOpen, setIsParticipantListOpen] = useState(false);
  const [isEndedDialogDismissed, setIsEndedDialogDismissed] = useState(false);

  return (
    <div className="flex flex-col gap-3 py-12">
      {(status === 'SCHEDULED' || status === 'LIVE') && connection !== 'closed' && (
        <LiveRoomContent
          room={detail}
          status={status}
          participants={participants ?? members.data?.length ?? detail.currentParticipants ?? 0}
        />
      )}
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
      {connection === 'closed' && error && (
        <Button className="w-fit" onClick={onRetry}>
          다시 시도
        </Button>
      )}
      {/* Unmounting the page calls the leave API (useRoomSocket cleanup). */}
      <Button variant="secondary" className="w-fit" onClick={() => navigate('/')}>
        나가기
      </Button>
      {status === 'ENDED' && !isEndedDialogDismissed && (
        // 실시간 종료 이벤트에서는 기존 종료 안내만 표시한다.
        <RoomEndedDialog
          onClose={() => setIsEndedDialogDismissed(true)}
          onLeave={() => navigate('/')}
        />
      )}
    </div>
  );
};
