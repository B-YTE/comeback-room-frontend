import { MY_ROOM_SOURCE } from '@/features/room/api/myRoomPage';
import { useCallback, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteCreatedRoom, getDeleteError } from '@/features/room/api/createdRooms';

import { RoomEntryDialog } from '@/features/room/components/RoomEntryDialog';
import { useRoomEntry } from '@/features/room/hooks/useRoomEntry';
import { ArtistFilter } from '@/features/room/components/ArtistFilter';
import { DeleteRoomDialog } from '@/features/room/components/DeleteRoomDialog';
import { RoomCardActions } from '@/features/room/components/RoomCardActions';
import { RoomCreatedSnackbar } from '@/features/room/components/RoomCreatedSnackbar';
import type { CreatedRoom } from '@/features/room/types/createdRooms';
import { useCreatedRooms } from '@/features/room/hooks/useCreatedRooms';
import { Button } from '@/shared/ui/Button';
import { Pagination } from '@/shared/ui/Pagination';
import { Playlist } from '@/shared/ui/Playlist';

const canDeleteRoom = (room: CreatedRoom) => room.status === 'scheduled' && room.deletable === true;

const DATE_FORMAT = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const TIME_FORMAT = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export const CreatedRoomsContent = () => {
  const entry = useRoomEntry();
  const location = useLocation();
  const navigate = useNavigate();
  const roomCreated = (location.state as { roomCreated?: boolean } | null)?.roomCreated === true;
  // state를 지워서 새로고침·뒤로가기로 스낵바가 다시 뜨지 않게 한다
  const closeSnackbar = useCallback(
    () => navigate(location.pathname, { replace: true, state: null }),
    [navigate, location.pathname],
  );
  const [deleting, setDeleting] = useState<CreatedRoom | null>(null);
  const [selected, setSelected] = useState('전체');
  const [page, setPage] = useState(1);
  const client = useQueryClient();
  const { data, isPending, isFetching, isError, refetch } = useCreatedRooms(selected, page - 1);
  const allRooms = useCreatedRooms('전체', 0);
  const isListEmpty = allRooms.isSuccess && !allRooms.isFetching && allRooms.data.totalPages === 0;
  const pageCount = data?.totalPages ?? 0;
  if (data && !isFetching && !isError && page > Math.max(1, pageCount)) {
    setPage(Math.max(1, pageCount));
  }
  const visibleRooms = data?.rooms ?? [];
  const deletingRef = useRef(false);
  const deletion = useMutation({
    onSettled: () => {
      deletingRef.current = false;
    },
    mutationFn: deleteCreatedRoom,
    onSuccess: async () => {
      setDeleting(null);

      await client.invalidateQueries({ queryKey: ['created-rooms', MY_ROOM_SOURCE] });
    },
  });

  return (
    <div className="mt-17 mb-20 flex flex-col gap-10">
      <header className="flex flex-col gap-2">
        <h1 tabIndex={-1} className="typo-display-medium">
          내가 만든 시청방
        </h1>
        <p className="typo-heading-h4 text-label-neutral">
          함께했던 시청방의 순간을 다시 만나보세요.
        </p>
      </header>
      <ArtistFilter
        selected={selected}
        onSelect={(artist) => {
          setSelected(artist);
          setPage(1);
        }}
      />
      {isPending ||
      (visibleRooms.length === 0 && (isFetching || allRooms.isPending || allRooms.isFetching)) ? (
        <p role="status" className="py-16 typo-body-large">
          내가 만든 시청방을 불러오는 중입니다.
        </p>
      ) : isError || (visibleRooms.length === 0 && allRooms.isError) ? (
        <div role="alert" className="flex flex-col items-start gap-6 py-16 typo-body-large">
          <p>내가 만든 시청방을 불러오지 못했습니다.</p>
          <Button
            className="w-auto"
            onClick={() => {
              void refetch();
              if (selected !== '전체' || page !== 1) void allRooms.refetch();
            }}
          >
            다시 시도
          </Button>
        </div>
      ) : visibleRooms.length === 0 ? (
        <p role="status" className="py-16 text-center typo-heading-h4 text-label-neutral">
          {isListEmpty
            ? '아직 만든 시청방이 없어요.'
            : `${selected} 태그로 만든 시청방이 없습니다.`}
        </p>
      ) : (
        <>
          <ul aria-label="내가 만든 시청방" className="flex flex-col gap-8">
            {visibleRooms.map((room) => (
              <li key={room.id}>
                <Playlist
                  {...room}
                  onOpen={() => entry.handleOpen(room)}
                  actions={
                    canDeleteRoom(room) || (room.showPrivateRoom && room.entryCode) ? (
                      <RoomCardActions
                        title={room.title}
                        isPrivate={Boolean(room.showPrivateRoom)}
                        entryCode={room.entryCode}
                        deletable={!deletion.isPending}
                        onDelete={
                          canDeleteRoom(room)
                            ? () => {
                                if (deletion.isPending || !canDeleteRoom(room)) return;
                                deletion.reset();
                                setDeleting(room);
                              }
                            : undefined
                        }
                      />
                    ) : undefined
                  }
                  dateTime={room.startsAt}
                  date={DATE_FORMAT.format(new Date(room.startsAt)).replace(/\.$/, '')}
                  time={TIME_FORMAT.format(new Date(room.startsAt))}
                />
              </li>
            ))}
          </ul>
          <div className="mt-10">
            <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
          </div>
        </>
      )}
      {entry.isPending && !entry.dialog && <p role="status">시청방 정보를 확인하는 중입니다.</p>}
      {entry.error && !entry.dialog && <p role="alert">{entry.error}</p>}
      {entry.dialog && (
        <RoomEntryDialog
          state={entry.dialog}
          onClose={entry.handleClose}
          onSubscribe={entry.handleSubscribe}
          onEnter={entry.handleEnter}
          isPending={entry.isPending}
          error={entry.error}
        />
      )}
      {deleting && (
        <DeleteRoomDialog
          title={deleting.title}
          onClose={() => {
            if (!deletion.isPending) setDeleting(null);
          }}
          isPending={deletion.isPending}
          error={deletion.isError ? getDeleteError(deletion.error) : undefined}
          onConfirm={() => {
            const currentRoom = visibleRooms.find((room) => room.id === deleting.id);
            if (!deletingRef.current && currentRoom && canDeleteRoom(currentRoom)) {
              // React가 확인 버튼을 비활성화하기 전의 연속 클릭도 차단한다.
              deletingRef.current = true;
              deletion.mutate(currentRoom);
            }
          }}
        />
      )}
      {MY_ROOM_SOURCE === 'mock' && (
        <p className="typo-body-medium text-label-assistive">
          {import.meta.env.DEV
            ? '개발용 예시 목록입니다. 변경 사항은 실제 서버에 저장되지 않습니다.'
            : '생성한 시청방 조회는 서버 구현을 기다리고 있습니다.'}
        </p>
      )}
      {roomCreated && <RoomCreatedSnackbar onClose={closeSnackbar} />}
    </div>
  );
};
