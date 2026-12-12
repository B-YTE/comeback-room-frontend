import { useState, type SubmitEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';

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

const SEARCH_SUGGESTIONS = [
  '에스파',
  '에스파 컴백',
  '에스파 노래',
  '에스파 카리나',
  '에스파 윈터',
  '에스파 지젤',
  '에스파 닝닝',
  '에스파 안무영상',
];

const SEARCH_HISTORY_KEY = 'comeback-room-search-history';

// Figma GUI > component > top bar (node 491:332)
export const Navbar = ({
  user,
  onSearch,
  notificationPanelId,
  hasUnreadNotification = false,
}: NavbarProps) => {
  const location = useLocation();
  const [keyword, setKeyword] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(SEARCH_HISTORY_KEY) ?? '[]');
    } catch {
      return [];
    }
  });

  const isRecent = keyword.trim() === '';

  const displayedKeywords = isRecent
    ? recentSearches
    : SEARCH_SUGGESTIONS.filter((item) =>
        item.toLowerCase().includes(keyword.trim().toLowerCase()),
      );

  const executeSearch = (value: string) => {
    const trimmedKeyword = value.trim();

    if (!trimmedKeyword) return;

    const updatedSearches = [
      trimmedKeyword,
      ...recentSearches.filter((item) => item !== trimmedKeyword),
    ].slice(0, 8);

    setRecentSearches(updatedSearches);
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(updatedSearches));

    setKeyword(trimmedKeyword);
    setIsSearchOpen(false);

    onSearch?.(trimmedKeyword);
  };

  const handleSearchSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    executeSearch(keyword);
  };

  const searchForm = (
    <div
      className="relative order-last w-full min-w-0 lg:order-none lg:ml-10 lg:w-180 lg:shrink xl:ml-35.75 xl:shrink-0"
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
        <IconSearch className="size-8.5 shrink-0 text-label-normal" />

        <input
          type="search"
          name="keyword"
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
        <RoomSearchDropdown
          keywords={displayedKeywords}
          isRecent={isRecent}
          onSelect={executeSearch}
        />
      )}
    </div>
  );

  return (
    <header className="bg-background-surface">
      <div className="mx-auto flex max-w-480 flex-wrap items-center gap-y-3 px-6 py-3 lg:h-32.5 lg:flex-nowrap lg:px-10 lg:py-0 xl:px-16">
        <Link to="/" aria-label="홈으로 이동" className="shrink-0">
          <img
            src={logoUrl}
            alt="COMEBACK ROOM"
            className="h-auto w-48 sm:w-72 xl:w-auto xl:h-20"
          />
        </Link>

        {/* PC 검색창은 Figma 기준 x=592, 작은 화면에서는 두 번째 줄에 배치 */}
        {searchForm}

        <div className="flex min-w-0 flex-1 items-center justify-end gap-3 pl-3 sm:gap-6 sm:pl-6 lg:flex-auto lg:min-w-fit xl:min-w-0 xl:flex-1 xl:gap-10 xl:pl-10">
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
