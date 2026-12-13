import { useState } from 'react';
import { Link } from 'react-router-dom';

import filterIcon from '@/assets/home/filter.svg';
import type { WatchingRoomQuery } from '@/features/room/api/watchingRooms';
import { roomTime } from '@/features/room/api/roomMapping';
import { PrivateRoomEntryDialog } from '@/features/room/components/PrivateRoomEntryDialog';
import {
  RoomFilterDialog,
  type RoomFilterOptions,
} from '@/features/room/components/RoomFilterDialog';
import { RoomSearchEmpty } from '@/features/room/components/RoomSearchEmpty';
import { useWatchingRooms } from '@/features/room/hooks/useWatchingRooms';
import type { WatchingRoomDto } from '@/features/room/types/roomApi';
import { getErrorMessage } from '@/shared/api/getErrorMessage';

const STATUS_TABS: { label: string; value: WatchingRoomQuery['status'] }[] = [
  { label: '전체', value: 'ALL' },
  { label: '진행 중', value: 'LIVE' },
  { label: '진행 예정', value: 'SCHEDULED' },
];

// 필터 팝업의 선택값을 명세의 요청 값으로 바꾼다
const SORT_PARAMS = { latest: 'LATEST', participants: 'PARTICIPANT', startTime: 'START' } as const;
const VISIBILITY_PARAMS = { all: 'ALL', public: 'PUBLIC', private: 'PRIVATE' } as const;

// 진행 중인 방은 서버 시각 기준으로 영상이 얼마나 재생됐는지 보여 준다
const getProgress = (room: WatchingRoomDto, serverTime: string) => {
  if (room.status !== 'LIVE' || room.videoDurationSeconds <= 0) return 0;
  const elapsed = (Date.parse(roomTime(serverTime)) - Date.parse(roomTime(room.startAt))) / 1000;
  return Math.min(Math.max(elapsed / room.videoDurationSeconds, 0), 1);
};

const WatchingRoomCard = ({
  room,
  serverTime,
  isFirst,
}: {
  room: WatchingRoomDto;
  serverTime: string;
  isFirst: boolean;
}) => (
  <Link
    to={
      import.meta.env.DEV && isFirst ? '/rooms/1?preview=true&ui=waiting' : `/rooms/${room.roomId}`
    }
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
              {room.host.nickname.slice(0, 1)}
            </span>
          )}
          <span className="truncate typo-caption text-label-neutral">{room.host.nickname}</span>
        </div>

        <span className="shrink-0 typo-caption text-label-assistive">
          ♧ {room.currentParticipants}/{room.maxParticipants}
        </span>
      </div>
    </div>
  </Link>
);

interface WatchingRoomListSectionProps {
  keyword: string;
}

export const WatchingRoomListSection = ({ keyword }: WatchingRoomListSectionProps) => {
  const [status, setStatus] = useState<WatchingRoomQuery['status']>('ALL');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isPrivateRoomOpen, setIsPrivateRoomOpen] = useState(false);
  const [roomFilters, setRoomFilters] = useState<RoomFilterOptions>({
    sort: 'latest',
    visibility: 'all',
  });

  const { data, error, isPending } = useWatchingRooms({
    sort: SORT_PARAMS[roomFilters.sort],
    status,
    visibility: VISIBILITY_PARAMS[roomFilters.visibility],
    keyword,
  });
  const rooms = data?.rooms ?? [];

  return (
    <section>
      <h2 className="mb-6 typo-heading-semibold-36 text-label-strong">
        시청방 목록 <span className="ml-2 text-primary-normal">{data?.totalElements ?? 0}</span>
      </h2>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {STATUS_TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setStatus(item.value)}
              className={`rounded-full px-6 py-3.5 text-[16px] font-medium transition-colors ${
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data &&
          rooms.map((room, index) => (
            <WatchingRoomCard
              key={room.roomId}
              room={room}
              serverTime={data.serverTime}
              isFirst={index === 0}
            />
          ))}
      </div>

      {rooms.length === 0 &&
        (data && keyword ? (
          <RoomSearchEmpty keyword={keyword} />
        ) : (
          <p className="py-16 text-center typo-body-large text-label-assistive">
            {isPending
              ? '불러오는 중...'
              : error
                ? getErrorMessage(error)
                : '해당하는 시청방이 없어요.'}
          </p>
        ))}

      {/* 시청방 필터 팝업 */}
      {isFilterOpen && (
        <RoomFilterDialog
          initialFilters={roomFilters}
          onClose={() => setIsFilterOpen(false)}
          onApply={(newFilters) => {
            setRoomFilters(newFilters);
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
