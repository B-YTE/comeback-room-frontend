import { xShareHref } from '../xShare';
import { buttonBase } from '@/shared/ui/buttonStyles';
import { cn } from '@/shared/utils/cn';
import { useQuery } from '@tanstack/react-query';
import { kakaoOrigin, prepareKakao, shareRoom, thumbnailOptions } from '../kakaoShare';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/shared/ui/Button';
import { Dialog } from '@/shared/ui/Dialog';
import type { RoomSnapshot } from '../types/roomEntry';

interface Props {
  detail: Pick<RoomSnapshot, 'roomId' | 'title' | 'videoThumbnailUrl'>;
  onClose: () => void;
}

export function ReplayShareDialog({ detail, onClose }: Props) {
  const url = `${window.location.origin}/rooms/${detail.roomId}`;
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');

  const [sdk, setSdk] = useState<Awaited<ReturnType<typeof prepareKakao>> | null>();
  const thumbnail = useQuery(thumbnailOptions(sdk, detail.videoThumbnailUrl));
  const lastClick = useRef(-Infinity);
  const fallback =
    typeof navigator.share === 'function'
      ? '링크 복사나 기기 공유를 이용해 주세요.'
      : '링크 복사를 이용해 주세요.';

  useEffect(() => {
    if (!kakaoOrigin) return;
    let active = true;
    prepareKakao().then(
      (ready) => {
        if (active) setSdk(ready);
      },
      () => {
        if (active) setSdk(null);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  const shareKakao = () => {
    const now = performance.now();
    if (!sdk || thumbnail.isLoading || now - lastClick.current < 500) return;
    lastClick.current = now;
    try {
      // 클릭 직후 호출해야 팝업을 열 수 있습니다. SDK는 전송 결과를 제공하지 않습니다.
      shareRoom(sdk, detail.title, detail.roomId, thumbnail.data);
      setNotice('공유창이 열리지 않거나 도메인 오류가 표시되면 ' + fallback);
    } catch (error) {
      setNotice(
        error instanceof Error && error.name === 'AbortError'
          ? ''
          : '카카오톡 공유창을 열지 못했습니다. 팝업을 허용하거나 ' + fallback,
      );
    }
  };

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
        {kakaoOrigin && (
          <Button
            className="bg-[#FEE500] text-[#191919] hover:bg-[#F5DC00] active:bg-[#EBD300]"
            disabled={!sdk || thumbnail.isLoading || pending}
            onClick={shareKakao}
          >
            카카오톡으로 공유하기
          </Button>
        )}
        <a
          href={xShareHref(detail.roomId, detail.title)}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            buttonBase,
            'border border-line-normal bg-black text-white hover:bg-neutral-800 active:bg-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus',
          )}
        >
          X(트위터)로 공유하기
        </a>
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
        {notice || (sdk === null && '카카오톡 공유를 준비하지 못했습니다. ' + fallback)}
      </p>
    </Dialog>
  );
}
