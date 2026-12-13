import type { RoomEntryTarget } from '@/features/room/types/roomEntry';
import type { CreatedRoomDto, HistoryRoomDto } from '@/features/room/types/roomApi';

export const formatDuration = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

// The API's startAt has KST semantics even when its ISO string has no offset.
export const roomTime = (value: string) =>
  /(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? value : `${value}+09:00`;

export const mapHistoryRoom = (room: HistoryRoomDto, source: RoomEntryTarget['source']) => ({
  id: String(room.roomId),
  source,
  title: room.title,
  description: room.videoTitle,
  hasWatchingHistory: true,
  thumbnail: room.videoThumbnailUrl,
  duration: formatDuration(room.videoDurationSeconds),
  tags: room.tags,
  viewedAt: roomTime(room.startAt),
  status: historyStatus(room.status),
  isPrivate: !room.isPublic,
});

export const mapCreatedRoom = (room: CreatedRoomDto, source: RoomEntryTarget['source']) => ({
  id: String(room.roomId),
  source,
  title: room.title,
  subtitle: room.videoTitle,
  thumbnail: room.videoThumbnailUrl,
  duration: formatDuration(room.videoDurationSeconds),
  tags: room.tags,
  startsAt: roomTime(room.startAt),
  status: ({ LIVE: 'live', ENDED: 'ended', SCHEDULED: 'scheduled' } as const)[room.status],
  showPrivateRoom: !room.isPublic,
  entryCode: room.privateCode ?? undefined,
  deletable: room.deletable,
});

export class HistoryStatusError extends Error {}

const historyStatus = (status: HistoryRoomDto['status']): 'live' | 'ended' | 'scheduled' => {
  if (status === 'SCHEDULED') return 'scheduled';
  if (status === 'LIVE') return 'live';
  if (status === 'ENDED') return 'ended';
  throw new HistoryStatusError(
    '시청 기록에 지원하지 않는 상태가 포함되어 있습니다. 목록을 다시 확인해주세요.',
  );
};
