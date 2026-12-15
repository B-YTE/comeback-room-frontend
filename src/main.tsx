import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import { captureGoogleSignup, clearGoogleSignup } from '@/features/auth/googleCallback';
import { apiBaseUrl } from '@/shared/config/api';
import App from './App';
import './index.css';
import { refreshAccessToken } from '@/features/auth/api/auth';
import { useAuthStore } from '@/stores/useAuthStore';

captureGoogleSignup();

const queryClient = new QueryClient();

async function enableMocking() {
  if (!import.meta.env.DEV) {
    return;
  }

  const { worker } = await import('./mocks/browser');

  return worker.start({
    onUnhandledFrame: 'bypass',
  });
}

// 새로고침하면 메모리의 토큰이 사라지므로 렌더 전에 복구한다. 쿠키가 없거나 만료되면 비로그인으로 시작한다.
async function restoreSession() {
  localStorage.removeItem('accessToken'); // 이전 방식으로 저장된 토큰 정리
  try {
    const token = await refreshAccessToken();
    if (token) {
      clearGoogleSignup();
      useAuthStore.getState().setAccessToken(token);
    }
  } catch {
    // 401 등은 비로그인 상태로 두면 된다
  }
}

const root = createRoot(document.getElementById('root')!);
if (!apiBaseUrl) {
  root.render(
    <main role="alert" className="mx-auto max-w-2xl px-6 py-24 text-label-strong">
      <h1 className="typo-heading-h1">서버 주소 설정을 확인해 주세요</h1>
      <p className="mt-6">
        서버 주소가 없거나 잘못되어 서비스를 시작할 수 없습니다. 관리자에게 문의해 주세요.
      </p>
      <p className="mt-4">VITE_API_BASE_URL에 올바른 HTTP 또는 HTTPS 주소가 필요합니다.</p>
    </main>,
  );
} else {
  enableMocking()
    .then(restoreSession)
    .then(() => {
      root.render(
        <StrictMode>
          <BrowserRouter>
            <QueryClientProvider client={queryClient}>
              <App />
            </QueryClientProvider>
          </BrowserRouter>
        </StrictMode>,
      );
    });
}
