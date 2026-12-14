import { isAxiosError } from 'axios';
import { api } from '@/shared/api/axios';
import type { ApiResponse } from '@/types/api';
import { parseReport } from '../types/report';

export async function getRoomReport(roomId: number, signal: AbortSignal) {
  const response = await api.get<ApiResponse<unknown>>(`/api/v1/watching-rooms/${roomId}/report`, {
    signal,
  });
  return parseReport(response.data?.data, roomId);
}

export function reportError(error: Error) {
  if (!isAxiosError(error)) return error.message;
  switch (error.response?.status) {
    case 401:
      return '로그인 후 레포트를 확인해 주세요.';
    case 403:
      return '비공개 시청방의 레포트를 볼 권한이 없습니다.';
    case 404:
      return '존재하지 않는 시청방입니다.';
    case 409:
      return '아직 종료되지 않은 시청방입니다.';
    default:
      return (error.response?.status ?? 0) >= 500
        ? '서버 오류로 레포트를 불러오지 못했습니다.'
        : '레포트를 불러오지 못했습니다.';
  }
}
