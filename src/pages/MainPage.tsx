import { useSearchParams } from 'react-router-dom';

import { PopularRoomsSection } from '@/features/room/components/PopularRoomsSection';
import { WatchingNowCount } from '@/features/room/components/WatchingNowCount';
import { WatchingRoomListSection } from '@/features/room/components/WatchingRoomListSection';

export const MainPage = () => {
  const [searchParams] = useSearchParams();
  const keyword = searchParams.get('keyword')?.trim() ?? '';
  const isSearchResult = keyword.length > 0;

  return (
    <main className="w-full max-sm:-mx-16 max-sm:w-screen max-sm:px-4 pt-12 pb-24">
      {!isSearchResult && (
        <>
          {/* 메인 소개 */}
          <section className="mb-12 flex flex-wrap items-center justify-between gap-6">
            <div>
              <h1 className="typo-heading-h1 text-label-strong">좋아하는 순간, 함께 봐요.</h1>
              <p className="mt-2 typo-body-large text-label-neutral">
                같은 영상을 보고, 같은 마음으로 이야기하는 우리들의 방
              </p>
            </div>

            <WatchingNowCount />
          </section>

          <PopularRoomsSection />
        </>
      )}

      {isSearchResult && (
        <p className="mb-4 typo-body-large text-label-neutral">
          진행 중·진행 예정 시청방을 검색합니다.
        </p>
      )}
      <WatchingRoomListSection />
    </main>
  );
};
