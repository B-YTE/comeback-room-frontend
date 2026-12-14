import { z } from 'zod';
import { REACTION_TYPES } from '../../room/api/reaction.ts';

const id = z.int().positive();
const count = z.int().nonnegative();
const interval = z.object({ startSecond: count, endSecond: count });
const statistic = z.object({ reactionType: z.enum(REACTION_TYPES), count });
const scene = interval.extend({ rank: id.max(3), score: count.max(100) });
const bucket = interval.extend({ reactionCount: count });

const completed = z
  .object({
    roomId: id,
    reportId: id,
    reportStatus: z.literal('COMPLETED'),
    totalParticipants: count,
    chatCount: count,
    totalReactionCount: count,
    videoDurationSecond: count,
    reactionStatistics: z.array(statistic).max(5),
    popularScenes: z.array(scene).max(3),
    reactionTimeline: z.array(bucket),
    createdAt: z.iso.datetime({ local: true, offset: true }),
  })
  .refine(({ reactionStatistics, popularScenes, reactionTimeline, videoDurationSecond }) => {
    const valid = (item: z.infer<typeof interval>) =>
      item.startSecond < item.endSecond && item.endSecond <= videoDurationSecond;
    return (
      new Set(reactionStatistics.map((s) => s.reactionType)).size === reactionStatistics.length &&
      new Set(popularScenes.map((s) => s.rank)).size === popularScenes.length &&
      popularScenes.every(valid) &&
      reactionTimeline.every(
        (b, i) => valid(b) && (!i || b.startSecond >= reactionTimeline[i - 1].endSecond),
      )
    );
  })
  .transform((data) => {
    data.reactionStatistics.sort(
      (a, b) =>
        b.count - a.count ||
        REACTION_TYPES.indexOf(a.reactionType) - REACTION_TYPES.indexOf(b.reactionType),
    );
    data.popularScenes.sort((a, b) => a.rank - b.rank);
    return data;
  });

const report = z.union([
  z.object({ roomId: id, reportId: id.optional(), reportStatus: z.literal('GENERATING') }),
  z.object({ roomId: id, reportId: id, reportStatus: z.literal('FAILED') }),
  completed,
]);
export type CompletedReport = z.infer<typeof completed>;
export type TimelineBucket = z.infer<typeof bucket>;

export function parseReport(value: unknown, roomId: number) {
  const result = report.safeParse(value);
  if (!result.success || result.data.roomId !== roomId)
    throw new Error('레포트 응답을 확인할 수 없습니다.');
  return result.data;
}

export function reportTime(seconds: number) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    (seconds >= 3600 ? pad(Math.floor(seconds / 3600)) + ':' : '') +
    pad(Math.floor(seconds / 60) % 60) +
    ':' +
    pad(seconds % 60)
  );
}
