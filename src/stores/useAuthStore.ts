import { create } from 'zustand';

// Access Token은 XSS 노출을 줄이려고 메모리에만 둔다. 새로고침 후에는 /auth/refresh로 복구한다.
interface AuthState {
  sessionId: number;
  accessToken: string | null;
  isLoggedIn: boolean;
  logoutUnauthorized: boolean;
  setAccessToken: (token: string | null, logoutUnauthorized?: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  sessionId: 0,
  accessToken: null,
  isLoggedIn: false,
  logoutUnauthorized: false,
  setAccessToken: (token, logoutUnauthorized = false) =>
    set((state) => ({
      sessionId: state.sessionId + 1,
      accessToken: token,
      isLoggedIn: token !== null,
      logoutUnauthorized,
    })),
}));
