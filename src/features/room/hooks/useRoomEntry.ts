import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/useAuthStore';
import { useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  roomDetailOptions,
  getRoomDetail,
  getSubscription,
  joinRoom,
  subscribeRoom,
} from '@/features/room/api/roomEntry';
import { roomTime } from '@/features/room/api/roomMapping';
import type {
  RoomEntryDialogState,
  RoomEntryTarget,
  RoomSession,
  RoomSnapshot,
} from '@/features/room/types/roomEntry';
import type { JoinRoomDto, JoinRoomRequest } from '@/features/room/types/roomApi';
import type { ApiErrorResponse } from '@/types/api';
import { getErrorMessage } from '@/shared/api/getErrorMessage';

export const useRoomEntry = () => {
  const client = useQueryClient();
  const sessionId = useAuthStore((state) => state.sessionId);
  const [session, setSession] = useState<RoomSession | null>(null);
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<RoomEntryDialogState | null>(null);
  const [error, setError] = useState('');
  const [isPending, setIsPending] = useState(false);
  const busy = useRef(false);
  const generation = useRef(0);
  useEffect(
    () => () => {
      generation.current++;
    },
    [],
  );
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
    const current = () =>
      generation.current === version && useAuthStore.getState().sessionId === sessionId;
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
  const requestCode = (room: RoomEntryTarget, detail: RoomSnapshot) => {
    setSession(null);
    setDialog({ kind: 'code', room, detail });
    setError('');
  };
  const enter = async (
    room: RoomEntryTarget,
    detail: RoomSnapshot,
    request: JoinRoomRequest,
    current: () => boolean,
  ) => {
    let result: JoinRoomDto;
    try {
      result = await joinRoom(room, request);
    } catch (error) {
      const code = isAxiosError<ApiErrorResponse>(error) ? error.response?.data?.code : undefined;
      if (current() && code === 'PRIVATE_CODE_REQUIRED') {
        requestCode(room, detail);
        return;
      }
      if (current() && code === 'WATCHING_ROOM_FULL') {
        setDialog({ kind: 'full' });
        return;
      }
      if (current() && code === 'WATCHING_ROOM_NOT_JOINABLE') setDialog(null);
      throw error;
    }
    if (!current()) return;
    handleClose();
    if (room.source === 'backend') setSession({ kind: 'joined', entry: result, detail });
  };
  const handleOpen = (room: RoomEntryTarget) => {
    if (room.source === 'mock') return checkRoom(room);
    navigate(`/rooms/${room.id}`, {
      state: { fromList: true },
    });
  };
  const checkRoom = (room: RoomEntryTarget, mode: 'enter' | 'replay' = 'enter') =>
    run(async (current) => {
      if (mode === 'enter') setSession(null);
      // 종료 직전 진행 중이던 LIVE 조회와 분리해 클릭 이후의 상태를 확인한다.
      const detail =
        mode === 'replay'
          ? await getRoomDetail(room)
          : await client.fetchQuery(roomDetailOptions(room, sessionId));
      if (!current()) return;
      if (detail.status === 'ENDED') {
        if (room.source === 'backend') setSession({ kind: 'replay', detail });
        else setError('개발용 예시 방은 실제 다시보기에 연결되지 않습니다.');
        return;
      }
      if (mode === 'replay') {
        setError('다시보기 준비 중입니다. 잠시 후 다시 시도해 주세요.');
        return;
      }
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
      // 이미 접속 중인 회원은 정원이 차도 재입장할 수 있다. 코드와 정원은 참가 응답으로 확인한다.
      if (room.source === 'backend') {
        await enter(room, detail, {}, current);
        return;
      }
      if ((detail.currentParticipants ?? 0) >= detail.maxParticipants) {
        setDialog({ kind: 'full' });
        return;
      }
      if (!detail.isPublic && !detail.isHost && !room.hasWatchingHistory) {
        requestCode(room, detail);
        return;
      }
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
      if (current()) {
        if (dialog.room.source === 'mock') handleClose();
        else setDialog({ ...dialog, kind: 'subscribed' });
      }
    });
  const handleEnter = (privateCode: string) =>
    run(async (current) => {
      if (dialog?.kind !== 'code') return;
      await enter(dialog.room, dialog.detail, { privateCode }, current);
    });
  return {
    session,
    dialog,
    error,
    isPending,
    handleOpen,
    checkRoom,
    requestCode,
    handleClose,
    handleSubscribe,
    handleEnter,
  };
};
