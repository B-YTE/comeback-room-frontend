import { IconClock, IconSearch } from '@/shared/ui/icons';

interface RoomSearchDropdownProps {
  keywords: string[];
  term: string;
  onSelect: (keyword: string) => void;
}

export const RoomSearchDropdown = ({ keywords, term, onSelect }: RoomSearchDropdownProps) => {
  if (!term && keywords.length === 0) return null;

  return (
    <div className="absolute top-full left-0 z-50 mt-4 w-full max-h-[55dvh] overflow-y-auto rounded-medium border border-line-normal bg-background-surface/90 py-4 shadow-lg">
      {term && (
        <button
          type="button"
          onClick={() => onSelect(term)}
          className="flex w-full items-center gap-4 px-6 py-3 text-left text-label-normal hover:bg-background-interactive"
        >
          <IconSearch className="size-7 shrink-0 text-label-neutral" />
          <span className="truncate typo-body-large">‘{term}’ 검색</span>
        </button>
      )}
      {keywords.length > 0 && (
        <p className="px-6 py-2 typo-caption text-label-assistive">최근 검색어</p>
      )}
      {keywords.map((keyword) => (
        <button
          key={keyword}
          type="button"
          onClick={() => onSelect(keyword)}
          className="flex w-full items-center gap-4 px-6 py-3 text-left text-label-normal hover:bg-background-interactive"
        >
          <IconClock className="size-7 shrink-0 text-label-neutral" />
          <span className="truncate typo-body-large">{keyword}</span>
        </button>
      ))}
    </div>
  );
};
