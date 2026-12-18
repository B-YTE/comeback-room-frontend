import { lazy, Suspense, useState } from 'react';
import play from '@/assets/replay/IconPlay.svg';
import next from '@/assets/replay/IconNext.svg';
import { MostUsedReactions } from './RecordedReactions';
import { reportError } from '../api/report';
import { useRoomReport } from '../hooks/useRoomReport';
import { reportTime, type CompletedReport } from '../types/report';

const ReactionTimeline = lazy(() =>
  import('./ReactionTimeline').catch(() => ({
    default: () => <p role="alert">차트를 불러오지 못했습니다. 페이지를 새로고침해 주세요.</p>,
  })),
);

const card = 'min-w-0 rounded-extralarge bg-background-surface p-6 sm:p-8';
type SelectScene = (seconds: number) => boolean;

function PopularScenes({
  report,
  onSceneSelect,
}: {
  report: CompletedReport;
  onSceneSelect: SelectScene;
}) {
  const [notice, setNotice] = useState('');
  if (!report.popularScenes.length) return <p>기록된 인기 장면이 없습니다.</p>;
  return (
    <>
      <ol className="grid gap-5">
        {report.popularScenes.map(({ rank, startSecond, endSecond, score }) => (
          <li key={rank}>
            <button
              type="button"
              aria-label={
                rank + '위 ' + reportTime(startSecond) + ' 장면 보기, 상대 인기 점수 ' + score + '%'
              }
              title={
                reportTime(startSecond) +
                ' – ' +
                reportTime(endSecond) +
                ' · 상대 인기 점수 ' +
                score +
                '%'
              }
              className="flex min-h-15.5 w-full items-center justify-between gap-3 rounded-medium text-left typo-title-20-regular text-label-neutral hover:bg-background-elevated"
              onClick={() => {
                if (!onSceneSelect(startSecond)) {
                  setNotice('영상을 불러온 후 다시 시도해 주세요.');
                  return;
                }
                setNotice(reportTime(startSecond) + ' 시점으로 이동했어요.');
              }}
            >
              <span className="flex items-center gap-2 sm:gap-6 sm:w-1/4">
                <strong
                  className={`typo-heading-bold-28 ${['text-primary-normal', 'text-purple-500', 'text-label-neutral'][rank - 1]}`}
                >
                  {String(rank).padStart(2, '0')}
                </strong>
                <span className="flex items-center gap-2 rounded-full bg-background-elevated px-3 py-2 tabular-nums sm:px-4">
                  <img src={play} alt="" className="size-4" />
                  {reportTime(startSecond)}
                </span>
              </span>
              <span className="h-2 flex-1 rounded-full bg-background-elevated sm:max-w-[45%]">
                <span
                  className={`block h-full rounded-full ${['bg-primary-normal', 'bg-purple-500', 'bg-gray-600'][rank - 1]}`}
                  style={{ width: score + '%' }}
                />
              </span>
              <span className="flex items-center justify-end gap-2 sm:w-1/4 sm:gap-6">
                {score}%<img src={next} alt="" className="size-5.5" />
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p role="status" className="mt-2 empty:hidden text-sm text-label-neutral">
        {notice}
      </p>
    </>
  );
}

export function RoomReport({
  query,
  onSceneSelect,
  archivedPoll,
}: {
  query: ReturnType<typeof useRoomReport>;
  onSceneSelect: SelectScene;
  archivedPoll: React.ReactNode;
}) {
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
    <div className="grid gap-8 md:grid-cols-2">
      <dl className="grid grid-cols-3 gap-2 sm:gap-6.5 md:col-span-2">
        {(
          [
            ['총 참여 인원', report.totalParticipants, '명', '●', 'text-primary-normal'],
            ['채팅 수', report.chatCount, '개', '▦', 'text-purple-300'],
            ['리액션 수', report.totalReactionCount, '회', '♥', 'text-lime-400'],
          ] as const
        ).map(([label, value, unit, icon, color]) => (
          <div
            key={label}
            className="relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-extralarge bg-background-surface p-3 text-center text-label-neutral typo-title-20-regular sm:min-h-37.5 sm:items-start sm:py-6 sm:pr-4 sm:pl-28 sm:text-left"
          >
            <dt className="flex flex-col items-center gap-2">
              <span
                aria-hidden="true"
                className={`grid size-12 place-items-center rounded-large bg-background-elevated text-[20px] sm:absolute sm:left-8 sm:top-1/2 sm:size-15 sm:-translate-y-1/2 ${color}`}
              >
                {icon}
              </span>
              {label}
            </dt>
            <dd className="tabular-nums">
              <strong className="mr-1 typo-heading-bold-28 text-label-strong sm:mr-2 sm:typo-heading-h1">
                {value.toLocaleString('ko-KR')}
              </strong>
              {unit}
            </dd>
          </div>
        ))}
      </dl>
      <section className={card + ' md:col-span-2'}>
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
      <section className={card + ' sm:min-h-78.5'}>
        <h3 className="mb-8 typo-heading-bold-24">가장 많이 보낸 리액션</h3>
        <MostUsedReactions data={report.reactionStatistics} />
      </section>
      <section className={card + ' grid content-start gap-5'}>{archivedPoll}</section>
      <section className={card + ' md:col-span-2'}>
        <h3 className="mb-6 flex flex-wrap items-center gap-5 typo-heading-bold-24">
          인기 장면
          <span className="typo-title-20-regular text-label-neutral">
            팬들의 반응이 가장 뜨거웠던 순간
          </span>
        </h3>
        <PopularScenes report={report} onSceneSelect={onSceneSelect} />
      </section>
    </div>
  );
}
