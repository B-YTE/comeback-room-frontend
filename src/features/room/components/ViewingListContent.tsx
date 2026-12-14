import { MY_ROOM_SOURCE } from '@/features/room/api/myRoomPage';
import { useEffect, useRef, useState } from 'react';

import { RoomEntryDialog } from '@/features/room/components/RoomEntryDialog';
import { useRoomEntry } from '@/features/room/hooks/useRoomEntry';
import { ArtistFilter } from '@/features/room/components/ArtistFilter';
import { ViewingRoomCard } from '@/features/room/components/ViewingRoomCard';
import { HistoryStatusError } from '@/features/room/api/roomMapping';
import { useViewingList } from '@/features/room/hooks/useViewingList';
import { Button } from '@/shared/ui/Button';

export const ViewingListContent = () => {
  const entry = useRoomEntry();
  const [tags, setTags] = useState<string[]>([]);
  const {
    data,
    isPending,
    isError,
    error,
    isFetchNextPageError,
    isFetching,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useViewingList(tags);
  const sentinel = useRef<HTMLDivElement>(null);
  const visibleRooms = [
    ...new Map(data?.pages.flatMap((page) => page.items).map((room) => [room.id, room])).values(),
  ];

  useEffect(() => {
    const element = sentinel.current;
    if (!element || !hasNextPage || isFetching || isError) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void fetchNextPage({ cancelRefetch: false });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasNextPage, isFetching, isError, fetchNextPage]);

  return (
    <div className="mt-17 mb-20 flex flex-col gap-10">
      <header className="flex flex-col gap-2">
        <h1 tabIndex={-1} className="typo-display-medium">
          내 시청 목록
        </h1>
        <p className="typo-heading-h4 text-label-neutral">
          함께했던 시청방의 순간을 다시 만나보세요.
        </p>
      </header>
      <ArtistFilter tags={tags} onChange={setTags} />
      {visibleRooms.length > 0 && (
        <ul aria-label="내 시청 목록" className="flex flex-col gap-8">
          {visibleRooms.map((room) => (
            <ViewingRoomCard key={room.id} room={room} onOpen={() => entry.handleOpen(room)} />
          ))}
        </ul>
      )}
      {isFetching && (
        <p role="status" className="py-16 typo-body-large text-label-neutral">
          시청 목록을 불러오는 중입니다.
        </p>
      )}
      {isError && (
        <div role="alert" className="flex flex-col items-start gap-6 py-16">
          <p>
            {error instanceof HistoryStatusError
              ? error.message
              : '시청 목록을 불러오지 못했습니다.'}
          </p>
          <Button
            onClick={() => {
              void (isFetchNextPageError ? fetchNextPage({ cancelRefetch: false }) : refetch());
            }}
            className="w-auto"
          >
            다시 시도
          </Button>
        </div>
      )}
      {!isPending && !isFetching && !isError && visibleRooms.length === 0 && !hasNextPage && (
        <p role="status" className="py-16 text-center break-all typo-heading-h4 text-label-neutral">
          {tags.length === 0
            ? '아직 참여한 시청방이 없어요.'
            : `${tags.map((tag) => '#' + tag).join(' ')} 태그를 모두 포함하는 시청 기록이 없어요.`}
        </p>
      )}
      <div ref={sentinel} aria-hidden="true" className="h-1" />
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
      {MY_ROOM_SOURCE === 'mock' && (
        <p className="typo-body-medium text-label-assistive">
          {import.meta.env.DEV
            ? '개발용 예시 목록입니다.'
            : '시청 기록 조회는 서버 구현을 기다리고 있습니다.'}
        </p>
      )}
    </div>
  );
};
