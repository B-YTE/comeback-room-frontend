import { Link } from 'react-router-dom';

import { usePopularRooms } from '@/features/room/hooks/usePopularRooms';
import type { PopularRoomDto } from '@/features/room/types/roomApi';
import { getErrorMessage } from '@/shared/api/getErrorMessage';

const PopularRoomCard = ({ room, isFirst }: { room: PopularRoomDto; isFirst: boolean }) => (
  <Link
    to={
      import.meta.env.DEV && isFirst ? '/rooms/1?preview=true&ui=replay' : `/rooms/${room.roomId}`
    }
    className="block min-w-0 cursor-pointer"
  >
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
          {room.host.nickname.slice(0, 2)}
        </div>
      )}

      <div className="min-w-0">
        {/* 제목이 길면 줄바꿈 대신 말줄임으로 자르고, 방장 정보는 줄어들지 않게 둔다 */}
        <div className="flex items-center gap-3">
          <strong className="truncate typo-label-large text-label-strong">{room.title}</strong>
          <span className="shrink-0 typo-caption text-label-assistive">방장</span>
          <span className="shrink-0 typo-caption text-label-neutral">{room.host.nickname}</span>
        </div>

        <p className="mt-1 truncate typo-caption text-label-assistive">{room.videoTitle}</p>
      </div>
    </div>
  </Link>
);

export const PopularRoomsSection = () => {
  const { data: rooms, error, isPending } = usePopularRooms();

  return (
    <section className="mb-16">
      <div className="mb-8 flex items-center justify-between">
        <h2 className="typo-heading-semibold-36 text-label-strong">
          이번 주 <span className="text-primary-normal">인기 영상</span>
        </h2>

        <button
          type="button"
          className="flex items-center gap-2 typo-label-medium text-label-neutral hover:text-label-strong"
        >
          전체 보기
          <span aria-hidden="true">›</span>
        </button>
      </div>

      {rooms && rooms.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.slice(0, 3).map((room, index) => (
            <PopularRoomCard key={room.roomId} room={room} isFirst={index === 0} />
          ))}
        </div>
      ) : (
        <p className="py-16 text-center typo-body-large text-label-assistive">
          {isPending
            ? '불러오는 중...'
            : error
              ? getErrorMessage(error)
              : '아직 인기 시청방이 없어요.'}
        </p>
      )}
    </section>
  );
};
