import { isAxiosError } from 'axios';
import { useRef, useState } from 'react';
import { getProfileErrorMessage } from '@/features/mypage/api/profile';
import { useProfile } from '@/features/mypage/hooks/useProfile';
import { useAuthStore } from '@/stores/useAuthStore';
import { Link } from 'react-router-dom';

import arrowUrl from '@/assets/mypage/arrow.svg';
import editUrl from '@/assets/mypage/edit.svg';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Button } from '@/shared/ui/Button';
import { TextField } from '@/shared/ui/TextField';
import { TextFieldButton } from '@/shared/ui/TextFieldButton';
import { IconMyStroke } from '@/shared/ui/icons';
import { cn } from '@/shared/utils/cn';
import { useLogout } from '@/shared/hooks/useLogout';

const NAVIGATION_ITEMS = [
  {
    title: '내 시청 목록',
    description: '지금까지 시청한 시청방을 확인해보세요.',
    to: '/mypage/viewing-list',
  },
  {
    title: '내가 만든 시청방',
    description: '내가 만든 시청방을 확인해보세요.',
    to: '/mypage/created-rooms',
  },
];

const SECTION_CLASS_NAME =
  'flex flex-col gap-10 rounded-extralarge border border-line-focus bg-background-surface p-6';

// Figma GUI > 마이페이지 (333:603).
export const MyPageContent = () => {
  const sessionId = useAuthStore((state) => state.sessionId);
  return <MyPageSession key={sessionId} />;
};

const withdrawalMessage = (error: unknown) => {
  if (!isAxiosError(error))
    return '회원 탈퇴 결과를 확인할 수 없습니다. 잠시 후 다시 확인해주세요.';
  const status = error.response?.status;
  if (!status) return '네트워크 문제로 탈퇴 결과를 확인할 수 없습니다. 연결 상태를 확인해주세요.';
  if (status === 401) return '로그인이 만료되었거나 유효하지 않습니다. 다시 로그인해주세요.';
  if (status === 404) return '회원 탈퇴 서비스를 찾을 수 없습니다. 잠시 후 다시 시도해주세요.';
  if (status >= 500)
    return '서버 오류로 탈퇴 결과를 확인할 수 없습니다. 잠시 후 다시 시도해주세요.';
  return '회원 탈퇴 요청에 실패했습니다. 잠시 후 다시 시도해주세요.';
};

const MyPageSession = () => {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const { logout, withdraw, isPending, error } = useLogout('mypage');
  const { profile, nickname, image } = useProfile(isPending);
  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? profile.data?.nickname ?? '';
  const valid = /^[가-힣a-zA-Z0-9]{2,10}$/.test(value);
  const submitting = useRef(false);
  const canSubmit =
    !!profile.data && valid && !nickname.isPending && value !== profile.data.nickname;
  const handleSubmit = () => {
    if (!canSubmit || submitting.current) return;
    submitting.current = true;
    nickname.mutate(
      { nickname: value },
      {
        onSuccess: () => setDraft(null),
        onSettled: () => {
          submitting.current = false;
        },
      },
    );
  };
  const [isWithdrawalOpen, setIsWithdrawalOpen] = useState(false);
  const [withdrawalError, setWithdrawalError] = useState('');
  const handleWithdrawal = async () => {
    setWithdrawalError('');
    try {
      await withdraw();
    } catch (error) {
      setWithdrawalError(withdrawalMessage(error));
    }
  };

  return (
    <div className="mx-auto mt-17.5 mb-17 flex w-full max-w-235 flex-col gap-16">
      <header className="flex flex-col items-center gap-2 text-center">
        <h1 className="typo-display-medium">마이 페이지</h1>
        <p className="typo-heading-h4 text-label-neutral">내 정보를 확인하고 관리할 수 있습니다.</p>
      </header>

      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2" aria-describedby="mypage-notice">
          {NAVIGATION_ITEMS.map(({ title, description, to }) => {
            const content = (
              <>
                <span className="flex min-w-0 flex-col gap-1.5">
                  <span className="typo-heading-h3">{title}</span>
                  <span className="typo-title-20-regular text-label-neutral">{description}</span>
                </span>
                <img src={arrowUrl} alt="" className="shrink-0" />
              </>
            );
            const className =
              'flex min-w-0 items-center justify-between gap-3 rounded-extralarge border border-line-focus bg-background-surface p-5 text-left hover:bg-interaction-selected focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus';
            return to ? (
              <Link key={title} to={to} className={className}>
                {content}
              </Link>
            ) : (
              <button key={title} type="button" disabled className={className}>
                {content}
              </button>
            );
          })}
        </div>

        <section className={cn(SECTION_CLASS_NAME, 'pb-16')} aria-labelledby="profile-title">
          <h2 id="profile-title" className="border-b border-line-normal px-6 py-3 typo-heading-h1">
            프로필
          </h2>
          <div className="flex flex-col items-center gap-8 px-4 sm:flex-row sm:gap-16 sm:px-8">
            <div className="relative shrink-0">
              <div className="flex size-45 items-center justify-center rounded-full bg-background-elevated">
                {profile.data?.profileImageUrl && failedImage !== profile.data.profileImageUrl ? (
                  <img
                    src={profile.data.profileImageUrl}
                    alt="프로필"
                    onError={() => setFailedImage(profile.data.profileImageUrl)}
                    className="size-full rounded-full object-cover"
                  />
                ) : (
                  <IconMyStroke className="size-20 text-label-neutral" aria-hidden="true" />
                )}
              </div>
              <input
                ref={input}
                type="file"
                hidden
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = '';
                  if (file) void image.upload(file);
                }}
              />
              <button
                type="button"
                disabled={!profile.data || image.pending || isPending}
                onClick={() => input.current?.click()}
                aria-busy={image.pending}
                aria-label="프로필 이미지 변경"
                aria-describedby="image-notice"
                className="absolute right-1 bottom-0 disabled:opacity-50"
              >
                <img src={editUrl} alt="" />
              </button>
            </div>
            <div className="flex w-full min-w-0 flex-col gap-3">
              <label htmlFor="mypage-nickname" className="typo-heading-h3">
                닉네임
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <TextField
                  id="mypage-nickname"
                  placeholder={profile.isPending ? '불러오는 중' : '닉네임'}
                  value={value}
                  onChange={(event) => {
                    setDraft(event.target.value);
                    nickname.reset();
                  }}
                  disabled={!profile.data || nickname.isPending}
                  aria-invalid={draft !== null && !valid}
                  aria-describedby="nickname-help mypage-notice"
                  className="h-15 min-w-0 flex-1 typo-heading-regular"
                />
                <TextFieldButton
                  disabled={!canSubmit}
                  onClick={handleSubmit}
                  className="h-15 w-full disabled:bg-label-normal disabled:text-background-base sm:w-42.5"
                >
                  닉네임 수정
                </TextFieldButton>
              </div>
              <p id="nickname-help" className="typo-title-20-regular text-label-neutral">
                2-10자의 한글, 영문, 숫자를 사용할 수 있습니다.
              </p>
            </div>
          </div>
          <p
            id="image-notice"
            role="status"
            className="text-center typo-body-medium text-label-neutral empty:hidden"
          >
            {image.pending ? '프로필 이미지를 업로드하고 있습니다.' : image.message}
            {!image.pending && failedImage && failedImage === profile.data?.profileImageUrl && (
              <span className="block">
                프로필 이미지를 불러오지 못했습니다.{' '}
                <button type="button" className="underline" onClick={() => setFailedImage(null)}>
                  다시 불러오기
                </button>
              </span>
            )}
          </p>
        </section>

        <section className={cn(SECTION_CLASS_NAME, 'pb-12')} aria-labelledby="account-title">
          <h2 id="account-title" className="border-b border-line-normal px-6 py-3 typo-heading-h1">
            계정
          </h2>
          <div
            className="mx-auto flex w-full max-w-134.5 flex-col gap-4"
            aria-describedby="mypage-notice"
          >
            <Button
              onClick={logout}
              disabled={isPending}
              aria-busy={isPending}
              className="disabled:bg-primary-normal disabled:text-label-strong"
            >
              {isPending && !isWithdrawalOpen ? '로그아웃 중…' : '로그아웃'}
            </Button>
            {error && (
              <p role="alert" className="text-center typo-body-medium text-status-negative">
                {error}
              </p>
            )}
            <Button
              disabled={isPending}
              onClick={() => {
                setWithdrawalError('');
                setIsWithdrawalOpen(true);
              }}
              variant="secondary"
              className="disabled:bg-background-elevated disabled:text-label-normal"
            >
              회원 탈퇴
            </Button>
          </div>
        </section>

        <p
          id="mypage-notice"
          role="status"
          className="text-center typo-body-medium text-label-neutral"
        >
          {profile.isFetching && !profile.data
            ? '프로필을 불러오는 중입니다.'
            : nickname.isError
              ? getProfileErrorMessage(nickname.error)
              : profile.isError
                ? getProfileErrorMessage(profile.error)
                : nickname.isSuccess && '닉네임이 수정되었습니다.'}
          {profile.isError && !profile.isFetching && (
            <button type="button" onClick={() => void profile.refetch()}>
              다시 시도
            </button>
          )}
        </p>
      </div>
      {isWithdrawalOpen && (
        <ConfirmDialog
          title="정말로 탈퇴하시겠어요?"
          description="탈퇴한 계정은 다시 복구할 수 없습니다."
          confirmLabel={isPending ? '탈퇴 처리 중…' : '탈퇴하기'}
          isPending={isPending}
          onConfirm={handleWithdrawal}
          onClose={() => setIsWithdrawalOpen(false)}
        >
          {withdrawalError && (
            <p role="alert" className="text-center typo-body-medium text-status-negative">
              {withdrawalError}
            </p>
          )}
        </ConfirmDialog>
      )}
    </div>
  );
};
