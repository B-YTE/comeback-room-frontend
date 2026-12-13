import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoomReactions, reactionTypes } from '../src/features/room/api/roomReactions.ts';

const counts = { HEART: 5, LAUGH: 2, SURPRISED: 1, FIRE: 3, CLAP: 1 };
const burst = { roomId: 42, type: 'REACTION_BURST', payload: { counts } };

function setup(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const frames = [];
  const subscriptions = [];
  const client = {
    connected: true,
    publish: (frame) => frames.push(frame),
    subscribe(destination, handler) {
      assert.equal(destination, '/sub/watching-rooms/42/reactions');
      subscriptions.push(handler);
    },
  };
  const reactions = createRoomReactions(42);
  const receive = (value = burst) => subscriptions.at(-1)({ body: JSON.stringify(value) });
  t.after(() => reactions.disconnect());
  return {
    reactions,
    client,
    frames,
    subscriptions,
    receive,
    tick: (ms) => t.mock.timers.tick(ms),
  };
}

test('LIVE 연결에서만 송신하며 클릭 제한과 서버 제한을 적용한다', (t) => {
  const { reactions, client, frames } = setup(t);
  let live = false;
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  reactions.connect(client, () => live);
  reactions.send('HEART');
  live = true;
  client.connected = false;
  reactions.send('HEART');
  assert.equal(frames.length, 0);
  client.connected = true;
  for (const type of reactionTypes) {
    reactions.send(type);
    reactions.send(type);
    now += 100;
  }
  assert.deepEqual(
    frames.map((f) => JSON.parse(f.body).reactionType),
    Object.keys(counts),
  );
  assert.ok(frames.every((f) => f.destination === '/pub/watching-rooms/42/reactions'));
  assert.deepEqual(reactions.getSnapshot().bursts, []);
  reactions.reportError('REACTION_RATE_LIMITED', '속도 제한');
  reactions.send('HEART');
  assert.equal(frames.length, 5);
  assert.equal(reactions.getSnapshot().error, '속도 제한');
  now += 1000;
  reactions.send('FIRE');
  assert.equal(frames.length, 6);
  client.publish = () => {
    throw new Error('closed');
  };
  now += 100;
  reactions.send('FIRE');
  assert.ok(reactions.getSnapshot().error);
  assert.equal(reactions.getSnapshot().bursts.length, 0);
});

test('다른 방, 다른 이벤트, 잘못된 JSON과 비정상 카운트를 무시한다', (t) => {
  const { reactions, client, receive, subscriptions, tick } = setup(t);
  reactions.connect(client, () => true);
  subscriptions[0]({ body: '{' });
  receive({ ...burst, roomId: 43 });
  receive({ ...burst, type: 'CHAT_MESSAGE' });
  receive({ ...burst, payload: null });
  for (const HEART of [-1, 1.2, '5', null, undefined]) {
    receive({ ...burst, payload: { counts: { ...counts, HEART } } });
  }
  tick(200);
  assert.deepEqual(reactions.getSnapshot().bursts, []);
});

test('대량 수신도 200ms 단위로 합산하고 최대 4묶음만 보관한 뒤 비운다', (t) => {
  const { reactions, client, receive, tick } = setup(t);
  reactions.connect(client, () => true);
  for (let i = 0; i < 1000; i++) receive();
  tick(200);
  assert.equal(reactions.getSnapshot().bursts[0].counts.HEART, 5000);
  for (let i = 0; i < 10; i++) {
    receive();
    tick(200);
    assert.ok(reactions.getSnapshot().bursts.length <= 4);
  }
  for (let i = 0; i < 4; i++) tick(200);
  assert.equal(reactions.getSnapshot().bursts.length, 0);
});

test('연결 종료와 재연결 사이의 타이머 및 이전 구독에서 오는 이벤트를 폐기한다', (t) => {
  const { reactions, client, receive, subscriptions, tick } = setup(t);
  reactions.connect(client, () => true);
  receive();
  reactions.disconnect();
  reactions.connect(client, () => true);
  subscriptions[0]({ body: JSON.stringify(burst) });
  receive();
  tick(200);
  assert.deepEqual(reactions.getSnapshot().bursts[0].counts, counts);
  reactions.disconnect();
  tick(1000);
  assert.deepEqual(reactions.getSnapshot().bursts, []);
});
