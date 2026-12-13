import { useEffect } from 'react';

import checkCircleIcon from '@/assets/room/check-circle.svg';
import { IconClose } from '@/shared/ui/icons';

const AUTO_CLOSE_MS = 3000;

interface RoomCreatedSnackbarProps {
  onClose: () => void;
}

// Figma GUI > 공개방 생성 시 스낵바 (node 600:5373)
export const RoomCreatedSnackbar = ({ onClose }: RoomCreatedSnackbarProps) => {
  useEffect(() => {
    const timer = setTimeout(onClose, AUTO_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      role="status"
      className="fixed top-32 left-1/2 z-50 flex w-245.5 max-w-[calc(100%_-_2rem)] -translate-x-1/2 items-center justify-between gap-6 rounded-large bg-background-elevated p-6 shadow-[0_5.33px_16px_0_#00000052]"
    >
      <div className="flex min-w-0 items-center gap-6">
        <img src={checkCircleIcon} alt="" width={60} height={60} className="size-15 shrink-0" />
        <p className="typo-heading-h1 text-label-normal">시청방이 생성되었습니다.</p>
      </div>
      <button
        type="button"
        aria-label="알림 닫기"
        onClick={onClose}
        className="shrink-0 rounded-small text-label-neutral hover:text-label-strong focus-visible:outline-2 focus-visible:outline-line-focus"
      >
        <IconClose className="size-12" />
      </button>
    </div>
  );
};
