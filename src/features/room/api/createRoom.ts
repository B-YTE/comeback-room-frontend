import { api } from '@/shared/api/axios';
import type { ApiResponse } from '@/types/api';

export interface CreateRoomRequest {
  title: string;
  videoUrl: string;
  isPublic: boolean;
  /** 공개방이면 null (값이 있으면 400) */
  privateCode: string | null;
  maxParticipants: number;
  /** KST 기준 YYYY-MM-DDTHH:MM:SS */
  startAt: string;
  tags: string[];
}

export const createRoom = async (body: CreateRoomRequest) => {
  const { data } = await api.post<ApiResponse<{ roomId: number }>>('/api/v1/watching-rooms', body);
  return data.data;
};
