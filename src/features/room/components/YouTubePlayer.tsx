import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react';
import { livePosition, liveSeekTarget, youtubeId } from '../api/video';
import { loadYouTube, type Player } from '../api/youtube';
import type { RoomSnapshot } from '../types/roomEntry';

type Props = { detail: RoomSnapshot } & (
  | { mode: 'LIVE'; overlay?: React.ReactNode }
  | {
      mode: 'REPLAY';
      seek: RefObject<((seconds: number) => void) | null>;
      time: RefObject<(() => number) | null>;
    }
);
function playbackError(code: number) {
  switch (code) {
    case 5:
      return '브라우저에서 영상을 재생할 수 없습니다. (YouTube 오류 5)';
    case 100:
      return '삭제되었거나 비공개인 영상입니다.';
    case 101:
    case 150:
      return '외부 재생이 제한된 영상입니다.';
    case 153:
      return 'YouTube에서 재생 사이트를 확인할 수 없습니다.';
    default:
      return 'YouTube 영상을 재생할 수 없습니다.';
  }
}

type State = 'loading' | 'ready' | 'playing' | 'paused' | 'buffering' | 'ended' | 'blocked';

export function YouTubePlayer(props: Props) {
  const id = youtubeId(props.detail.videoUrl);
  const [retry, setRetry] = useState(0);
  if (!id)
    return (
      <div
        role="alert"
        className="grid aspect-video place-items-center rounded-[20px] bg-black text-white"
      >
        올바른 YouTube 영상 주소가 아닙니다.
      </div>
    );
  return (
    <Embed key={id + props.mode + retry} {...props} id={id} retry={() => setRetry((n) => n + 1)} />
  );
}

function Embed(props: Props & { id: string; retry: () => void }) {
  const { id, detail, mode } = props;
  const live = mode === 'LIVE';
  const seek = live ? undefined : props.seek;
  const time = live ? undefined : props.time;
  const container = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>('loading');
  const [error, setError] = useState<{ message: string; replayAt?: number } | null>(null);
  const target = useEffectEvent(() => livePosition(detail, performance.now()));
  const manualPlay = useRef<(() => void) | null>(null);
  const check = useRef<(() => void) | null>(null);

  useEffect(() => {
    const host = container.current!;
    let disposed = false;
    let player: Player | undefined;
    let readyTimeout: number | undefined;
    let timer: number | undefined;
    let lastSeek = -Infinity;
    const stopSync = () => {
      window.clearInterval(timer);
      timer = undefined;
    };
    let started = false;
    let visible = false;
    let observer: IntersectionObserver | undefined;

    const sync = () => {
      // PLAYING 상태에서만 타이머가 존재한다. 탭 복귀와 상세 갱신도 같은 조건을 적용한다.
      if (disposed || timer === undefined || !player || document.hidden) return;
      const now = performance.now();
      const goal = liveSeekTarget(
        target(),
        player.getCurrentTime(),
        player.getDuration(),
        now - lastSeek,
      );
      if (goal !== null) {
        lastSeek = now;
        player.seekTo(goal, true);
      }
    };
    const start = () => {
      if (disposed || !player || !visible || document.hidden || started) return;
      started = true;
      observer?.disconnect();
      player.playVideo();
    };
    const resume = () => {
      start();
      sync();
    };
    const cleanup = () => {
      disposed = true;
      observer?.disconnect();
      document.removeEventListener('visibilitychange', resume);
      window.clearTimeout(readyTimeout);
      manualPlay.current = null;
      stopSync();
      check.current = null;
      if (seek) seek.current = null;
      if (time) time.current = null;
      player?.destroy();
      player = undefined;
      host.replaceChildren();
    };
    const fail = (message: string, replayAt?: number) => {
      if (disposed) return;
      cleanup();
      setError({ message, replayAt });
    };
    const initError = () => fail('YouTube 플레이어를 불러올 수 없습니다.');
    loadYouTube()
      .then((api) => {
        if (disposed) return;
        const node = document.createElement('div');
        host.replaceChildren(node);
        readyTimeout = window.setTimeout(initError, 20000);
        const position = live ? target() : 0;
        if (position === null) {
          fail('라이브 재생 위치를 확인할 수 없습니다.');
          return;
        }
        player = new api.Player(node, {
          width: '100%',
          height: '100%',
          videoId: id,
          playerVars: {
            origin: window.location.origin,
            playsinline: 1,
            start: Math.floor(position),
          },
          events: {
            onReady() {
              if (disposed) return;
              window.clearTimeout(readyTimeout);
              setState('ready');
              if (seek) {
                seek.current = (seconds) =>
                  player?.seekTo(Math.min(seconds, player.getDuration() || Infinity), true);
                if (time) time.current = () => player?.getCurrentTime() ?? 0;
                return;
              }
              manualPlay.current = () => player?.playVideo();
              check.current = sync;
              document.addEventListener('visibilitychange', resume);
              observer = new IntersectionObserver(
                ([entry]) => {
                  visible = entry.intersectionRatio >= 0.5;
                  start();
                },
                { threshold: 0.5 },
              );
              observer.observe(host);
            },
            onStateChange({ data }) {
              if (disposed) return;
              if (data !== 1) stopSync();
              if (data === 1) {
                if (live && timer === undefined) timer = window.setInterval(sync, 3000);
                started = true;
                setState('playing');
                sync();
              } else if (data === 0) setState('ended');
              else if (data === 2) setState('paused');
              else if (data === 3) setState((prev) => (prev === 'blocked' ? prev : 'buffering'));
            },
            onAutoplayBlocked() {
              if (!disposed && live) {
                stopSync();
                setState('blocked');
              }
            },
            onError({ data }) {
              if (disposed) return;
              const time = data === 5 ? player?.getCurrentTime?.() : undefined;
              fail(playbackError(data), data === 5 && Number.isFinite(time) ? time : undefined);
            },
          },
        });
      })
      .catch(initError);
    return cleanup;
  }, [id, live, seek, time]);
  useEffect(() => {
    check.current?.();
  }, [detail]);
  return (
    <>
      <div
        className={`relative aspect-video min-h-[200px] overflow-hidden bg-black ${live ? 'rounded-[20px]' : 'w-full rounded-extralarge'}`}
      >
        {error ? (
          <div
            role="alert"
            className="flex h-full flex-col items-center justify-center gap-3 text-white"
          >
            {error.message}
            {error.replayAt !== undefined && (
              <button
                className="underline"
                onClick={() => {
                  const time = live ? livePosition(detail, performance.now()) : error.replayAt;
                  const seconds = Math.max(0, Math.floor(time ?? 0));
                  window.open(
                    `https://www.youtube.com/watch?v=${id}&t=${seconds}s`,
                    '_blank',
                    'noopener,noreferrer',
                  );
                }}
              >
                YouTube에서 열기 (새 탭)
              </button>
            )}
            <button className="underline" onClick={props.retry}>
              다시 시도
            </button>
          </div>
        ) : (
          <div ref={container} className="h-full w-full" />
        )}
        {live && !error && props.overlay}
      </div>
      {!error && (
        <p role="status" className={`min-h-5 text-sm text-[#B9BAC1] ${live ? '' : 'empty:hidden'}`}>
          {state === 'blocked' ? (
            <>
              자동 재생이 차단됐습니다.{' '}
              <button
                className="font-semibold text-white underline"
                onClick={() => manualPlay.current?.()}
              >
                직접 재생
              </button>
            </>
          ) : state === 'loading' ? (
            '영상을 불러오는 중…'
          ) : state === 'buffering' ? (
            '버퍼링 중…'
          ) : live && state === 'paused' ? (
            '재생하면 현재 라이브 시점으로 이동합니다.'
          ) : state === 'ended' ? (
            '영상 재생이 끝났습니다.'
          ) : (
            ''
          )}
        </p>
      )}
    </>
  );
}
