import type { JoinRoomDto, RoomDetailDto } from '@/features/room/types/roomApi';

export type RoomSnapshot = RoomDetailDto & { sampledAt: number };

export interface RoomEntryTarget {
  id: string;
  source: 'mock' | 'backend';
  hasWatchingHistory?: boolean;
  entryCode?: string;
}

export type RoomEntryDialogState =
  | { kind: 'subscribe' | 'subscribed'; room: RoomEntryTarget; opensAt: string }
  | { kind: 'code'; room: RoomEntryTarget; detail: RoomSnapshot }
  | { kind: 'full' };

export interface JoinedRoom {
  kind: 'joined';
  entry: JoinRoomDto;
  detail: RoomSnapshot;
}

export type RoomSession = { kind: 'replay'; detail: RoomSnapshot } | JoinedRoom;
