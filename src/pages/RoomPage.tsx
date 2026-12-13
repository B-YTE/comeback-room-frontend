import { useParams, useSearchParams } from 'react-router-dom';

import { WatchingRoomContent } from '@/features/room/components/WatchingRoomContent';
import { LiveRoomContent } from '@/features/room/components/LiveRoomContent';

// 추가 ①
import { ReplayRoomContent } from '@/features/room/components/ReplayRoomContent';

export const RoomPage = () => {
  const { roomId } = useParams();
  const [searchParams] = useSearchParams();

  const isPreview = import.meta.env.DEV && roomId === '1' && searchParams.get('preview') === 'true';

  // 추가 ② 다시보기 화면 연결
  if (isPreview && searchParams.get('ui') === 'replay') {
    return <ReplayRoomContent />;
  }

  return isPreview ? <LiveRoomContent /> : <WatchingRoomContent />;
};
