import { useLocation, useParams } from 'react-router-dom';

import { useRoomSocket } from '@/features/room/hooks/useRoomSocket';
import type { RoomPageState } from '@/features/room/types/roomEntry';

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
      {error && (
        <p role="alert" className="typo-body-large text-status-negative">
          {error}
        </p>
      )}
    </main>
  );
};
