import { create } from 'zustand';

export type SessionEndReason = 'logout-unauthorized' | 'expired';

// Access Token은 XSS 노출을 줄이려고 메모리에만 둔다. 새로고침 후에는 /auth/refresh로 복구한다.
interface AuthState {
  sessionId: number;
  accessToken: string | null;
  isLoggedIn: boolean;
  logoutUnauthorized: boolean;
  sessionExpired: boolean;
  setAccessToken: (token: string | null, reason?: SessionEndReason) => void;
  renewAccessToken: (token: string) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  sessionId: 0,
  accessToken: null,
  isLoggedIn: false,
  logoutUnauthorized: false,
  sessionExpired: false,
  // 갱신은 현재 로그인과 시청방을 유지한다. 로그인·로그아웃은 별도 세션 경계다.
  renewAccessToken: (token) => set({ accessToken: token }),
  setAccessToken: (token, reason) =>
    set((state) => ({
      sessionId: state.sessionId + 1,
      accessToken: token,
      isLoggedIn: token !== null,
      logoutUnauthorized: reason === 'logout-unauthorized',
      sessionExpired: reason === 'expired',
    })),
}));
