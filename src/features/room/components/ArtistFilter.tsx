import { useId, useState, type SubmitEvent } from 'react';

import { Button } from '@/shared/ui/Button';
import { normalizeTag } from '@/features/room/roomTags';
import { Chip, ChipButton } from '@/shared/ui/Chip';
import { Dialog } from '@/shared/ui/Dialog';
import { TextField } from '@/shared/ui/TextField';
import { IconClose, IconPlus } from '@/shared/ui/icons';

const MAX_TAGS = 10;

interface ArtistFilterProps {
  tags: string[];
  onChange: (tags: string[]) => void;
}

export const ArtistFilter = ({ tags, onChange }: ArtistFilterProps) => {
  const id = useId();
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState('');
  const handleAddFilter = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('artist');
    const artist = typeof value === 'string' ? value.trim() : '';
    const normalized = normalizeTag(artist);
    if (!normalized || artist.length > 20 || normalized.length > 20) {
      setError('1~20자의 태그를 입력해주세요.');
      return;
    }
    if (tags.some((tag) => normalizeTag(tag) === normalized)) {
      setError('이미 추가한 태그입니다.');
      return;
    }
    if (tags.length >= MAX_TAGS) return;
    onChange([...tags, artist]);
    setIsAdding(false);
    setError('');
  };

  return (
    <>
      <div className="-mt-4 flex flex-wrap gap-4" role="group" aria-label="아티스트 필터">
        {tags.map((tag) => (
          <Chip key={tag} className="max-w-full bg-static-white text-primary-foreground">
            <span className="min-w-0 break-all">{tag}</span>
            <button
              type="button"
              className="-m-2 shrink-0 rounded-full p-2 focus-visible:outline-2"
              aria-label={`${tag} 태그 삭제`}
              onClick={() => onChange(tags.filter((value) => value !== tag))}
            >
              <IconClose className="size-6" />
            </button>
          </Chip>
        ))}
        <ChipButton
          variant="add"
          disabled={tags.length >= MAX_TAGS}
          type="button"
          aria-expanded={isAdding}
          aria-haspopup="dialog"
          onClick={() => {
            setIsAdding(!isAdding);
            setError('');
          }}
        >
          <IconPlus className="size-6" />
          항목 추가
        </ChipButton>
      </div>
      {isAdding && (
        <Dialog
          title="항목 추가"
          description="추가한 태그를 모두 포함하는 시청방을 검색해요. 최대 10개까지 추가할 수 있어요."
          onClose={() => setIsAdding(false)}
        >
          <form id={`${id}-add`} onSubmit={handleAddFilter} className="flex flex-col gap-8">
            <TextField
              data-dialog-autofocus
              id={`${id}-artist`}
              aria-label="아티스트 이름"
              placeholder="# 추가할 해시태그를 입력해주세요."
              name="artist"
              maxLength={20}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${id}-error` : undefined}
            />
            {error && (
              <p id={`${id}-error`} role="alert" className="typo-body-medium text-status-negative">
                {error}
              </p>
            )}
            <div className="grid grid-cols-2 gap-4.5">
              <Button variant="secondary" onClick={() => setIsAdding(false)}>
                취소
              </Button>
              <Button type="submit">추가하기</Button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
};
