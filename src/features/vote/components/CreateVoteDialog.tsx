import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm } from 'react-hook-form';
import { z } from 'zod';

import trashIcon from '@/assets/vote/trash.svg';
import { Button } from '@/shared/ui/Button';
import { Dialog } from '@/shared/ui/Dialog';
import { IconChevronDown, IconClock } from '@/shared/ui/icons';
import { TextField } from '@/shared/ui/TextField';

const MIN_VOTE_OPTIONS = 2;
const MAX_VOTE_OPTIONS = 4;
const DEADLINE_MINUTES = [5, 10, 15, 30, 60];

const voteSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, '투표 질문을 입력해주세요.')
    .max(50, '투표 질문은 최대 50자입니다.'),
  options: z
    .array(
      z.object({
        value: z
          .string()
          .trim()
          .min(1, '선택지를 입력해주세요.')
          .max(20, '선택지는 최대 20자입니다.'),
      }),
    )
    .min(MIN_VOTE_OPTIONS)
    .max(MAX_VOTE_OPTIONS)
    .refine(
      (options) => new Set(options.map((option) => option.value)).size === options.length,
      '중복된 선택지는 입력할 수 없습니다.',
    ),
  deadlineMinutes: z.coerce.number<string>().int().min(1).max(60),
});

export type CreateVoteValues = z.output<typeof voteSchema>;

interface CreateVoteDialogProps {
  onClose: () => void;
  onSubmit: (values: CreateVoteValues) => void;
  isPending?: boolean;
  apiError?: string;
}

// Figma GUI > 투표 생성 팝업 (node 579:7210)
export const CreateVoteDialog = ({
  onClose,
  onSubmit,
  isPending = false,
  apiError,
}: CreateVoteDialogProps) => {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof voteSchema>, unknown, CreateVoteValues>({
    resolver: zodResolver(voteSchema),
    defaultValues: {
      question: '',
      options: [{ value: '' }, { value: '' }],
      deadlineMinutes: '10',
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'options' });
  const errorMessage =
    errors.question?.message ??
    errors.options?.root?.message ??
    errors.options?.message ??
    errors.options?.find?.((option) => option?.value?.message)?.value?.message ??
    errors.deadlineMinutes?.message ??
    apiError;

  return (
    <Dialog
      title="투표 만들기"
      description="시청방에 투표를 만들어 참여자들과 함께 의견을 나눠보세요."
      onClose={onClose}
      className="sm:px-18"
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-8">
        <label className="flex flex-col gap-4">
          <span className="typo-heading-h4 text-label-normal">투표 질문</span>
          <TextField
            data-dialog-autofocus
            placeholder="질문을 입력해주세요. (예: 다음으로 센터에 설 멤버는?)"
            aria-invalid={Boolean(errors.question)}
            {...register('question')}
          />
        </label>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-4 typo-heading-h4 text-label-normal">
            선택지 ({MIN_VOTE_OPTIONS}~{MAX_VOTE_OPTIONS}개)
          </legend>
          <ol className="flex flex-col gap-3">
            {fields.map((field, index) => {
              const label = String.fromCharCode(65 + index);
              return (
                <li key={field.id} className="flex items-center gap-5">
                  <span
                    aria-hidden="true"
                    className="flex size-14 shrink-0 items-center justify-center rounded-medium bg-background-surface typo-heading-h3 text-label-neutral"
                  >
                    {label}
                  </span>
                  <TextField
                    aria-label={`선택지 ${label}`}
                    placeholder="선택지를 입력해주세요. (예: 장원영)"
                    aria-invalid={Boolean(errors.options?.[index])}
                    className="min-w-0 flex-1"
                    {...register(`options.${index}.value`)}
                  />
                  <button
                    type="button"
                    aria-label={`선택지 ${label} 삭제`}
                    disabled={fields.length <= MIN_VOTE_OPTIONS}
                    onClick={() => remove(index)}
                    className="shrink-0 rounded-small focus-visible:outline-2 focus-visible:outline-line-focus disabled:opacity-40"
                  >
                    <img src={trashIcon} alt="" width={28} height={28} />
                  </button>
                </li>
              );
            })}
          </ol>
          {fields.length < MAX_VOTE_OPTIONS && (
            <Button
              variant="secondary"
              onClick={() => append({ value: '' })}
              className="border-dashed border-line-focus"
            >
              선택지 추가
            </Button>
          )}
        </fieldset>

        <label className="flex flex-col gap-4">
          <span className="typo-heading-h4 text-label-normal">투표 마감 시간</span>
          <span className="relative w-76 text-label-neutral">
            <IconClock className="pointer-events-none absolute top-1/2 left-6 size-6 -translate-y-1/2" />
            <select
              {...register('deadlineMinutes')}
              className="h-14 w-full appearance-none rounded-medium border border-line-normal bg-transparent pr-14 pl-15 typo-title-20-regular text-label-normal outline-none focus:border-line-focus"
            >
              {DEADLINE_MINUTES.map((minutes) => (
                <option key={minutes} value={minutes} className="bg-background-subtle">
                  {minutes}분
                </option>
              ))}
            </select>
            <IconChevronDown className="pointer-events-none absolute top-1/2 right-6 size-6 -translate-y-1/2" />
          </span>
        </label>

        {errorMessage && (
          <p role="alert" className="typo-body-medium text-status-negative">
            {errorMessage}
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-5.5">
          <Button variant="secondary" onClick={onClose}>
            취소
          </Button>
          <Button type="submit" disabled={isPending}>
            시작하기
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
