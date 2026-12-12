import type { JoinRoomDto } from '@/features/room/types/roomApi';

export interface RoomEntryTarget {
  id: string;
  source: 'mock' | 'backend';
  hasWatchingHistory?: boolean;
  entryCode?: string;
}

export type RoomEntryDialogState =
  | { kind: 'subscribe' | 'subscribed'; room: RoomEntryTarget; opensAt: string }
  | { kind: 'code'; room: RoomEntryTarget }
  | { kind: 'full' };

// Router state passed to /rooms/:roomId after a successful join.
export interface RoomPageState {
  entry: JoinRoomDto;
}
