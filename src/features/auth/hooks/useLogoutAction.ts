import { useCallback, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useNavigate } from 'react-router-dom';

import { logout as requestLogout } from '@/features/auth/api/auth';
import { getErrorMessage } from '@/shared/api/getErrorMessage';
import type { LogoutSource } from '@/shared/hooks/useLogout';
import { useAuthStore } from '@/stores/useAuthStore';

const USER_QUERIES = [
  'notifications',
  'my-profile',
  'viewing-list',
  'created-rooms',
  'room-participants',
  'room-detail',
  'room-report',
  'polls',
];

// AppLayout에서 한 번만 생성해 두 버튼이 진행 상태와 클릭 잠금을 공유한다.
export const useLogoutAction = () => {
  const client = useQueryClient();
  const navigate = useNavigate();
  const beforeSessionClear = useRef<(() => Promise<void>) | null>(null);
  const registerBeforeSessionClear = useCallback((callback: () => Promise<void>) => {
    beforeSessionClear.current = callback;
    return () => {
      if (beforeSessionClear.current === callback) beforeSessionClear.current = null;
    };
  }, []);
  const busy = useRef(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<{ source: LogoutSource; message: string } | null>(null);

  const logout = async (source: LogoutSource) => {
    const { accessToken } = useAuthStore.getState();
    if (busy.current || !accessToken) return;
    busy.current = true;
    setIsPending(true);
    setError(null);

    let unauthorized = false;
    try {
      try {
        await requestLogout();
      } catch (err) {
        const status = isAxiosError(err) ? err.response?.status : undefined;
        if (status !== 401) {
          const message =
            status === 404
              ? '로그아웃 서비스를 사용할 수 없습니다. 잠시 후 다시 시도해주세요.'
              : getErrorMessage(err);
          setError({ source, message });
          return;
        }
        // 401이면 로컬 인증만 정리한다. 서버 세션 종료는 확인되지 않았다.
        unauthorized = true;
      }
      // 로그아웃 실패 시에는 진행 중인 시청방을 유지한다.
      if (useAuthStore.getState().accessToken === accessToken) {
        await beforeSessionClear.current?.();
      }
    } finally {
      busy.current = false;
      setIsPending(false);
    }
    if (useAuthStore.getState().accessToken !== accessToken) return;

    useAuthStore.getState().setAccessToken(null, unauthorized);
    // removeQueries는 진행 중인 조회도 취소한다. 공용 인기 시청방은 유지한다.
    client.removeQueries({
      predicate: ({ queryKey }) => USER_QUERIES.includes(String(queryKey[0])),
    });
    // 현재 mutation은 모두 로그인 사용자의 변경 요청이며 입력값도 캐시에 남는다.
    client.getMutationCache().clear();
    navigate('/login', { replace: true });
  };

  return { registerBeforeSessionClear, logout, isPending, error };
};
