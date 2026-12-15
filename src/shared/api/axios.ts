import axios from 'axios';

import { apiBaseUrl } from '@/shared/config/api';
import { useAuthStore } from '@/stores/useAuthStore';

export const api = axios.create({
  baseURL: apiBaseUrl ?? undefined,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (!apiBaseUrl) throw new Error('VITE_API_BASE_URL 설정을 확인해 주세요.');
  if (config.url === '/api/v1/auth/refresh') return config;
  const accessToken = useAuthStore.getState().accessToken;

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});
