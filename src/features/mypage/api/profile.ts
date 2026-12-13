import { isAxiosError } from 'axios';
import { api } from '@/shared/api/axios';
import { getErrorMessage } from '@/shared/api/getErrorMessage';
import type { ApiErrorResponse, ApiResponse } from '@/types/api';

export interface ProfileDto {
  nickname: string;
  profileImageUrl: string | null;
}

export interface UpdateNicknameRequest {
  nickname: string;
}

const path = '/api/v1/profiles/me';

export const getProfile = async (signal: AbortSignal) => {
  const { data } = await api.get<ApiResponse<ProfileDto>>(path, { signal });
  return { ...data.data, profileImageUrl: data.data.profileImageUrl?.trim() || null };
};

export const updateNickname = async (body: UpdateNicknameRequest) => {
  const { data } = await api.patch<ApiResponse<Pick<ProfileDto, 'nickname'>>>(
    `${path}/nickname`,
    body,
  );
  return data.data;
};

export const getProfileErrorMessage = (error: unknown) => {
  if (isAxiosError<ApiErrorResponse>(error)) {
    if (error.response?.status === 401) return '인증이 필요합니다. 다시 로그인해주세요.';
    switch (error.response?.data?.code) {
      case 'DUPLICATE_NICKNAME':
        return '이미 사용 중인 닉네임입니다.';
      case 'INVALID_INPUT_VALUE':
        return '닉네임은 한글, 영문, 숫자로 2~10자까지 입력해주세요.';
      case 'PROFILE_NOT_FOUND':
        return '프로필을 찾을 수 없습니다.';
    }
  }
  return getErrorMessage(error);
};
