import { useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  getRoomDetail,
  getSubscription,
  joinRoom,
  subscribeRoom,
} from '@/features/room/api/roomEntry';
import { roomTime } from '@/features/room/api/roomMapping';
import type {
  RoomEntryDialogState,
  RoomEntryTarget,
  RoomPageState,
} from '@/features/room/types/roomEntry';
import type { JoinRoomDto, JoinRoomRequest } from '@/features/room/types/roomApi';
import type { ApiErrorResponse } from '@/types/api';
import { getErrorMessage } from '@/shared/api/getErrorMessage';

export const useRoomEntry = () => {
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<RoomEntryDialogState | null>(null);
  const [error, setError] = useState('');
  const [isPending, setIsPending] = useState(false);
  const busy = useRef(false);
  const generation = useRef(0);
  const handleClose = () => {
    generation.current++;
    setDialog(null);
    setError('');
  };
  const run = async (action: (current: () => boolean) => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setIsPending(true);
    setError('');
    const version = generation.current;
    const current = () => generation.current === version;
    try {
      await action(current);
    } catch (error) {
      if (current())
        setError(
          error instanceof Error && !isAxiosError(error) ? error.message : getErrorMessage(error),
        );
    } finally {
      busy.current = false;
      setIsPending(false);
    }
  };
  const enter = async (room: RoomEntryTarget, request: JoinRoomRequest, current: () => boolean) => {
    let result: JoinRoomDto;
    try {
      result = await joinRoom(room, request);
    } catch (error) {
      const code = isAxiosError<ApiErrorResponse>(error) ? error.response?.data?.code : undefined;
      if (current() && code === 'WATCHING_ROOM_FULL') {
        setDialog({ kind: 'full' });
        return;
      }
      if (current() && code === 'WATCHING_ROOM_NOT_JOINABLE') setDialog(null);
      throw error;
    }
    if (current()) handleClose();
    // The ticket expires in seconds, so hand it to the room page right away (even if the dialog was dismissed).
    if (room.source === 'backend')
      navigate(`/rooms/${result.roomId}`, { state: { entry: result } satisfies RoomPageState });
  };
  const handleOpen = (room: RoomEntryTarget) =>
    run(async (current) => {
      const detail = await getRoomDetail(room);
      if (!current()) return;
      // Ended rooms use another team's report flow; do not call participants here.
      if (detail.status === 'ENDED') return;
      if (!detail.joinable) {
        if (
          detail.status === 'SCHEDULED' &&
          detail.isPublic &&
          detail.enterableAt &&
          Date.parse(roomTime(detail.serverTime)) < Date.parse(roomTime(detail.enterableAt))
        ) {
          const subscription = await getSubscription(room);
          if (current())
            setDialog({
              kind: subscription.subscribed ? 'subscribed' : 'subscribe',
              room,
              opensAt: roomTime(detail.enterableAt),
            });
        } else {
          setError('지금은 입장할 수 없는 시청방입니다.');
        }
        return;
      }
      if ((detail.currentParticipants ?? 0) >= detail.maxParticipants) {
        setDialog({ kind: 'full' });
        return;
      }
      if (!detail.isPublic && !detail.isHost && !room.hasWatchingHistory) {
        setDialog({ kind: 'code', room });
        return;
      }
      if (room.source === 'backend') await enter(room, {}, current);
    });
  const handleSubscribe = () =>
    run(async (current) => {
      if (dialog?.kind !== 'subscribe') return;
      try {
        const subscription = await subscribeRoom(dialog.room);
        if (!subscription.subscribed) throw new Error('알림 신청 상태를 확인할 수 없습니다.');
      } catch (error) {
        if (
          isAxiosError<ApiErrorResponse>(error) &&
          error.response?.data?.code === 'NOTIFICATION_ALREADY_SUBSCRIBED'
        ) {
          const subscription = await getSubscription(dialog.room);
          if (current() && subscription.subscribed) {
            setDialog({ ...dialog, kind: 'subscribed' });
            return;
          }
        }
        throw error;
      }
      if (current()) handleClose();
    });
  const handleEnter = (privateCode: string) =>
    run(async (current) => {
      if (dialog?.kind !== 'code') return;
      await enter(dialog.room, { privateCode }, current);
    });
  return { dialog, error, isPending, handleOpen, handleClose, handleSubscribe, handleEnter };
};
