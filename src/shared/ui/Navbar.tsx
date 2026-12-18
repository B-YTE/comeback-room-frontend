import { useNavbarScroll } from '@/shared/hooks/useNavbarScroll';
import { useState, type SubmitEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { KEYWORD_LIMIT, roomKeyword } from '@/features/room/api/roomList';
import logoUrl from '@/assets/logo.svg';
import { RoomSearchDropdown } from '@/features/room/components/RoomSearchDropdown';
import { IconNotification, IconNotificationAlarm, IconPlus, IconSearch } from '@/shared/ui/icons';
import { ProfileDropdown, type NavbarUser } from '@/shared/ui/ProfileDropdown';

interface NavbarProps {
  /** null이면 로그인 전 상단바(로고, 검색창, 로그인 버튼) */
  user: NavbarUser | null;
  onSearch?: (keyword: string) => void;
  /** 알림 버튼이 열 popover 요소의 id */
  notificationPanelId?: string;
  hasUnreadNotification?: boolean;
}

const SEARCH_HISTORY_KEY = 'comeback-room-search-history';

const RoomSearch = ({ onSearch }: Pick<NavbarProps, 'onSearch'>) => {
  const { search } = useLocation();
  const [keyword, setKeyword] = useState(() =>
    roomKeyword(new URLSearchParams(search).get('keyword') ?? ''),
  );
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(SEARCH_HISTORY_KEY) ?? '[]');
      return Array.isArray(saved)
        ? saved.filter((item): item is string => typeof item === 'string').slice(0, 8)
        : [];
    } catch {
      return [];
    }
  });

  const term = roomKeyword(keyword);
  const displayedKeywords = recentSearches.filter((item) =>
    item.toLowerCase().includes(term.toLowerCase()),
  );

  const executeSearch = (value: string) => {
    const trimmedKeyword = roomKeyword(value);

    if (!trimmedKeyword) return;

    const updatedSearches = [
      trimmedKeyword,
      ...recentSearches.filter((item) => item !== trimmedKeyword),
    ].slice(0, 8);

    setRecentSearches(updatedSearches);
    try {
      localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(updatedSearches));
    } catch {
      // 저장소 사용이 제한된 브라우저에서도 검색은 실행한다.
    }

    setKeyword(trimmedKeyword);
    setIsSearchOpen(false);

    onSearch?.(trimmedKeyword);
  };

  const handleSearchSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    executeSearch(keyword);
  };

  return (
    <div
      className="relative order-last w-full min-w-0 lg:order-none lg:mx-auto lg:w-180"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsSearchOpen(false);
        }
      }}
    >
      <form
        role="search"
        onSubmit={handleSearchSubmit}
        className="flex w-full items-center gap-4 rounded-full border border-line-normal bg-background-elevated px-5 py-4 focus-within:border-line-focus"
      >
        <button
          type="submit"
          aria-label="시청방 검색"
          className="shrink-0 text-label-normal hover:text-label-strong"
        >
          <IconSearch className="size-8.5" />
        </button>

        <input
          type="search"
          name="keyword"
          maxLength={KEYWORD_LIMIT}
          aria-label="검색어"
          value={keyword}
          autoComplete="off"
          onFocus={() => setIsSearchOpen(true)}
          onClick={() => setIsSearchOpen(true)}
          onChange={(event) => {
            setKeyword(event.target.value);
            setIsSearchOpen(true);
          }}
          placeholder="아티스트, 영상, 방 제목을 검색해보세요"
          className="w-full min-w-0 bg-transparent typo-heading-regular max-sm:typo-body-large text-label-normal outline-none placeholder:text-label-neutral"
        />
      </form>

      {isSearchOpen && (
        <RoomSearchDropdown keywords={displayedKeywords} term={term} onSelect={executeSearch} />
      )}
    </div>
  );
};

// Figma GUI > component > top bar (node 491:332)
export const Navbar = ({
  user,
  onSearch,
  notificationPanelId,
  hasUnreadNotification = false,
}: NavbarProps) => {
  const location = useLocation();
  const header = useNavbarScroll(notificationPanelId);
  return (
    <header
      ref={header}
      className="bg-background-surface data-sticky:bg-[color-mix(in_srgb,var(--color-gray-900)_80%,var(--color-background-base))] data-sticky:sticky top-0 data-sticky:z-30 transition-transform duration-[220ms] ease-out data-hidden:-translate-y-full data-hidden:pointer-events-none focus-within:transition-none motion-reduce:transition-none"
    >
      <div className="mx-auto flex max-w-(--nav-width) flex-wrap items-center gap-x-3 gap-y-3 px-(--nav-padding) py-3 [--nav-width:--spacing(480)] [--nav-padding:--spacing(6)] sm:gap-x-6 lg:h-32.5 lg:flex-nowrap lg:py-0 lg:[--nav-padding:--spacing(10)] xl:gap-x-10 xl:[--nav-padding:--spacing(16)]">
        <Link to="/" aria-label="홈으로 이동" className="shrink-0">
          <img
            src={logoUrl}
            alt="COMEBACK ROOM"
            className="h-auto w-48 sm:w-72 xl:w-auto xl:h-20"
          />
        </Link>

        {/* 작은 화면에서는 검색창을 두 번째 줄에 배치 */}
        <RoomSearch key={location.key} onSearch={onSearch} />

        <div className="ml-auto flex shrink-0 items-center gap-3 sm:gap-6 lg:ml-0 xl:gap-10">
          {user ? (
            <>
              <Link
                to="/rooms/new"
                aria-label="시청방 만들기"
                className="flex h-17 shrink-0 items-center justify-center gap-2 max-sm:w-17 max-sm:px-0 rounded-medium bg-primary-normal px-5 typo-heading-h4 text-label-normal hover:bg-primary-hover active:bg-primary-pressed"
              >
                <IconPlus className="size-8 sm:size-6" />
                <span className="hidden sm:inline">시청방 만들기</span>
              </Link>

              <div className="flex min-w-0 items-center gap-3 sm:gap-6 xl:gap-12">
                <button
                  type="button"
                  aria-label={hasUnreadNotification ? '알림, 읽지 않은 알림 있음' : '알림'}
                  popoverTarget={notificationPanelId}
                  className="grid shrink-0 place-items-center max-sm:size-16 rounded-small text-label-strong focus-visible:outline-2 focus-visible:outline-line-focus"
                >
                  {hasUnreadNotification ? (
                    <IconNotificationAlarm className="size-14" />
                  ) : (
                    <IconNotification className="size-14" />
                  )}
                </button>

                <ProfileDropdown key={location.key} user={user} />
              </div>
            </>
          ) : (
            <Link
              to="/login"
              className="flex h-17 shrink-0 items-center rounded-medium bg-primary-normal px-9 typo-heading-medium text-label-normal hover:bg-primary-hover active:bg-primary-pressed"
            >
              로그인
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};
