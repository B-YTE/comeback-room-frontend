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

const imagePath = `${path}/profile-image`;
const invalidType = 'JPG, JPEG, PNG, WebP 파일만 선택해주세요.';
const expired = '업로드 링크가 만료되었습니다. 파일을 다시 선택해주세요.';
const uploadFailed = '이미지 업로드에 실패했습니다. 파일을 다시 선택해주세요.';

export function validateProfileImage(file: File) {
  if (!file.size) return '빈 파일은 업로드할 수 없습니다.';
  if (file.size > 5 * 1024 * 1024) return '5MB 이하의 이미지를 선택해주세요.';
  const valid =
    (file.type === 'image/jpeg' && /\.jpe?g$/i.test(file.name)) ||
    (file.type === 'image/png' && /\.png$/i.test(file.name)) ||
    (file.type === 'image/webp' && /\.webp$/i.test(file.name));
  if (!valid) return invalidType;
}

interface UploadTarget {
  uploadUrl: string;
  objectKey: string;
  expiresIn: number;
}

export async function requestImageUpload(file: File, signal: AbortSignal) {
  const { data } = await api.post<ApiResponse<UploadTarget>>(
    `${imagePath}/presigned-url`,
    { fileName: file.name, contentType: file.type },
    { signal, timeout: 15000 },
  );
  const target = data.data;
  if (
    !target?.uploadUrl?.startsWith('https://') ||
    !target.objectKey?.startsWith('profile-uploads/') ||
    !Number.isFinite(target.expiresIn)
  ) {
    throw new Error();
  }
  return target;
}

// S3 서명 요청에는 앱 인증 헤더와 쿠키를 보내지 않는다.
export async function putProfileImage(
  file: File,
  target: UploadTarget,
  started: number,
  signal: AbortSignal,
) {
  const expiresAt = started + target.expiresIn * 1000;
  if (Date.now() >= expiresAt) throw new Error(expired);
  const response = await fetch(target.uploadUrl, {
    method: 'PUT',
    body: file,
    headers: { 'Content-Type': file.type },
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.any?.([signal, AbortSignal.timeout(300_000)]) ?? signal,
  });
  if (!response.ok) {
    const body = await response.text();
    if (Date.now() >= expiresAt || /Request has expired|RequestExpired|ExpiredToken/i.test(body)) {
      throw new Error(expired);
    }
    throw new Error(uploadFailed);
  }
}

export async function confirmProfileImage(objectKey: string, signal: AbortSignal) {
  const { data } = await api.patch<ApiResponse<{ profileImageUrl: string }>>(
    imagePath,
    { objectKey },
    { signal, timeout: 30000 },
  );
  const url = data.data?.profileImageUrl?.trim();
  if (!url?.startsWith('https://')) throw new Error();
  return url;
}

export function imageErrorMessage(error: unknown, step: 'presign' | 'upload' | 'confirm') {
  if (step === 'upload')
    return error instanceof Error && error.message === expired ? expired : uploadFailed;
  if (isAxiosError<ApiErrorResponse>(error)) {
    const status = error.response?.status;
    if (status === 401) return '인증이 만료되었습니다. 다시 로그인해주세요.';
    if (status && status >= 500) return '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';
    switch (error.response?.data?.code) {
      case 'INVALID_IMAGE_TYPE':
        return invalidType;
      case 'INVALID_PROFILE_IMAGE':
        return '유효하지 않은 이미지입니다. 다른 파일을 선택해주세요.';
      case 'PROFILE_NOT_FOUND':
        return '프로필을 찾을 수 없습니다.';
    }
  }
  return step === 'presign'
    ? '업로드 링크를 발급받지 못했습니다. 다시 시도해주세요.'
    : '프로필 이미지 변경을 확정하지 못했습니다. 다시 시도해주세요.';
}
