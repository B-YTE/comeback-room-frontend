import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/useAuthStore';
import { getRoomReport } from '../api/report';

export function useRoomReport(roomId: number) {
  const sessionId = useAuthStore((s) => s.sessionId);
  return useQuery({
    queryKey: ['room-report', sessionId, roomId],
    queryFn: ({ signal }) => getRoomReport(roomId, signal),
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchIntervalInBackground: false,
    // 최초 응답 이후 5초 간격으로 최대 12회만 확인한다.
    refetchInterval: ({ state }) =>
      state.status === 'success' &&
      state.data?.reportStatus === 'GENERATING' &&
      state.dataUpdateCount <= 12
        ? 5000
        : false,
  });
}
