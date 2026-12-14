import { useState } from 'react';
import { Button } from '@/shared/ui/Button';
import { Dialog } from '@/shared/ui/Dialog';
import type { RoomSnapshot } from '../types/roomEntry';

interface Props {
  detail: Pick<RoomSnapshot, 'roomId' | 'title'>;
  onClose: () => void;
}

export function ReplayShareDialog({ detail, onClose }: Props) {
  const url = `${window.location.origin}/rooms/${detail.roomId}`;
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');

  const copyLink = async () => {
    setPending(true);
    setNotice('');
    try {
      await navigator.clipboard.writeText(url);
      setNotice('링크가 복사되었습니다.');
    } catch {
      setNotice('링크를 복사하지 못했습니다. 위 링크를 직접 선택해 복사해 주세요.');
    } finally {
      setPending(false);
    }
  };

  const share = async () => {
    setPending(true);
    setNotice('');
    try {
      await navigator.share({ title: detail.title, url });
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) {
        setNotice('공유 메뉴를 열지 못했습니다. 링크 복사를 이용해 주세요.');
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog
      title="공유하기"
      onClose={onClose}
      className="w-[28rem] bg-[#17171C] py-10 sm:px-8 sm:py-10"
      contentClassName="gap-5"
    >
      <p className="select-all break-all rounded-medium bg-background-subtle p-4 typo-body-medium text-label-neutral">
        {url}
      </p>
      <div className="grid gap-3">
        <Button data-dialog-autofocus disabled={pending} onClick={copyLink}>
          링크 복사
        </Button>
        {typeof navigator.share === 'function' && (
          <Button variant="secondary" disabled={pending} onClick={share}>
            기기로 공유하기
          </Button>
        )}
      </div>
      <p role="status" className="text-center typo-body-medium text-label-normal empty:hidden">
        {notice}
      </p>
    </Dialog>
  );
}
