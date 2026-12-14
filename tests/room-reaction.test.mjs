// Node 24+  node --test tests/room-*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readBurst, createReactionLimiter } from '../src/features/room/api/reaction.ts';

const counts = { HEART: 2, LAUGH: 1, SURPRISED: 1, FIRE: 1, CLAP: 1 };
const burst = (values = counts, overrides = {}) =>
  JSON.stringify({ type: 'REACTION_BURST', roomId: 84, payload: { counts: values }, ...overrides });

test('동시 수신한 5종 리액션을 집계 수만큼 표시', () => {
  assert.deepEqual(readBurst(burst(), 84), [
    'HEART',
    'HEART',
    'LAUGH',
    'SURPRISED',
    'FIRE',
    'CLAP',
  ]);
});
test('다른 방, 다른 이벤트, 잘못된 JSON과 payload 무시', () => {
  for (const body of [
    '{',
    'null',
    '{}',
    burst(counts, { roomId: '84' }),
    burst(counts, { type: 'CHAT_MESSAGE' }),
    burst(null),
    burst({ ...counts, OTHER: 1 }),
    burst({ HEART: 1 }),
  ])
    assert.deepEqual(readBurst(body, 84), []);
  assert.deepEqual(readBurst(burst(), 85), []);
});
test('잘못된 집계는 부분 표시하지 않음', () => {
  for (const CLAP of [-1, 0.5, null, '2', true, Number.MAX_VALUE])
    assert.deepEqual(readBurst(burst({ ...counts, CLAP }), 84), []);
  assert.deepEqual(readBurst(burst().replace('"CLAP":1', '"CLAP":1e999'), 84), []);
});
test('0건 제외 및 대량 집계의 타입별 표시 상한', () => {
  assert.equal(readBurst(burst({ ...counts, HEART: 0, FIRE: 999999 }), 84).length, 23);
});
test('12회 연속 클릭 중 10회 허용 후 100ms 단위로 회복', () => {
  const allow = createReactionLimiter();
  assert.equal(Array.from({ length: 12 }, () => allow(0)).filter(Boolean).length, 10);
  assert.equal(allow(99), false);
  assert.equal(allow(100), true);
  assert.equal(allow(100), false);
  assert.equal(Array.from({ length: 12 }, () => allow(5000)).filter(Boolean).length, 10);
});
