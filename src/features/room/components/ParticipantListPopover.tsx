import { IconClose } from '@/shared/ui/icons';
import { cn } from '@/shared/utils/cn';

export interface ParticipantListItem {
  memberId: number;
  nickname: string;
  profileImageUrl?: string | null;
}

interface ParticipantListPopoverProps {
  id: string;
  participants: ParticipantListItem[];
  onClose: () => void;
  className?: string;
}

// Figma GUI > 참여자목록 팝업 (node 692:2470). 트리거 버튼 아래에 absolute로 띄운다.
export const ParticipantListPopover = ({
  id,
  participants,
  onClose,
  className,
}: ParticipantListPopoverProps) => (
  <div
    id={id}
    role="dialog"
    aria-label="참여자 목록"
    onKeyDown={(event) => {
      if (event.key === 'Escape') onClose();
    }}
    className={cn(
      'z-20 flex w-77 flex-col gap-3 rounded-extralarge border border-line-normal bg-background-surface px-7 pt-5 pb-9 shadow-[0_5.33px_16px_-2.67px_#00000052] backdrop-blur-md',
      className,
    )}
  >
    <button
      type="button"
      aria-label="참여자 목록 닫기"
      autoFocus
      onClick={onClose}
      className="self-end rounded-small text-label-neutral hover:text-label-strong focus-visible:outline-2 focus-visible:outline-line-focus"
    >
      <IconClose className="size-6" />
    </button>
    <ul className="flex max-h-68.5 flex-col gap-5 overflow-y-auto pr-2">
      {participants.map((participant) => (
        <li key={participant.memberId} className="flex items-center gap-3">
          {participant.profileImageUrl ? (
            <img
              src={participant.profileImageUrl}
              alt=""
              className="size-9.75 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex size-9.75 shrink-0 items-center justify-center rounded-full bg-accent-engagement-solid typo-body-large text-label-strong"
            >
              {participant.nickname.slice(0, 1)}
            </span>
          )}
          <span className="truncate typo-title-20-regular text-label-normal">
            {participant.nickname}
          </span>
        </li>
      ))}
    </ul>
  </div>
);
