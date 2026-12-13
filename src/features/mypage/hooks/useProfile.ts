import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getProfile, updateNickname, type ProfileDto } from '@/features/mypage/api/profile';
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

export const useProfile = () => {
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
  return { profile, nickname };
};
