// X는 카카오 설정이나 현재 접속 주소와 무관하게 운영 도메인만 공유합니다.
const roomOrigin = 'https://comebackroom.vercel.app';

export function xShareHref(roomId: number, title: string) {
  // URL 23자와 구분 공백을 제외하고, 본문은 코드 포인트당 최대 2자로 계산합니다.
  const prefix = '🎬 ';
  const suffix = '\n\n컴백룸에서 함께 봐요! 💗\n\n#컴백룸';
  const limit = (280 - 23 - 1) / 2 - Array.from(prefix + suffix).length;
  const characters = Array.from(title.normalize());
  let displayTitle = title;
  if (characters.length > limit) {
    let end = 0;
    let remaining = limit - 1;
    for (const { segment } of new Intl.Segmenter().segment(title)) {
      remaining -= Array.from(segment.normalize()).length;
      if (remaining < 0) break;
      end += segment.length;
    }
    displayTitle = title.slice(0, end) + '…';
  }

  const intent = new URL('https://x.com/intent/post');
  intent.searchParams.set('text', prefix + displayTitle + suffix);
  intent.searchParams.set('url', new URL(`/rooms/${roomId}`, roomOrigin).href);
  return intent.href;
}
