export interface Player {
  destroy(): void;
  playVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
}

interface YouTube {
  Player: new (
    node: HTMLElement,
    options: {
      width: string;
      height: string;
      videoId: string;
      playerVars: { origin: string; playsinline: 1; start: number };
      events: {
        onReady: () => void;
        onStateChange: (event: { data: number }) => void;
        onAutoplayBlocked: () => void;
        onError: (event: { data: number }) => void;
      };
    },
  ) => Player;
}

type ApiWindow = Window & { YT?: YouTube; onYouTubeIframeAPIReady?: () => void };
let loading: Promise<YouTube> | undefined;

export function loadYouTube() {
  const scope: ApiWindow = window;
  if (scope.YT?.Player) return Promise.resolve(scope.YT);
  if (loading) return loading;
  loading = new Promise<YouTube>((resolve, reject) => {
    const previous = scope.onYouTubeIframeAPIReady;
    const script = document.createElement('script');
    const cleanup = () => {
      window.clearTimeout(timeout);
      script.onerror = null;
      if (scope.onYouTubeIframeAPIReady === ready) scope.onYouTubeIframeAPIReady = previous;
    };
    const fail = () => {
      cleanup();
      script.remove();
      loading = undefined;
      reject(new Error('YouTube API 로드 실패'));
    };
    const ready = () => {
      if (scope.YT?.Player) {
        cleanup();
        resolve(scope.YT);
      } else fail();
      previous?.();
    };
    const timeout = window.setTimeout(fail, 15000);
    scope.onYouTubeIframeAPIReady = ready;
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = fail;
    document.head.append(script);
  });
  return loading;
}
