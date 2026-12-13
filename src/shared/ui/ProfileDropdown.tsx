import { useId, useState } from 'react';
import { Link } from 'react-router-dom';

import { useLogout } from '@/shared/hooks/useLogout';
import { IconClock, IconHomeStroke, IconLogout, IconStock } from '@/shared/ui/icons';
import { cn } from '@/shared/utils/cn';

export interface NavbarUser {
  nickname: string;
  profileImageUrl?: string | null;
}

const links = [
  { to: '/mypage', label: '마이페이지', Icon: IconHomeStroke },
  { to: '/mypage/viewing-list', label: '시청 목록', Icon: IconClock },
  { to: '/mypage/created-rooms', label: '내가 만든 시청방', Icon: IconStock },
];

const itemStyle =
  'flex w-full items-center gap-5.25 rounded-medium px-5 py-3 typo-heading-medium text-label-normal';

const Avatar = ({ src }: { src?: string | null }) => {
  const [failed, setFailed] = useState(false);
  return src && !failed ? (
    <img
      onError={() => setFailed(true)}
      src={src}
      alt=""
      className="size-14 shrink-0 rounded-full object-cover"
    />
  ) : (
    <span aria-hidden="true" className="size-14 shrink-0 rounded-full bg-gray-200" />
  );
};

// Figma 612:7204. 알림과 같은 auto popover로 두 패널이 동시에 열리지 않게 한다.
export const ProfileDropdown = ({ user }: { user: NavbarUser }) => {
  const { logout, isPending, error } = useLogout('profile');
  const id = useId();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-controls={id}
        aria-expanded={open}
        aria-label={user.nickname ? `${user.nickname} 프로필 메뉴` : '프로필 메뉴'}
        title={user.nickname}
        className="flex min-h-16 min-w-0 items-center justify-center gap-5 rounded-small focus-visible:outline-2 focus-visible:outline-line-focus max-sm:size-16"
      >
        <Avatar key={user.profileImageUrl} src={user.profileImageUrl} />
        <span className="hidden w-[6em] truncate text-left typo-heading-medium text-label-strong sm:block lg:hidden xl:block">
          {user.nickname}
        </span>
      </button>
      <nav
        id={id}
        popover="auto"
        aria-label="프로필 메뉴"
        onToggle={(event) => setOpen(event.currentTarget.matches(':popover-open'))}
        onBlur={(event) => {
          const next = event.relatedTarget;
          if (
            next &&
            next.getAttribute('aria-controls') !== id &&
            !event.currentTarget.contains(next)
          ) {
            event.currentTarget.hidePopover();
          }
        }}
        className="inset-auto top-48 right-6 m-0 max-h-[calc(100dvh-9rem)] w-94.5 max-w-[calc(100%-2rem)] flex-col gap-4 overflow-y-auto rounded-large border border-line-normal bg-background-surface p-5 shadow-[0_5.33px_16px_-2.67px_#00000052] backdrop-blur-md open:flex lg:top-36 lg:right-10 lg:max-h-[calc(100dvh-7rem)] xl:right-[max(2rem,50%_-_38rem)]"
      >
        <div className="flex shrink-0 items-center gap-5 border-b border-line-strong px-8 py-5">
          <Avatar key={user.profileImageUrl} src={user.profileImageUrl} />
          <span className="truncate typo-heading-medium text-label-strong">{user.nickname}</span>
        </div>
        {links.map(({ to, label, Icon }) => (
          <Link
            key={to}
            to={to}
            className={cn(
              itemStyle,
              'hover:bg-interaction-selected focus-visible:bg-interaction-selected focus-visible:outline-2 focus-visible:outline-line-focus',
            )}
          >
            <Icon className="size-10 shrink-0" />
            {label}
          </Link>
        ))}
        <div className="border-t border-line-strong pt-2.5">
          <button
            type="button"
            disabled={isPending}
            aria-busy={isPending}
            onClick={logout}
            className={cn(
              itemStyle,
              'enabled:hover:bg-interaction-selected focus-visible:bg-interaction-selected focus-visible:outline-2 focus-visible:outline-line-focus disabled:cursor-wait',
            )}
          >
            <IconLogout className="size-10 shrink-0" />
            {isPending ? '로그아웃 중…' : '로그아웃'}
          </button>
          {error && (
            <p role="alert" className="px-5 typo-body-medium text-status-negative">
              {error}
            </p>
          )}
        </div>
      </nav>
    </>
  );
};
