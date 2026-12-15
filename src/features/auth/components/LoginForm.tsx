import { type SubmitEvent, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import googleLogoUrl from '@/assets/google-logo.png';
import logoWordmarkUrl from '@/assets/logo-wordmark.svg';
import { GOOGLE_LOGIN_URL } from '@/features/auth/googleCallback';
import { login } from '@/features/auth/api/auth';
import { AuthCard } from '@/features/auth/components/AuthCard';
import { type Feedback, FormMessage } from '@/features/auth/components/FormMessage';
import { getErrorMessage } from '@/shared/api/getErrorMessage';
import { Button } from '@/shared/ui/Button';
import { TextField } from '@/shared/ui/TextField';
import { useAuthStore } from '@/stores/useAuthStore';

// 세션 복구가 성공했다면 GuestOnlyRoute가 홈으로 이동시켜 이 화면은 표시되지 않는다.
function googleError(params: URLSearchParams) {
  if (params.get('google') === 'success')
    return '구글 로그인 정보를 불러오지 못했습니다. 다시 로그인해주세요.';
  if (params.get('error') === 'email_already_registered')
    return '이미 일반 계정으로 가입한 이메일입니다. 아이디와 비밀번호로 로그인해주세요.';
  if (params.get('error') === 'google_login_failed')
    return '구글 로그인이 취소되었거나 실패했습니다. 다시 시도해주세요.';
}

// Figma GUI > 1-1-1 로그인 (node 333:239)
export const LoginForm = () => {
  const logoutUnauthorized = useAuthStore((state) => state.logoutUnauthorized);
  const navigate = useNavigate();
  const setAccessToken = useAuthStore((state) => state.setAccessToken);
  const [params] = useSearchParams();
  const expired = useAuthStore((state) => state.sessionExpired);
  const message = expired
    ? '로그인 세션이 만료되었습니다. 다시 로그인해주세요.'
    : googleError(params);
  const [feedback, setFeedback] = useState<Feedback | null>(
    message
      ? { text: message, isError: true }
      : logoutUnauthorized
        ? {
            text: '인증이 유효하지 않아 서버 로그아웃을 확인하지 못했습니다. 다시 로그인해주세요.',
            isError: true,
          }
        : null,
  );
  const [isPending, setIsPending] = useState(false);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setIsPending(true);
    try {
      const { accessToken } = await login({
        loginId: String(formData.get('loginId')),
        password: String(formData.get('password')),
      });
      setAccessToken(accessToken);
      navigate('/', { replace: true });
    } catch (error) {
      setFeedback({ text: getErrorMessage(error), isError: true });
      setIsPending(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = GOOGLE_LOGIN_URL;
  };

  return (
    <AuthCard>
      <div className="flex flex-col items-center gap-4">
        <h1>
          <img src={logoWordmarkUrl} alt="COMEBACK ROOM" className="w-90" />
        </h1>
        <p className="typo-title-18-semibold text-label-normal">지금, 함께 보는 컴백의 순간</p>
      </div>

      <div className="flex w-full flex-col items-center gap-5 py-8.5">
        <form onSubmit={handleSubmit} className="flex w-full flex-col gap-8">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-4">
              <label htmlFor="login-id" className="typo-heading-h4 text-label-normal">
                아이디
              </label>
              <TextField
                id="login-id"
                name="loginId"
                autoComplete="username"
                placeholder="아이디를 입력해주세요"
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-4">
                <label htmlFor="login-password" className="typo-heading-h4 text-label-normal">
                  비밀번호
                </label>
                <TextField
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="비밀번호를 입력해주세요"
                  required
                />
              </div>
              <FormMessage feedback={feedback} />
              <p className="self-end typo-body-medium text-label-neutral">
                <Link to="/find-id">아이디</Link> / <Link to="/find-password">비밀번호 찾기</Link>
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <Button type="submit" disabled={isPending}>
              로그인
            </Button>
            <Button variant="secondary" onClick={handleGoogleLogin}>
              <img src={googleLogoUrl} alt="" className="size-9" />
              구글 로그인
            </Button>
          </div>
        </form>

        <p className="typo-label-medium text-label-neutral">
          계정이 없으신가요? <Link to="/signup">회원가입</Link>
        </p>
      </div>
    </AuthCard>
  );
};
