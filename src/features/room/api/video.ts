import { roomTime } from './roomMapping.ts';
import type { RoomSnapshot } from '../types/roomEntry';

export function youtubeId(value: string) {
  if (typeof value !== 'string') return null;
  const raw = value.trim();
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
    if (url.username || url.password || url.port) return null;
    const host = url.hostname.replace(/^www\./, '');
    const path = url.pathname.replace(/\/$/, '');
    let id: string | null | undefined;
    if (host === 'youtu.be') id = path.slice(1);
    else if (['youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(host)) {
      id =
        path === '/watch'
          ? url.searchParams.get('v')
          : path.match(/^\/(?:embed|shorts|live)\/([^/]+)$/)?.[1];
    }
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function livePosition(detail: RoomSnapshot, now: number) {
  const { startAt, endAt, serverTime, currentPositionSeconds, videoDurationSeconds } = detail;
  const start = Date.parse(roomTime(startAt)),
    end = Date.parse(roomTime(endAt)),
    server = Date.parse(roomTime(serverTime));
  const base =
    detail.status === 'LIVE' &&
    currentPositionSeconds !== null &&
    Number.isFinite(currentPositionSeconds) &&
    currentPositionSeconds >= 0
      ? currentPositionSeconds
      : (server - start) / 1000;
  const elapsed = Math.max(0, now - detail.sampledAt) / 1000;
  const limit = Math.min(videoDurationSeconds, (end - start) / 1000);
  if (!Number.isFinite(base) || !Number.isFinite(limit) || limit <= 0) return null;
  return Math.min(limit, Math.max(0, base + elapsed));
}

// 이미 재생 중인 영상의 보정에만 적용한다. 초기 위치는 playerVars.start로 전달한다.
export function liveSeekTarget(
  position: number | null,
  current: number,
  duration: number,
  sinceSeekMs: number,
) {
  if (position === null || !Number.isFinite(current) || sinceSeekMs < 5000) return null;
  const goal = duration > 0 ? Math.min(position, duration) : position;
  return Math.abs(current - goal) > 3 ? goal : null;
}
