import { useParams, useSearchParams } from 'react-router-dom';

import { WatchingRoomContent } from '@/features/room/components/WatchingRoomContent';
import { LiveRoomContent } from '@/features/room/components/LiveRoomContent';

export const RoomPage = () => {
  const { roomId } = useParams();
  const [searchParams] = useSearchParams();

  const isPreview = import.meta.env.DEV && roomId === '1' && searchParams.get('preview') === 'true';

  return isPreview ? <LiveRoomContent /> : <WatchingRoomContent />;
};
