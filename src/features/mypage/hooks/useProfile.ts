import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import {
  confirmProfileImage,
  imageErrorMessage,
  putProfileImage,
  requestImageUpload,
  validateProfileImage,
  getProfile,
  updateNickname,
  type ProfileDto,
} from '@/features/mypage/api/profile';
import { useAuthStore } from '@/stores/useAuthStore';

// 토큰을 캐시에 남기지 않고 계정 전환 전후의 요청을 구분한다.
const profileKey = (sessionId: number) => ['my-profile', sessionId] as const;

export const useProfileQuery = () => {
  const sessionId = useAuthStore((state) => state.sessionId);
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  return useQuery({
    queryKey: profileKey(sessionId),
    queryFn: ({ signal }) => getProfile(signal),
    enabled: isLoggedIn,
    staleTime: 60_000,
    gcTime: 0,
    retry: false,
  });
};

function useImageUpload(sessionId: number, loggingOut: boolean) {
  const client = useQueryClient();
  const active = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (loggingOut) active.current?.abort();
  }, [loggingOut]);

  const upload = async (file: File) => {
    const current = () => {
      const state = useAuthStore.getState();
      return state.isLoggedIn && state.sessionId === sessionId;
    };
    if (active.current || loggingOut || !current()) return;
    const invalid = validateProfileImage(file);
    if (invalid) {
      setMessage(invalid);
      return;
    }

    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    // 세션 전환 즉시 Axios 인터셉터 대기 중인 요청까지 취소한다.
    const unsubscribe = useAuthStore.subscribe(() => {
      if (!current()) controller.abort();
    });
    setPending(true);
    setMessage('');
    let step: 'presign' | 'upload' | 'confirm' = 'presign';
    try {
      const started = Date.now();
      const target = await requestImageUpload(file, signal);
      if (signal.aborted || !current()) return;
      step = 'upload';
      await putProfileImage(file, target, started, signal);
      if (signal.aborted || !current()) return;
      step = 'confirm';
      const profileImageUrl = await confirmProfileImage(target.objectKey, signal);
      if (!current()) return;
      const queryKey = profileKey(sessionId);
      await client.cancelQueries({ queryKey });
      if (!current()) return;
      client.setQueryData<ProfileDto>(
        queryKey,
        (previous) => previous && { ...previous, profileImageUrl },
      );
      setMessage('프로필 이미지가 변경되었습니다.');
    } catch (error) {
      if (!signal.aborted && current()) setMessage(imageErrorMessage(error, step));
    } finally {
      unsubscribe();
      active.current = null;
      setPending(false);
    }
  };
  return { upload, pending, message };
}

export const useProfile = (loggingOut: boolean) => {
  const client = useQueryClient();
  const profile = useProfileQuery();
  const sessionId = useAuthStore((state) => state.sessionId);
  const nickname = useMutation({
    mutationFn: updateNickname,
    onSuccess: async (updated) => {
      if (useAuthStore.getState().sessionId !== sessionId) return;
      const queryKey = profileKey(sessionId);
      await client.cancelQueries({ queryKey });
      client.setQueryData<ProfileDto>(
        queryKey,
        (previous) => previous && { ...previous, nickname: updated.nickname },
      );
    },
  });
  const image = useImageUpload(sessionId, loggingOut);
  return { profile, nickname, image };
};
