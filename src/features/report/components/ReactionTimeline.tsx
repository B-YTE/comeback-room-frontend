import { Bar, BarChart, ResponsiveContainer, Tooltip, YAxis } from 'recharts';
import { reportTime, type TimelineBucket } from '../types/report';

export default function ReactionTimeline({ data }: { data: TimelineBucket[] }) {
  const peak = data.reduce<TimelineBucket | undefined>(
    (best, b) => (b.reactionCount > (best?.reactionCount ?? 0) ? b : best),
    undefined,
  );
  const end = data.at(-1)?.endSecond ?? 0;
  const ticks = Math.min(end, 4);
  const bars = data.map((b) => ({
    ...b,
    fill:
      peak && b.reactionCount >= peak.reactionCount * 0.6
        ? 'var(--color-primary-normal)'
        : 'var(--color-gray-500)',
  }));
  return (
    <>
      <div className="mb-7 flex flex-wrap items-center gap-3 sm:gap-5">
        <h3 className="typo-heading-bold-24">리액션 타임라인</h3>
        <p className="typo-title-20-regular text-label-neutral max-sm:order-last max-sm:w-full">
          반응이 몰렸던 순간을 다시 확인해요
        </p>
        {peak && (
          <span className="ml-auto rounded-full bg-pink-900 px-4 py-1.5 text-pink-400 typo-title-20-regular">
            피크 {reportTime(peak.startSecond)}
          </span>
        )}
      </div>
      {!data.length ? (
        <p>기록된 시간대가 없습니다.</p>
      ) : (
        <>
          <div
            className="h-33 text-xs tabular-nums"
            role="group"
            aria-label="영상 시간대별 리액션 수"
          >
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={bars}
                barCategoryGap="17%"
                margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
              >
                <YAxis hide domain={[0, peak?.reactionCount ?? 1]} />
                <Tooltip
                  cursor={{ fill: 'var(--color-background-elevated)' }}
                  isAnimationActive={false}
                  content={({ active, payload }) => {
                    const bucket: TimelineBucket | undefined = payload?.[0]?.payload;
                    return active && bucket ? (
                      <div className="rounded-lg bg-background-subtle p-3 shadow-lg">
                        <p className="text-label-neutral">
                          {reportTime(bucket.startSecond)} – {reportTime(bucket.endSecond)}
                        </p>
                        <strong>리액션 {bucket.reactionCount.toLocaleString('ko-KR')}개</strong>
                      </div>
                    ) : null;
                  }}
                />

                <Bar
                  dataKey="reactionCount"
                  name="리액션"
                  radius={3}
                  maxBarSize={16}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-5 flex justify-between typo-title-18-regular text-label-assistive tabular-nums">
            {Array.from({ length: ticks + 1 }, (_, i) => (
              <span key={i} className={ticks === 4 && i % 2 ? 'max-sm:hidden' : ''}>
                {reportTime(Math.round((end * i) / ticks))}
              </span>
            ))}
          </div>
          {!peak && <p className="typo-title-20-regular text-label-neutral">리액션 0개</p>}
        </>
      )}
    </>
  );
}
