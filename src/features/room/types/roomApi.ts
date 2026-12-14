export type RoomStatus = 'SCHEDULED' | 'LIVE' | 'ENDED';

export interface HistoryRoomDto {
  roomId: number;
  isPublic: boolean;
  title: string;
  videoTitle: string;
  videoThumbnailUrl: string;
  videoDurationSeconds: number;
  status: RoomStatus;
  startAt: string;
  tags: string[];
}

export interface CreatedRoomDto extends HistoryRoomDto {
  privateCode: string | null;
  deletable: boolean;
}

export interface RoomPageDto<T> {
  rooms: T[];
  page: number;
  size: number;
  totalPages: number;
  hasNext: boolean;
}

export interface RoomDetailDto extends Omit<CreatedRoomDto, 'deletable'> {
  serverTime: string;
  videoUrl: string;
  host: { memberId: number; nickname: string };
  isHost: boolean;
  endAt: string;
  joinable: boolean;
  enterableAt: string | null;
  currentPositionSeconds: number | null;
  currentParticipants: number | null;
  totalParticipants: number | null;
  maxParticipants: number;
}

export interface SubscriptionDto {
  roomId: number;
  subscribed: boolean;
}
export interface JoinRoomRequest {
  privateCode?: string | null;
}
export interface JoinRoomDto {
  roomId: number;
  status: Exclude<RoomStatus, 'ENDED'>;
  serverTime: string;
  ticket: string;
  tabId: string;
  ticketExpiresInSeconds: number;
}

export interface PopularRoomDto {
  roomId: number;
  title: string;
  videoTitle: string;
  videoThumbnailUrl: string;
  videoDurationSeconds: number;
  host: { memberId: number; nickname: string | null; profileImageUrl: string | null };
  startAt: string;
  endAt: string;
  totalParticipants: number;
}

export type RoomEventDto =
  | {
      type: 'PARTICIPANT_COUNT_CHANGED';
      roomId: number;
      serverTime: string;
      payload: { currentParticipants: number };
    }
  | {
      type: 'ROOM_STARTED' | 'ROOM_ENDED' | 'ROOM_DELETED';
      roomId: number;
      serverTime: string;
      payload: null;
    };

export interface ParticipantDto {
  memberId: number;
  nickname: string;
  profileImageUrl: string | null;
  isHost: boolean;
}

export interface WatchingRoomDto {
  roomId: number;
  isPublic: boolean;
  title: string;
  videoTitle: string;
  videoThumbnailUrl: string;
  videoDurationSeconds: number;
  host: { memberId: number; nickname: string | null; profileImageUrl: string | null };
  status: Exclude<RoomStatus, 'ENDED'>;
  startAt: string;
  endAt: string;
  currentParticipants: number;
  maxParticipants: number;
  tags: string[];
}

export interface WatchingRoomListDto {
  serverTime: string;
  totalElements: number;
  watchingNow: number;
  rooms: WatchingRoomDto[];
  page: number;
  size: number;
  hasNext: boolean;
}
