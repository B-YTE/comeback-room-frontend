import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { reportTime, type TimelineBucket } from '../types/report';

export default function ReactionTimeline({ data }: { data: TimelineBucket[] }) {
  if (!data.length) return <p>기록된 시간대가 없습니다.</p>;
  return (
    <div className="h-52 text-xs tabular-nums" role="group" aria-label="영상 시간대별 리액션 수">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart data={data} margin={{ top: 10, right: 12, bottom: 4, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-line-normal)" />
          <XAxis
            dataKey="startSecond"
            tickFormatter={reportTime}
            minTickGap={28}
            tickMargin={10}
            tickLine={false}
            stroke="var(--color-label-neutral)"
            interval="preserveStartEnd"
          />
          <YAxis
            allowDecimals={false}
            width="auto"
            tickMargin={8}
            tickLine={false}
            axisLine={false}
            stroke="var(--color-label-neutral)"
          />
          <Tooltip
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
          <Area
            dataKey="reactionCount"
            name="리액션"
            type="step"
            stroke="var(--color-primary-normal)"
            strokeWidth={2}
            fill="var(--color-primary-normal)"
            fillOpacity={0.16}
            dot={data.length === 1}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
