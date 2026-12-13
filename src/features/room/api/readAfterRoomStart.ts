import { isAxiosError } from 'axios';

// 상세 응답은 시각 기준으로 먼저 LIVE가 될 수 있다. 1초 주기의 시작 처리에서
// 참가 기록을 저장할 때까지 해당 기록을 요구하는 조회만 한 번 재시도한다.
export const readAfterRoomStart = async <T>(
  read: () => Promise<T>,
  pendingCode: string,
  signal?: AbortSignal,
): Promise<T> => {
  try {
    return await read();
  } catch (error) {
    if (
      !isAxiosError(error) ||
      error.response?.status !== 403 ||
      error.response.data?.code !== pendingCode
    )
      throw error;
    await new Promise((resolve) => window.setTimeout(resolve, 1500));
    signal?.throwIfAborted();
    return read();
  }
};
