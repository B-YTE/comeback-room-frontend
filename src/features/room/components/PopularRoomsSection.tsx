import { Link } from 'react-router-dom';

import { usePopularRooms } from '@/features/room/hooks/usePopularRooms';
import type { PopularRoomDto } from '@/features/room/types/roomApi';
import { cn } from '@/shared/utils/cn';
import { getErrorMessage } from '@/shared/api/getErrorMessage';

const PopularRoomCard = ({ room }: { room: PopularRoomDto }) => (
  <Link to={`/rooms/${room.roomId}`} className="block min-w-0 cursor-pointer">
    <div className="aspect-video overflow-hidden rounded-medium bg-background-subtle">
      <img
        src={room.videoThumbnailUrl}
        alt={room.videoTitle}
        className="h-full w-full object-cover"
      />
    </div>

    <div className="flex items-center gap-3 pt-4">
      {room.host.profileImageUrl ? (
        <img
          src={room.host.profileImageUrl}
          alt=""
          className="size-10 shrink-0 rounded-full object-cover"
        />
      ) : (
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-engagement-solid typo-label-medium text-static-white">
          {room.host.nickname?.slice(0, 2) ?? '?'}
        </div>
      )}

      <div className="min-w-0">
        {/* 제목이 길면 줄바꿈 대신 말줄임으로 자르고, 방장 정보는 줄어들지 않게 둔다 */}
        <div className="flex items-center gap-3">
          <strong className="truncate typo-label-large text-label-strong">{room.title}</strong>
          <span className="shrink-0 typo-caption text-label-assistive">방장</span>
          <span className="shrink-0 typo-caption text-label-neutral">
            {room.host.nickname ?? '알 수 없음'}
          </span>
        </div>

        <p className="mt-1 truncate typo-caption text-label-assistive">{room.videoTitle}</p>
      </div>
    </div>
  </Link>
);

export const PopularRoomsSection = ({ full = false }: { full?: boolean }) => {
  const { data: rooms, error, isPending, refetch } = usePopularRooms();

  const Heading = full ? 'h1' : 'h2';
  return (
    <section className="mb-16">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <Heading className="max-sm:typo-heading-bold-24 typo-heading-semibold-36 text-label-strong">
          이번 주 <span className="text-primary-normal">인기 영상</span>
        </Heading>

        <Link
          to={full ? '/' : '/popular'}
          className="flex items-center gap-2 typo-label-medium text-label-neutral hover:text-label-strong"
        >
          {full ? '홈으로' : '전체 보기'}
          <span aria-hidden="true">›</span>
        </Link>
      </div>

      {error ? (
        <p role="alert" className="py-16 text-center text-label-neutral">
          {getErrorMessage(error)}{' '}
          <button type="button" className="text-primary-normal" onClick={() => void refetch()}>
            다시 시도
          </button>
        </p>
      ) : rooms && rooms.length > 0 ? (
        <div
          className={cn(
            'grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3',
            !full && 'max-sm:[&>:nth-child(4)]:hidden lg:[&>:nth-child(4)]:hidden',
          )}
        >
          {rooms.slice(0, full ? 10 : 4).map((room) => (
            <PopularRoomCard key={room.roomId} room={room} />
          ))}
        </div>
      ) : (
        <p className="py-16 text-center typo-body-large text-label-assistive">
          {isPending ? '불러오는 중...' : '아직 인기 시청방이 없어요.'}
        </p>
      )}
    </section>
  );
};
