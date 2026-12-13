import { useSyncExternalStore } from 'react';
import heart from '@/assets/room/heart.png';
import laugh from '@/assets/room/Laugh.png';
import surprise from '@/assets/room/surprise.png';
import fire from '@/assets/room/fire.png';
import clap from '@/assets/room/clap.png';
import {
  reactionTypes,
  type ReactionType,
  type createRoomReactions,
} from '@/features/room/api/roomReactions';
import styles from './RoomReactions.module.css';

const icons = {
  HEART: { src: heart, label: '하트' },
  LAUGH: { src: laugh, label: '웃음' },
  SURPRISED: { src: surprise, label: '놀람' },
  FIRE: { src: fire, label: '불꽃' },
  CLAP: { src: clap, label: '박수' },
} satisfies Record<ReactionType, { src: string; label: string }>;

interface Props {
  reactions: ReturnType<typeof createRoomReactions>;
  enabled: boolean;
}

export const RoomReactions = ({ reactions, enabled }: Props) => {
  const { bursts, error } = useSyncExternalStore(reactions.subscribe, reactions.getSnapshot);
  return (
    <div className="@container relative mt-3">
      {enabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-full left-0 w-full select-none"
        >
          {bursts.map(({ id, counts }) => (
            <div
              key={id}
              className={`${styles.burst} absolute bottom-6 left-2 flex gap-1 @min-[540px]:left-4 @min-[540px]:gap-2`}
            >
              {reactionTypes.map(
                (type) =>
                  counts[type] > 0 && (
                    <span
                      key={type}
                      className="flex flex-col items-center rounded-xl bg-black/70 px-1 py-1 text-[10px] leading-none text-static-white @min-[540px]:flex-row @min-[540px]:gap-1 @min-[540px]:rounded-full @min-[540px]:px-2 @min-[540px]:text-xs"
                    >
                      <img
                        src={icons[type].src}
                        alt=""
                        className="size-6 shrink-0 @min-[540px]:size-7"
                      />
                      <span>×{counts[type] > 999 ? '999+' : counts[type]}</span>
                    </span>
                  ),
              )}
            </div>
          ))}
        </div>
      )}
      <div className="flex items-center gap-3">
        {reactionTypes.map((type) => (
          <button
            key={type}
            type="button"
            aria-label={icons[type].label}
            disabled={!enabled}
            onClick={() => reactions.send(type)}
            className="flex h-12 w-14 items-center justify-center rounded-[12px] bg-[#17171C] transition-colors enabled:hover:bg-interaction-selected focus-visible:outline-2 focus-visible:outline-line-focus"
          >
            <img src={icons[type].src} alt="" className="size-7 object-contain" />
          </button>
        ))}
      </div>
      {enabled && error && (
        <p role="alert" className="mt-2 typo-body-medium text-status-negative">
          {error}
        </p>
      )}
    </div>
  );
};
