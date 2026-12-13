import { useState } from 'react';

import copyIcon from '@/assets/room/copy.svg';
import lockIcon from '@/assets/room/lock.svg';
import { Button } from '@/shared/ui/Button';
import { Dialog } from '@/shared/ui/Dialog';

interface PrivateRoomCreatedDialogProps {
  code: string;
  onClose: () => void;
}

// Figma GUI > 비공개방 생성 시 팝업창 (node 600:5374)
export const PrivateRoomCreatedDialog = ({ code, onClose }: PrivateRoomCreatedDialogProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Dialog
      title="시청방이 생성되었습니다."
      description="비공개방으로 생성되어 입장 코드가 필요해요."
      onClose={onClose}
      className="w-162.5"
    >
      <img src={lockIcon} alt="" width={80} height={80} className="order-first mx-auto -mb-3" />
      <div className="flex items-center justify-between rounded-large bg-background-elevated p-5">
        <span className="typo-heading-h4 text-label-neutral">입장코드</span>
        <span aria-hidden="true" className="h-9.5 w-px bg-line-normal" />
        <div className="flex items-center gap-6">
          <span className="typo-heading-medium text-label-strong">{code}</span>
          <button
            type="button"
            aria-label="입장 코드 복사"
            onClick={handleCopy}
            className="rounded-small focus-visible:outline-2 focus-visible:outline-line-focus"
          >
            <img src={copyIcon} alt="" width={40} height={40} />
          </button>
        </div>
      </div>
      <p role="status" className="sr-only">
        {copied ? '입장 코드를 복사했어요.' : ''}
      </p>
      <Button data-dialog-autofocus onClick={onClose}>
        확인
      </Button>
    </Dialog>
  );
};
