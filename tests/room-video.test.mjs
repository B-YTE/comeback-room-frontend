// Node 24+  node --test tests/room-video.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { livePosition, liveSeekTarget, youtubeId } from '../src/features/room/api/video.ts';

const id = 'M7lc1UVf-VE';
test('YouTube 공유, 일반, 쇼츠, 임베드, 라이브 URL', () => {
  for (const path of [
    'youtu.be/',
    'www.youtube.com/watch?v=',
    'youtube.com/shorts/',
    'm.youtube.com/embed/',
    'youtube.com/live/',
  ]) {
    assert.equal(youtubeId('https://' + path + id + '#section'), id);
  }
  assert.equal(youtubeId('youtube.com/watch?list=a&v=' + id + '&t=100'), id);
});
test('잘못된 도메인, 경로, ID, 프로토콜 거부', () => {
  for (const value of [
    'https://youtube.com.fake.test/watch?v=' + id,
    'youtube.com/watch?v=short',
    'youtube.com/user/' + id,
    'youtu.be/' + id + 'x',
    'youtu.be/' + id + '/more',
    'https://youtube.com@evil.org/live/' + id,
    'ftp://youtu.be/' + id,
    null,
  ])
    assert.equal(youtubeId(value), null);
});
const detail = {
  status: 'LIVE',
  startAt: '2026-12-13T12:00:00',
  serverTime: '2026-12-13T03:02:00Z',
  endAt: '2026-12-13T12:05:00+09:00',
  videoDurationSeconds: 320,
  currentPositionSeconds: 117,
  sampledAt: 3000,
};
test('서버 위치 우선 및 표본 이후 경과 시간 반영', () => {
  assert.equal(livePosition(detail, 5500), 119.5);
  assert.equal(livePosition(detail, 2000), 117);
});
test('위치가 없을 때 KST와 UTC 혼합 처리', () => {
  assert.equal(livePosition({ ...detail, currentPositionSeconds: null }, 4000), 121);
  assert.equal(
    livePosition({ ...detail, status: 'SCHEDULED', serverTime: '2026-12-13T11:59:59' }, 3000),
    0,
  );
});
test('종료와 영상 길이 중 먼저 도달하는 값으로 제한', () => {
  assert.equal(livePosition(detail, 400000), 300);
  assert.equal(livePosition({ ...detail, videoDurationSeconds: 150 }, 400000), 150);
  assert.equal(livePosition({ ...detail, endAt: 'invalid' }, 3000), null);
});

test('LIVE 중간 입장 후 허용 오차 이내에서는 위치를 다시 이동하지 않는다', () => {
  for (const start of [5, 65, 120]) {
    const position = livePosition({ ...detail, currentPositionSeconds: start }, 6000);
    assert.equal(liveSeekTarget(position, start, 320, Infinity), null);
    assert.equal(liveSeekTarget(position, start + 6, 320, Infinity), null);
  }
});
test('버퍼링 후 큰 오차만 보정하고 5초 이내 연속 이동을 막는다', () => {
  assert.equal(liveSeekTarget(127, 120, 320, 4999), null);
  assert.equal(liveSeekTarget(127, 120, 320, 5000), 127);
  assert.equal(liveSeekTarget(127, 133, 320, 5000), 127);
  assert.equal(liveSeekTarget(127, 120, 123, 5000), null);
  assert.equal(liveSeekTarget(127, 110, 123, 5000), 123);
  assert.equal(liveSeekTarget(null, 0, 320, 5000), null);
});
