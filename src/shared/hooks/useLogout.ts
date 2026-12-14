import { createContext, useContext } from 'react';

export type LogoutSource = 'profile' | 'mypage';

interface LogoutAction {
  registerBeforeSessionClear: (callback: () => Promise<void>) => () => void;
  withdraw: () => Promise<void>;
  logout: (source: LogoutSource) => Promise<void>;
  isPending: boolean;
  error: { source: LogoutSource; message: string } | null;
}

export const LogoutContext = createContext<LogoutAction | null>(null);

export const useLogout = (source: LogoutSource) => {
  const action = useContext(LogoutContext);
  if (!action) throw new Error('로그아웃은 AppLayout 안에서만 사용할 수 있습니다.');
  return {
    withdraw: action.withdraw,
    logout: () => action.logout(source),
    isPending: action.isPending,
    error: action.error?.source === source ? action.error.message : null,
  };
};
