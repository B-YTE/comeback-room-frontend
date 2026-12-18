import { useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const TOP_ZONE = 32;
const DISTANCE = 16;

export function useNavbarScroll(notificationId?: string) {
  const ref = useRef<HTMLElement>(null);
  const { key, pathname } = useLocation();

  useLayoutEffect(() => {
    const header = ref.current;
    const room = /^\/rooms\/\d+\/?$/.test(pathname);
    if (!header || !(room || /^\/(?:popular\/?|mypage(?:\/.*)?)?$/.test(pathname))) return;

    const root = document.documentElement;
    const oldPadding = root.style.scrollPaddingTop;
    const position = () =>
      Math.max(0, Math.min(window.scrollY, root.scrollHeight - root.clientHeight));
    let anchor = position();
    let frame = 0;

    const show = () => {
      header.removeAttribute('data-hidden');
      anchor = position();
    };

    const update = () => {
      frame = 0;
      const y = position();
      const panel = notificationId && document.getElementById(notificationId);
      if (
        y <= TOP_ZONE ||
        header.matches(':focus-within') ||
        header.querySelector(':popover-open') ||
        (panel && panel.matches(':popover-open'))
      ) {
        show();
        return;
      }

      // 표시 중에는 최저점, 숨김 중에는 최고점에서 반대 방향 이동량을 잰다.
      if (header.hasAttribute('data-hidden')) {
        anchor = Math.max(anchor, y);
        if (anchor - y >= DISTANCE) show();
      } else {
        anchor = Math.min(anchor, y);
        // 원래 헤더 자리가 화면 밖으로 나간 뒤에만 숨겨 빈 공간을 방지한다.
        if (y >= header.offsetHeight && y - anchor >= DISTANCE) {
          header.setAttribute('data-hidden', '');
          anchor = y;
        }
      }
    };
    const scroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    // 같은 방 경로에서도 다시보기 콘텐츠가 마운트된 동안만 활성화한다.
    const resize = new ResizeObserver(() => {
      root.style.scrollPaddingTop = header.offsetHeight + 'px';
      show();
    });
    const activate = () => {
      if (room && !document.querySelector('[data-replay-room]')) return;
      observer?.disconnect();
      header.setAttribute('data-sticky', '');
      resize.observe(header);
      show();
      header.addEventListener('focusin', show);
      window.addEventListener('pageshow', show);
      window.addEventListener('scroll', scroll, { passive: true });
    };
    const observer = room ? new MutationObserver(activate) : null;
    const main = header.parentElement?.querySelector('main');
    if (main) observer?.observe(main, { childList: true });
    activate();

    return () => {
      observer?.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      header.removeEventListener('focusin', show);
      window.removeEventListener('pageshow', show);
      window.removeEventListener('scroll', scroll);
      root.style.scrollPaddingTop = oldPadding;
      header.removeAttribute('data-sticky');
      show();
    };
  }, [key, pathname, notificationId]);

  return ref;
}
