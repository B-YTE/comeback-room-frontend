import { sortedRoomTags, roomPageParams } from '../src/features/room/roomTags.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readRoomList, listParams, validatePage } from '../src/features/room/api/roomList.ts';

function response(totalElements, page = 0) {
  return {
    serverTime: '2026-12-14T13:30:00',
    page,
    size: 9,
    totalElements,
    watchingNow: 0,
    hasNext: (page + 1) * 9 < totalElements,
    rooms: Array.from({ length: Math.min(9, totalElements - page * 9) }, (_, i) => ({
      roomId: page * 9 + i + 1,
    })),
  };
}
for (const [total, pages, last] of [
  [0, 0, 0],
  [1, 1, 1],
  [9, 1, 9],
  [10, 2, 1],
  [23, 3, 5],
  [58, 7, 4],
]) {
  test('전체 ' + total + '건의 페이지 수와 마지막 페이지', () => {
    const page = Math.max(0, pages - 1);
    const data = validatePage(response(total, page), { page, size: 9 });
    assert.equal(data.pageCount, pages);
    assert.equal(data.rooms.length, last);
    assert.equal(data.hasNext, false);
  });
}
test('URL 페이지와 필터를 서버 조건으로 변환', () => {
  const params = new URLSearchParams('keyword=에스파&status=LIVE&sort=START&visibility=PRIVATE');
  for (const page of [1, 2, 3, 1001]) {
    const result = readRoomList(listParams(params, page));
    assert.deepEqual(result.query, {
      keyword: '에스파',
      status: 'LIVE',
      sort: 'START',
      visibility: 'PRIVATE',
      page: page - 1,
      size: 9,
    });
    assert.deepEqual(result.filters, { sort: 'startTime', visibility: 'private' });
  }
  assert.equal(params.has('page'), false);
});
test('잘못된 페이지·필터 및 50자 초과 검색어 정규화', () => {
  for (const page of ['0', '-1', '1.5', '1e2', '1002', 'abc', '']) {
    const { query } = readRoomList(
      new URLSearchParams({
        page,
        keyword: '가'.repeat(51),
        status: 'ENDED',
        sort: 'toString',
        visibility: 'bad',
      }),
    );
    assert.deepEqual(query, {
      page: 0,
      size: 9,
      keyword: '가'.repeat(50),
      status: 'ALL',
      visibility: 'ALL',
      sort: 'LATEST',
    });
  }
});
test('범위 초과 빈 페이지도 전체 개수로 복구 가능', () => {
  const data = validatePage(response(23, 7), { page: 7, size: 9 });
  assert.equal(data.pageCount, 3);
  assert.equal(data.totalElements, 23);
  assert.equal(validatePage(response(10000), { page: 0, size: 9 }).pageCount, 1001);
});
test('잘못된 메타데이터와 카드 개수 거부', () => {
  for (const fields of [
    { page: 1 },
    { page: '0' },
    { size: 0 },
    { size: 50 },
    { totalElements: -1 },
    { totalElements: 1.1 },
    { totalElements: '23' },
    { hasNext: false },
    { hasNext: 1 },
    { watchingNow: -1 },
    { serverTime: null },
    { rooms: [] },
    { rooms: null },
  ]) {
    assert.throws(() => validatePage({ ...response(23), ...fields }, { page: 0, size: 9 }));
  }
});

test('검색어의 바깥 공백만 제거하고 영문 대소문자 및 태그 공백을 서버에 전달한다', () => {
  for (const keyword of ['에스파', 'AeSpA', 'K Pop', '방장 닉네임', 'C++ & #1']) {
    const params = new URLSearchParams({ keyword: '  ' + keyword + '  ' });
    assert.deepEqual(readRoomList(new URLSearchParams(params.toString())).query, {
      keyword,
      page: 0,
      size: 9,
      status: 'ALL',
      visibility: 'ALL',
      sort: 'LATEST',
    });
  }
});

test('태그 순서와 공백, 대소문자를 정규화하고 반복 키로 인코딩한다', () => {
  const tags = ['에스파', 'K pop', 'C++ & #1'];
  const sorted = sortedRoomTags(tags);
  assert.deepEqual(sorted, sortedRoomTags(['kpop', 'C++&#1', '에스파']));
  assert.equal(tags[0], '에스파');
  const params = new URLSearchParams(roomPageParams(sorted, 2).toString());
  assert.deepEqual(params.getAll('tags'), ['C++&#1', 'KPOP', '에스파']);
  assert.equal(params.has('tags[]'), false);
  assert.equal(roomPageParams([], 0).toString(), 'page=0&size=5');
});
