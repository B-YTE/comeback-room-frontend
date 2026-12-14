import type { WatchingRoomListDto } from '../types/roomApi';

export const KEYWORD_LIMIT = 50;
export const roomKeyword = (value: string) => value.trim().slice(0, KEYWORD_LIMIT).trimEnd();

export const ROOM_PAGE_SIZE = 9;
const MAX_PAGE = 1001; // 서버 page 상한 1000에 대응하는 UI 페이지
export const SORT_PARAMS = {
  latest: 'LATEST',
  participants: 'PARTICIPANT',
  startTime: 'START',
} as const;
export const VISIBILITY_PARAMS = { all: 'ALL', public: 'PUBLIC', private: 'PRIVATE' } as const;

function option<T extends string>(options: Record<T, string>, value: string | null, fallback: T) {
  return (Object.keys(options) as T[]).find((key) => options[key] === value) ?? fallback;
}

export function readRoomList(params: URLSearchParams) {
  const raw = params.get('page') ?? '1';
  const page = /^[1-9]\d*$/.test(raw) && Number(raw) <= MAX_PAGE ? Number(raw) : 1;
  const status = params.get('status');
  const filters = {
    sort: option(SORT_PARAMS, params.get('sort'), 'latest'),
    visibility: option(VISIBILITY_PARAMS, params.get('visibility'), 'all'),
  };
  const query = {
    sort: SORT_PARAMS[filters.sort],
    visibility: VISIBILITY_PARAMS[filters.visibility],
    status: status === 'LIVE' || status === 'SCHEDULED' ? status : 'ALL',
    keyword: roomKeyword(params.get('keyword') ?? ''),
    page: page - 1,
    size: ROOM_PAGE_SIZE,
  } as const;
  return { page, filters, query };
}

export function listParams(
  current: URLSearchParams,
  page: number,
  changes: Record<string, string> = {},
) {
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(changes)) next.set(key, value);
  next.set('page', String(page));
  return next;
}

export function validatePage(data: WatchingRoomListDto, request: { page: number; size: number }) {
  const invalid = '시청방 목록 응답이 올바르지 않습니다.';
  if (!data || !Array.isArray(data.rooms)) throw new Error(invalid);
  const pageCount = Math.ceil(data.totalElements / request.size);
  const expectedNext = data.page + 1 < pageCount;
  const remaining = data.totalElements - request.page * request.size;
  if (
    data.page !== request.page ||
    data.size !== request.size ||
    !Number.isSafeInteger(data.totalElements) ||
    data.totalElements < 0 ||
    !Number.isSafeInteger(data.watchingNow) ||
    data.watchingNow < 0 ||
    typeof data.serverTime !== 'string' ||
    !Number.isFinite(Date.parse(data.serverTime)) ||
    data.hasNext !== expectedNext ||
    data.rooms.length !== Math.max(0, Math.min(request.size, remaining))
  ) {
    throw new Error(invalid);
  }
  return { ...data, pageCount: Math.min(MAX_PAGE, pageCount) };
}
