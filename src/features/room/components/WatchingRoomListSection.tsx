import { useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';

import { Pagination } from '@/shared/ui/Pagination';
import { readRoomList, listParams, SORT_PARAMS, VISIBILITY_PARAMS } from '../api/roomList';
import filterIcon from '@/assets/home/filter.svg';
import type { WatchingRoomQuery } from '@/features/room/api/watchingRooms';
import { roomTime } from '@/features/room/api/roomMapping';
import { PrivateRoomEntryDialog } from '@/features/room/components/PrivateRoomEntryDialog';
import { RoomFilterDialog } from '@/features/room/components/RoomFilterDialog';
import { RoomSearchEmpty } from '@/features/room/components/RoomSearchEmpty';
import { useWatchingRooms } from '@/features/room/hooks/useWatchingRooms';
import type { WatchingRoomDto } from '@/features/room/types/roomApi';
import { getErrorMessage } from '@/shared/api/getErrorMessage';

const STATUS_TABS: { label: string; value: WatchingRoomQuery['status'] }[] = [
  { label: '전체', value: 'ALL' },
  { label: '진행 중', value: 'LIVE' },
  { label: '진행 예정', value: 'SCHEDULED' },
];

// 진행 중인 방은 서버 시각 기준으로 영상이 얼마나 재생됐는지 보여 준다
const getProgress = (room: WatchingRoomDto, serverTime: string) => {
  if (room.status !== 'LIVE' || room.videoDurationSeconds <= 0) return 0;
  const elapsed = (Date.parse(roomTime(serverTime)) - Date.parse(roomTime(room.startAt))) / 1000;
  return Math.min(Math.max(elapsed / room.videoDurationSeconds, 0), 1);
};

const WatchingRoomCard = ({ room, serverTime }: { room: WatchingRoomDto; serverTime: string }) => (
  <Link
    to={`/rooms/${room.roomId}`}
    className="block min-w-0 cursor-pointer overflow-hidden rounded-medium border border-line-subtle bg-background-surface"
  >
    <div className="aspect-[585/300] overflow-hidden bg-background-subtle">
      <img
        src={room.videoThumbnailUrl}
        alt={room.videoTitle}
        className="h-full w-full object-cover"
      />
    </div>

    {/* 영상 진행 바 */}
    <div className="h-[3px] w-full bg-[#555560]">
      <div
        className="h-full bg-[#FF2F78]"
        style={{ width: `${getProgress(room, serverTime) * 100}%` }}
      />
    </div>

    <div className="p-4">
      <h3 className="truncate typo-title-20-semibold text-label-strong">{room.title}</h3>

      <p className="mt-2 truncate typo-caption text-label-assistive">{room.videoTitle}</p>

      <div className="mt-5 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {room.host.profileImageUrl ? (
            <img
              src={room.host.profileImageUrl}
              alt=""
              className="size-7 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-engagement-solid typo-caption text-static-white">
              {room.host.nickname?.slice(0, 1) ?? '?'}
            </span>
          )}
          <span className="truncate typo-caption text-label-neutral">
            {room.host.nickname ?? '알 수 없음'}
          </span>
        </div>

        <span className="shrink-0 typo-caption text-label-assistive">
          ♧ {room.currentParticipants}/{room.maxParticipants}
        </span>
      </div>
    </div>
  </Link>
);

export const WatchingRoomListSection = () => {
  const [params, setParams] = useSearchParams();
  const {
    page,
    filters: roomFilters,
    query: { status, keyword },
  } = readRoomList(params);
  const section = useRef<HTMLElement>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isPrivateRoomOpen, setIsPrivateRoomOpen] = useState(false);
  const { data, error, isPending, isFetching, refetch } = useWatchingRooms();
  const last = Math.max(1, data?.pageCount ?? 1);
  if (params.has('page') && params.get('page') !== String(page))
    return <Navigate replace to={{ search: listParams(params, page).toString() }} />;
  if (data && !error && !isFetching && page > last)
    return <Navigate replace to={{ search: listParams(params, last).toString() }} />;

  return (
    <section ref={section} className="scroll-mt-6 min-h-screen">
      <h2 className="mb-6 typo-heading-semibold-36 text-label-strong">
        시청방 목록{' '}
        <span className="ml-2 text-primary-normal">{error ? null : data?.totalElements}</span>
      </h2>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {STATUS_TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={status === item.value}
              onClick={() => setParams(listParams(params, 1, { status: item.value }))}
              className={`rounded-full px-6 max-sm:px-4 py-3.5 text-[16px] font-medium transition-colors ${
                status === item.value
                  ? 'bg-static-white text-static-black'
                  : 'bg-background-subtle text-label-neutral hover:bg-background-interactive'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setIsFilterOpen(true)}
          className="flex items-center justify-center gap-2 rounded-full bg-background-subtle px-5 py-3 typo-label-medium text-label-neutral"
        >
          <img src={filterIcon} alt="" aria-hidden="true" className="h-6 w-6" />
          필터
        </button>
      </div>

      {error ? (
        <p role="alert" className="py-16 text-center text-label-neutral">
          {getErrorMessage(error)}{' '}
          <button type="button" className="text-primary-normal" onClick={() => void refetch()}>
            다시 시도
          </button>
        </p>
      ) : isPending || page > last ? (
        <p role="status" className="py-16 text-center text-label-assistive">
          불러오는 중...
        </p>
      ) : data.totalElements === 0 ? (
        keyword ? (
          <RoomSearchEmpty keyword={keyword} />
        ) : (
          <p className="py-16 text-center typo-body-large text-label-assistive">
            해당하는 시청방이 없어요.
          </p>
        )
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.rooms.map((room) => (
              <WatchingRoomCard key={room.roomId} room={room} serverTime={data.serverTime} />
            ))}
          </div>
          {data.pageCount > 1 && (
            <div className="mt-10">
              <Pagination
                page={page}
                pageCount={data.pageCount}
                onPageChange={(next) => {
                  setParams(listParams(params, next));
                  section.current?.scrollIntoView({ behavior: 'smooth' });
                }}
              />
            </div>
          )}
        </>
      )}

      {/* 시청방 필터 팝업 */}
      {isFilterOpen && (
        <RoomFilterDialog
          initialFilters={roomFilters}
          onClose={() => setIsFilterOpen(false)}
          onApply={(newFilters) => {
            setParams(
              listParams(params, 1, {
                sort: SORT_PARAMS[newFilters.sort],
                visibility: VISIBILITY_PARAMS[newFilters.visibility],
              }),
            );
            setIsFilterOpen(false);

            if (newFilters.visibility === 'private') {
              setIsPrivateRoomOpen(true);
            }
          }}
        />
      )}

      {/* 비공개방 입장 팝업 */}
      {isPrivateRoomOpen && (
        <PrivateRoomEntryDialog
          onClose={() => setIsPrivateRoomOpen(false)}
          onEnter={(code) => {
            console.log('입력한 코드:', code);
          }}
        />
      )}
    </section>
  );
};
