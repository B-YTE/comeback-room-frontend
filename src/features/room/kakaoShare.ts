import { queryOptions } from '@tanstack/react-query';

type RoomLink = { webUrl: string; mobileWebUrl: string };

type ShareMessage = {
  buttons: { title: string; link: RoomLink }[];
} & (
  | { objectType: 'text'; text: string; link: RoomLink }
  | {
      objectType: 'feed';
      content: { title: string; description: string; imageUrl: string; link: RoomLink };
    }
);

interface KakaoSDK {
  init(key: string): void;
  isInitialized(): boolean;
  Share: {
    scrapImage(settings: { imageUrl: string }): Promise<{
      infos: {
        original: {
          url: string;
          length: number;
          content_type: string;
          width: number;
          height: number;
        };
      };
    }>;
    sendDefault(message: ShareMessage): void;
  };
}

declare global {
  interface Window {
    Kakao?: KakaoSDK;
  }
}

const key = import.meta.env.VITE_KAKAO_JAVASCRIPT_KEY?.trim();

function productionOrigin(value?: string) {
  if (!value || !/^https:\/\/[^/?#@]+\/?$/i.test(value)) return;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return;
  }
  if (url.protocol !== 'https:' || url.href !== url.origin + '/') return;
  if (url.hostname.endsWith('.vercel.app') && url.hostname !== 'comebackroom.vercel.app') return;
  return url.origin;
}

export const kakaoOrigin = key && productionOrigin(import.meta.env.VITE_PUBLIC_SITE_URL);

let loading: Promise<KakaoSDK> | undefined;

function loadScript() {
  return new Promise<void>((resolve, reject) => {
    if (window.Kakao) return resolve();
    const script = document.createElement('script');
    script.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js';
    script.integrity = 'sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj';
    script.crossOrigin = 'anonymous';
    const timeout = window.setTimeout(fail, 10000);
    function fail() {
      clearTimeout(timeout);
      script.remove();
      reject(new Error('Kakao SDK load failed'));
    }
    script.onerror = fail;
    script.onload = () => {
      clearTimeout(timeout);
      if (!window.Kakao) return fail();
      resolve();
    };
    document.head.append(script);
  });
}

export function prepareKakao() {
  return (loading ??= loadScript()
    .then(() => {
      const sdk = window.Kakao;
      if (!sdk) throw new Error('Missing Kakao SDK');
      if (!sdk.isInitialized()) sdk.init(key);
      if (!sdk.isInitialized() || !sdk.Share?.sendDefault) throw new Error('Kakao SDK init failed');
      return sdk;
    })
    .catch((error) => {
      loading = undefined;
      throw error;
    }));
}

function parseImageUrl(value: string) {
  try {
    const url = new URL(value);
    if (!url.username && !url.password && !url.port) return url;
  } catch {
    return undefined;
  }
}

// 공개 YouTube 썸네일만 전달한다. 인증 정보나 서명된 쿼리는 스크랩하지 않는다.
function publicThumbnail(value: string) {
  const url = parseImageUrl(value);
  if (url?.protocol !== 'https:') return;
  if (!/^(?:i[1-4]?\.ytimg\.com|img\.youtube\.com)$/.test(url.hostname)) return;
  if (!/^\/vi(?:_webp)?\/[\w-]{11}\/[\w-]+\.(?:jpg|webp)$/.test(url.pathname)) return;
  return url.origin + url.pathname;
}

function kakaoImage(value: string) {
  const url = parseImageUrl(value);
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.pathname === '/') return;
  if (!url.hostname.endsWith('.kakaocdn.net') && !url.hostname.endsWith('.kakao.com')) return;
  // SDK 2.8.5가 k.kakaocdn.net의 원본 주소를 HTTP로 반환하기도 한다.
  url.protocol = 'https:';
  return url.href;
}

async function scrapThumbnail(sdk: KakaoSDK, imageUrl: string) {
  let timeout: number | undefined;
  try {
    const result = await Promise.race([
      sdk.Share.scrapImage({ imageUrl }),
      new Promise<undefined>((resolve) => {
        timeout = window.setTimeout(resolve, 3000);
      }),
    ]);
    return result && kakaoImage(result.infos.original.url);
  } catch {
    return undefined;
  } finally {
    clearTimeout(timeout);
  }
}

export function thumbnailOptions(sdk: KakaoSDK | null | undefined, thumbnail: string) {
  const imageUrl = publicThumbnail(thumbnail);
  return queryOptions({
    queryKey: ['kakao-thumbnail', imageUrl],
    enabled: Boolean(sdk && imageUrl),
    queryFn: async () => (sdk && imageUrl ? ((await scrapThumbnail(sdk, imageUrl)) ?? null) : null),
    // 성공한 URL만 재사용하고, 실패하면 다음 팝업에서 다시 준비한다.
    staleTime: (query) => (query.state.data ? 5 * 60_000 : 0),
    networkMode: 'always',
    gcTime: 5 * 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function shareRoom(sdk: KakaoSDK, title: string, roomId: number, imageUrl?: string | null) {
  if (!kakaoOrigin) throw new Error('Missing Kakao configuration');
  const url = `${kakaoOrigin}/rooms/${roomId}`;
  const link = { webUrl: url, mobileWebUrl: url };
  const description = 'COMEBACK ROOM에서 함께 시청하고 이야기해요!';
  const buttons = [{ title: '시청방 보러 가기', link }];
  if (imageUrl) {
    return sdk.Share.sendDefault({
      objectType: 'feed',
      content: { title, description, imageUrl, link },
      buttons,
    });
  }
  return sdk.Share.sendDefault({
    objectType: 'text',
    text: `${title}\n${description}`,
    link,
    buttons,
  });
}
