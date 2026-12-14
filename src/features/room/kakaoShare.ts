type RoomLink = { webUrl: string; mobileWebUrl: string };

interface KakaoSDK {
  init(key: string): void;
  isInitialized(): boolean;
  Share: {
    sendDefault(message: {
      objectType: 'text';
      text: string;
      link: RoomLink;
      buttons: { title: string; link: RoomLink }[];
    }): void;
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

export function shareRoom(sdk: KakaoSDK, title: string, roomId: number) {
  if (!kakaoOrigin) throw new Error('Missing Kakao configuration');
  const url = `${kakaoOrigin}/rooms/${roomId}`;
  const link = { webUrl: url, mobileWebUrl: url };
  return sdk.Share.sendDefault({
    objectType: 'text',
    text: `${title}\nCOMEBACK ROOM에서 함께 시청하고 이야기해요!`,
    link,
    buttons: [{ title: '시청방 보러 가기', link }],
  });
}
