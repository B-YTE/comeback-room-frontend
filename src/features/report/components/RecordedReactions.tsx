import heart from '@/assets/replay/TypeHeart.svg';
import redHeart from '@/assets/replay/EmojiRedHeart.svg';
import laugh from '@/assets/replay/Laugh.svg';
import surprise from '@/assets/replay/Surprised.svg';
import fire from '@/assets/replay/Fire.svg';
import clap from '@/assets/replay/Clap.svg';
import { REACTION_TYPES, type ReactionType } from '@/features/room/api/reaction';
import type { CompletedReport } from '../types/report';

const icons = {
  HEART: [heart, '하트'],
  LAUGH: [laugh, '웃음'],
  SURPRISED: [surprise, '놀람'],
  FIRE: [fire, '불꽃'],
  CLAP: [clap, '박수'],
};
function ReactionIcon({ type, ranked = false }: { type: ReactionType; ranked?: boolean }) {
  const [image, label] = icons[type];
  return (
    <img
      className="size-8 shrink-0"
      src={ranked && type === 'HEART' ? redHeart : image}
      alt={label}
    />
  );
}
type Props = { data: CompletedReport['reactionStatistics'] };

export function RecordedReactions({ data }: Props) {
  if (!data.length) return null;
  return (
    <div className="flex min-h-17 flex-wrap items-center gap-3 sm:gap-4 text-label-neutral">
      <ul className="grid w-full grid-cols-5 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:gap-4">
        {REACTION_TYPES.map((type) => {
          const count = data.find((r) => r.reactionType === type)?.count;
          return (
            <li
              key={type}
              className="flex min-h-15 flex-col items-center justify-center gap-1 rounded-large bg-background-surface py-2 typo-title-18-regular sm:min-w-30 sm:flex-row sm:gap-4 sm:px-3 sm:typo-heading-regular xl:min-w-36.5"
            >
              <ReactionIcon type={type} />
              {count?.toLocaleString('ko-KR') ?? '—'}
            </li>
          );
        })}
      </ul>
      <span className="ml-auto typo-title-18-regular">함께 보낸 리액션</span>
    </div>
  );
}

export function MostUsedReactions({ data }: Props) {
  const best = data[0]?.count;
  if (!best) return <p>기록된 리액션이 없습니다.</p>;
  return (
    <ol className="grid gap-10">
      {data.slice(0, 3).map(({ reactionType, count }, i) => (
        <li key={reactionType} className="flex items-center gap-4">
          <ReactionIcon type={reactionType} ranked />
          <div className="h-3 flex-1 rounded-full bg-background-elevated">
            <div
              className={`h-full rounded-full ${['bg-primary-normal', 'bg-purple-500', 'bg-gray-600'][i]}`}
              style={{ width: (count / best) * 100 + '%' }}
            />
          </div>
          <span className="min-w-[16%] text-right typo-title-20-regular text-label-neutral">
            {count.toLocaleString('ko-KR')}회
          </span>
        </li>
      ))}
    </ol>
  );
}
