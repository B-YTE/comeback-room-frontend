import { isAxiosError } from 'axios';
import { type SubmitEvent, useState } from 'react';
import { Link } from 'react-router-dom';

import { getErrorMessage } from '@/shared/api/getErrorMessage';
import { Button } from '@/shared/ui/Button';
import { useAuthStore } from '@/stores/useAuthStore';
import type { ApiErrorResponse } from '@/types/api';
import { googleSignUp } from '../api/auth';
import { GOOGLE_LOGIN_URL } from '../googleCallback';
import { AuthCard } from './AuthCard';
import { FormMessage } from './FormMessage';
import { NicknameField, SignupAgreements } from './SignupFields';

export function GoogleSignupForm({ signupToken }: { signupToken: string | null }) {
  const [verified, setVerified] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(!signupToken);
  const [duplicate, setDuplicate] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || expired || !signupToken) return;
    const data = new FormData(event.currentTarget);
    if (!verified || verified !== data.get('nickname')) {
      setError('닉네임 중복 확인을 완료해주세요.');
      return;
    }
    const termsAgreed = data.has('termsAgreed');
    const privacyAgreed = data.has('privacyAgreed');
    if (!termsAgreed || !privacyAgreed) {
      setError('필수 약관에 모두 동의해주세요.');
      return;
    }
    setPending(true);
    setError('');
    try {
      const accessToken = await googleSignUp({
        signupToken,
        nickname: verified,
        termsAgreed,
        privacyAgreed,
      });
      // 기존 GuestOnlyRoute가 로그인 상태 변경 시 홈으로 이동한다.
      useAuthStore.getState().setAccessToken(accessToken);
    } catch (cause) {
      const code = isAxiosError<ApiErrorResponse>(cause) ? cause.response?.data?.code : undefined;
      if (code === 'GOOGLE_LOGIN_FAILED') setExpired(true);
      else if (code === 'DUPLICATE_NICKNAME') {
        setVerified(null);
        setDuplicate(true);
      } else if (code === 'DUPLICATE_MEMBER') {
        setError('이미 가입된 계정입니다. 로그인해주세요.');
      } else setError(getErrorMessage(cause));
      setPending(false);
    }
  }

  return (
    <AuthCard className="max-sm:w-full max-sm:gap-10 max-sm:p-6">
      <h1 className="typo-heading-medium text-label-strong">구글 회원가입</h1>
      {expired ? (
        <div className="flex w-full flex-col gap-4">
          <p role="alert" className="typo-body-medium text-label-normal">
            구글 인증 정보가 없거나 만료되었습니다. 다시 인증해주세요.
          </p>
          <Button onClick={() => location.replace(GOOGLE_LOGIN_URL)}>구글로 다시 인증하기</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="flex w-full flex-col gap-8">
          <NicknameField
            disabled={pending}
            duplicate={duplicate}
            onVerified={(value) => {
              setDuplicate(false);
              setError('');
              setVerified(value);
            }}
          />
          <fieldset disabled={pending}>
            <SignupAgreements />
          </fieldset>
          <Button type="submit" disabled={pending}>
            회원가입 완료
          </Button>
          <FormMessage feedback={error ? { text: error, isError: true } : null} />
        </form>
      )}
      <Link className="typo-label-medium text-label-neutral" to="/login" replace>
        로그인으로 돌아가기
      </Link>
    </AuthCard>
  );
}
