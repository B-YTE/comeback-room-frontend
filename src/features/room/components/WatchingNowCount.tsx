import { useWatchingRooms } from '@/features/room/hooks/useWatchingRooms';

// 현재 URL의 목록과 같은 요청이라 시청방 목록 섹션과 캐시를 함께 쓴다
export const WatchingNowCount = () => {
  const { data } = useWatchingRooms();
  if (!data) return null;

  return (
    <div className="flex items-center gap-2">
      <span className="size-2 rounded-full bg-accent-live-solid" />
      <span className="typo-caption text-label-neutral">
        지금 함께하는 팬 {data.watchingNow.toLocaleString('ko-KR')}명
      </span>
    </div>
  );
};
