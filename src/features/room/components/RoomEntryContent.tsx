import { useEffect, useEffectEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { ReplayRoomContent } from '@/features/room/components/ReplayRoomContent';
import { RoomEntryDialog } from '@/features/room/components/RoomEntryDialog';
import { WatchingRoomContent } from '@/features/room/components/WatchingRoomContent';
import { useRoomEntry } from '@/features/room/hooks/useRoomEntry';
import { Button } from '@/shared/ui/Button';

export const RoomEntryContent = ({ roomId }: { roomId: string }) => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const entry = useRoomEntry();
  const open = () =>
    entry.checkRoom({
      id: roomId,
      source: 'backend',
    });
  const start = useEffectEvent(open);

  useEffect(() => {
    // StrictMode의 첫 마운트가 정리된 뒤에만 참가 절차를 시작한다.
    const timer = window.setTimeout(start, 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (entry.session?.kind === 'replay') return <ReplayRoomContent detail={entry.session.detail} />;
  if (entry.session?.kind === 'joined') {
    const session = entry.session;
    return (
      <WatchingRoomContent
        session={session}
        onRetry={open}
        replay={{
          onReplay: () => entry.checkRoom({ id: roomId, source: 'backend' }, 'replay'),
          isPending: entry.isPending,
          error: entry.error,
          onDismiss: entry.handleClose,
        }}
        onCodeRequired={() => entry.requestCode({ id: roomId, source: 'backend' }, session.detail)}
      />
    );
  }

  const exit = () => {
    if (state?.fromList) navigate(-1);
    else navigate('/', { replace: true });
  };
  return (
    <section className="flex flex-col items-center gap-4 py-12">
      {entry.dialog ? (
        <RoomEntryDialog
          state={entry.dialog}
          onClose={exit}
          onEnter={entry.handleEnter}
          onSubscribe={entry.handleSubscribe}
          isPending={entry.isPending}
          error={entry.error}
        />
      ) : entry.error ? (
        <>
          <p role="alert">{entry.error}</p>
          <Button onClick={open} disabled={entry.isPending}>
            다시 시도
          </Button>
        </>
      ) : (
        <p role="status">시청방 정보를 확인하는 중입니다.</p>
      )}
      <Button variant="secondary" onClick={exit}>
        나가기
      </Button>
    </section>
  );
};
