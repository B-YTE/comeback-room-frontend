import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseReport, reportTime } from '../src/features/report/types/report.ts';

const base = {
  roomId: 1,
  reportId: 2,
  reportStatus: 'COMPLETED',
  createdAt: '2026-12-14T09:30:00.123456',
  videoDurationSecond: 65,
  totalParticipants: 0,
  chatCount: 0,
  totalReactionCount: 0,
  reactionStatistics: [],
  popularScenes: [],
  reactionTimeline: [],
};
const interval = { startSecond: 60, endSecond: 65 };
test('완료된 레포트의 0과 빈 배열 유지', () => assert.deepEqual(parseReport(base, 1), base));
test('생성 중 행이 없거나 생성에 실패하면 통계를 채우지 않는다', () => {
  for (const input of [
    { roomId: 1, reportStatus: 'GENERATING' },
    { roomId: 1, reportId: 2, reportStatus: 'GENERATING' },
    { roomId: 1, reportId: 2, reportStatus: 'FAILED' },
  ])
    assert.deepEqual(parseReport(input, 1), input);
});
test('통계 내림차순과 enum 동률 순서, 서버 장면 순위, 마지막 구간', () => {
  const report = parseReport(
    {
      ...base,
      totalReactionCount: 8,
      reactionStatistics: [
        { reactionType: 'CLAP', count: 2 },
        { reactionType: 'FIRE', count: 4 },
        { reactionType: 'HEART', count: 2 },
      ],
      popularScenes: [
        { ...interval, rank: 2, score: 60 },
        { startSecond: 0, endSecond: 10, rank: 1, score: 100 },
      ],
      reactionTimeline: [
        { startSecond: 0, endSecond: 10, reactionCount: 5 },
        { ...interval, reactionCount: 3 },
      ],
    },
    1,
  );
  assert.deepEqual(
    report.reactionStatistics.map((x) => x.reactionType),
    ['FIRE', 'HEART', 'CLAP'],
  );
  assert.deepEqual(
    report.popularScenes.map((x) => x.rank),
    [1, 2],
  );
  assert.equal(report.reactionTimeline[1].endSecond, 65);
  assert.equal(reportTime(65), '01:05');
  assert.equal(reportTime(3601), '01:00:01');
});
test('타 방, 누락된 필드, 비정상 통계와 상태 거부', () => {
  for (const fields of [
    { roomId: 2 },
    { reportStatus: 'READY' },
    { chatCount: -1 },
    { totalParticipants: 0.5 },
    { totalReactionCount: Infinity },
    { createdAt: null },
    { videoDurationSecond: undefined },
    { reactionStatistics: [{ reactionType: 'LIKE', count: 0 }] },
    { reactionStatistics: [{ reactionType: 'FIRE', count: -1 }] },
    { popularScenes: [{ ...interval, rank: 1, score: 101 }] },
  ])
    assert.throws(() => parseReport({ ...base, ...fields }, 1));
});
test('영상 밖, 역전, 중복 구간 거부', () => {
  for (const pair of [
    [-1, 1],
    [0, 0],
    [1, 0],
    [60, 66],
    [0.5, 1],
  ]) {
    const [startSecond, endSecond] = pair;
    assert.throws(() =>
      parseReport({ ...base, reactionTimeline: [{ startSecond, endSecond, reactionCount: 0 }] }, 1),
    );
    assert.throws(() =>
      parseReport({ ...base, popularScenes: [{ startSecond, endSecond, rank: 1, score: 100 }] }, 1),
    );
  }
  assert.throws(() =>
    parseReport({ ...base, reactionTimeline: Array(2).fill({ ...interval, reactionCount: 1 }) }, 1),
  );
});
