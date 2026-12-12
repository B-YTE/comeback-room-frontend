import { useLocation, useNavigate, useParams } from 'react-router-dom';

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
        <ul className="flex flex-col gap-2">
          {members.data.map((member) => (
            <li key={member.memberId} className="flex items-center gap-3">
              {member.profileImageUrl ? (
                <img
                  src={member.profileImageUrl}
                  alt=""
                  className="size-8 rounded-full object-cover"
                />
              ) : (
                <span className="flex size-8 items-center justify-center rounded-full bg-accent-engagement-solid typo-caption text-static-white">
                  {member.nickname.slice(0, 2)}
                </span>
              )}
              <span className="typo-label-medium text-label-strong">{member.nickname}</span>
              {member.isHost && <span className="typo-caption text-primary-normal">방장</span>}
            </li>
          ))}
        </ul>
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
    </main>
  );
};
