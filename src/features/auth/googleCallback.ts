import { apiBaseUrl } from '@/shared/config/api';

export const GOOGLE_LOGIN_URL = `${apiBaseUrl}/api/v1/oauth2/authorization/google`;

// 라우터와 인증 초기화가 시작되기 전에 fragment를 지우고, 이력에는 가입 방식만 남긴다.
let pendingToken: string | null = null;

export function captureGoogleSignup() {
  if (location.pathname !== '/signup') return;
  const fragment = new URLSearchParams(location.hash.slice(1));
  if (!fragment.has('signupToken')) return;
  pendingToken = fragment.get('signupToken');
  history.replaceState({ ...history.state, googleSignup: true }, '', location.pathname);
}

export function readGoogleSignup() {
  if (!history.state?.googleSignup) return undefined;
  return pendingToken && /^[A-Za-z0-9_-]{43}$/.test(pendingToken) ? pendingToken : null;
}

export function clearGoogleSignup() {
  pendingToken = null;
}
