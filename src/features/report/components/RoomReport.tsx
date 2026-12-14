import { lazy, Suspense, useState, type RefObject } from 'react';
import heart from '@/assets/room/heart.png';
import laugh from '@/assets/room/Laugh.png';
import surprise from '@/assets/room/surprise.png';
import fire from '@/assets/room/fire.png';
import clap from '@/assets/room/clap.png';
import { reportError } from '../api/report';
import { useRoomReport } from '../hooks/useRoomReport';
import { reportTime, type CompletedReport } from '../types/report';

const ReactionTimeline = lazy(() =>
  import('./ReactionTimeline').catch(() => ({
    default: () => <p role="alert">차트를 불러오지 못했습니다. 페이지를 새로고침해 주세요.</p>,
  })),
);

const reactions = {
  HEART: [heart, '하트'],
  LAUGH: [laugh, '웃음'],
  SURPRISED: [surprise, '놀람'],
  FIRE: [fire, '불꽃'],
  CLAP: [clap, '박수'],
};
const card = 'min-w-0 rounded-2xl bg-[#17171C] p-5 sm:p-6';
const title = 'typo-title-18-semibold mb-4';
type Seek = RefObject<((seconds: number) => void) | null>;

function PopularScenes({ report, seek }: { report: CompletedReport; seek: Seek }) {
  const [notice, setNotice] = useState('');
  if (!report.popularScenes.length) return <p>기록된 인기 장면이 없습니다.</p>;
  return (
    <>
      <ol className="grid gap-2">
        {report.popularScenes.map(({ rank, startSecond, endSecond, score }) => (
          <li key={rank}>
            <button
              type="button"
              className="flex w-full flex-wrap items-center gap-3 rounded-xl bg-background-elevated p-3 text-left hover:bg-background-interactive"
              onClick={() => {
                if (!seek.current) {
                  setNotice('영상을 불러온 후 다시 시도해 주세요.');
                  return;
                }
                seek.current(startSecond);
                setNotice(reportTime(startSecond) + ' 시점으로 이동했어요.');
              }}
            >
              <strong className="text-primary-normal">{rank}위</strong>
              <span className="tabular-nums">
                {reportTime(startSecond)} – {reportTime(endSecond)}
                <span className="block text-sm text-label-neutral">상대 인기 점수 {score}점</span>
              </span>
              <span className="ml-auto text-sm">
                장면 보기 <span aria-hidden="true">▶</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p role="status" className="mt-2 text-sm text-label-neutral">
        {notice}
      </p>
    </>
  );
}

export function RoomReport({ roomId, seek }: { roomId: number; seek: Seek }) {
  const query = useRoomReport(roomId);
  if (query.isPending)
    return (
      <p role="status" className={card}>
        레포트를 불러오는 중이에요.
      </p>
    );
  if (query.isError || query.data.reportStatus !== 'COMPLETED') {
    const message = query.isError
      ? reportError(query.error)
      : query.data.reportStatus === 'FAILED'
        ? '레포트 생성에 실패했습니다.'
        : '레포트를 생성하고 있어요. 잠시 후 다시 확인해 주세요.';
    return (
      <div className={card}>
        <p role={query.isError ? 'alert' : 'status'}>{message}</p>
        <button
          type="button"
          className="mt-3 font-semibold text-primary-normal disabled:text-label-disabled"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          {query.isFetching ? '확인 중…' : '레포트 새로고침'}
        </button>
      </div>
    );
  }
  const report = query.data;
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <dl className="grid gap-5 md:col-span-2 md:grid-cols-3">
        {(
          [
            ['총 참여 인원', report.totalParticipants, '명'],
            ['채팅 수', report.chatCount, '개'],
            ['전체 리액션', report.totalReactionCount, '개'],
          ] as const
        ).map(([label, value, unit]) => (
          <div className={card} key={label}>
            <dt className="mb-2 text-sm text-label-neutral">{label}</dt>
            <dd className="typo-heading-bold-24 tabular-nums">
              {value.toLocaleString('ko-KR')}
              {unit}
            </dd>
          </div>
        ))}
      </dl>
      <section className={card + ' md:col-span-2'}>
        <h3 className={title}>시간대별 리액션</h3>
        <Suspense
          fallback={
            <p role="status" className="h-52">
              차트를 불러오는 중이에요.
            </p>
          }
        >
          <ReactionTimeline data={report.reactionTimeline} />
        </Suspense>
      </section>
      <section className={card}>
        <h3 className={title}>TOP 리액션</h3>
        {!report.reactionStatistics.length && <p>기록된 리액션이 없습니다.</p>}
        <ol className="grid gap-3">
          {report.reactionStatistics.map(({ reactionType, count }, i) => {
            const [image, label] = reactions[reactionType];
            return (
              <li key={reactionType} className="flex items-center gap-3">
                <img className="size-8 object-contain" src={image} alt="" />
                {label}
                {i === 0 && count > 0 && (
                  <span className="rounded-full bg-primary-normal/15 px-2 text-sm font-bold text-primary-normal">
                    TOP 1
                  </span>
                )}
                <strong className="ml-auto tabular-nums">{count.toLocaleString('ko-KR')}개</strong>
              </li>
            );
          })}
        </ol>
      </section>
      <section className={card}>
        <h3 className={title}>인기 장면</h3>
        <PopularScenes report={report} seek={seek} />
      </section>
    </div>
  );
}
