import { isAxiosError } from 'axios';
import { useEffect, useState } from 'react';

import type { ApiErrorResponse } from '@/types/api';

// 노션 명세: 같은 이메일·purpose는 마지막 발급 후 60초가 지나야 재요청할 수 있다
const RESEND_COOLDOWN_SECONDS = 60;
// 발송 실패(503)도 서버는 발급 횟수에 넣으므로 대기시간을 건다
const COUNTED_ERROR_CODES = ['EMAIL_DELIVERY_FAILED', 'EMAIL_RESEND_TOO_SOON'];

// shortcut: 서버는 이메일별로 대기시간을 재지만 여기선 폼 하나에 하나만 잰다, 이메일을 바꿔 바로 보내야 하면 이메일별로 나눌 것
export const useResendCooldown = () => {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  // 요청 중 연타도 막도록 먼저 대기시간을 걸고, 서버가 횟수에 넣지 않은 실패면 푼다. 에러는 그대로 다시 던진다
  const sendWithCooldown = async (send: () => Promise<unknown>) => {
    setSecondsLeft(RESEND_COOLDOWN_SECONDS);
    try {
      await send();
    } catch (error) {
      const code = isAxiosError<ApiErrorResponse>(error) ? error.response?.data?.code : undefined;
      if (!code || !COUNTED_ERROR_CODES.includes(code)) setSecondsLeft(0);
      throw error;
    }
  };

  return { secondsLeft, sendWithCooldown };
};
