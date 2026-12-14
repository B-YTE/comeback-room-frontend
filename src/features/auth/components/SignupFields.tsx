import { type MouseEvent, useState } from 'react';
import { checkNicknameAvailability } from '../api/auth';
import { type Feedback, FormMessage } from './FormMessage';
import { getErrorMessage } from '@/shared/api/getErrorMessage';
import { TextField } from '@/shared/ui/TextField';
import { TextFieldButton } from '@/shared/ui/TextFieldButton';
import { IconCheck, IconChevronDown } from '@/shared/ui/icons';

const NICKNAME_PATTERN = '[가-힣A-Za-z0-9]{2,10}';
const NICKNAME_RULE = '닉네임은 2~10자이며, 한글·영문·숫자만 사용할 수 있습니다.';

const AGREEMENTS = [
  { name: 'termsAgreed', label: '[필수] 이용약관에 동의합니다.' },
  { name: 'privacyAgreed', label: '[필수] 개인정보 처리방침에 동의합니다.' },
];

export function NicknameField({
  onVerified,
  disabled,
  duplicate,
}: {
  duplicate?: boolean;
  onVerified?: (value: string | null) => void;
  disabled?: boolean;
}) {
  const [checking, setChecking] = useState(false);
  const [nicknameFeedback, setNicknameFeedback] = useState<Feedback | null>(null);
  const handleCheckNickname = async (event: MouseEvent<HTMLButtonElement>) => {
    // 형식이 틀리면 서버의 일반 오류 문구 대신 규칙을 입력창 아래에 보여 준다
    const field = event.currentTarget.form?.elements.namedItem('nickname');
    if (field instanceof HTMLInputElement && field.validity.patternMismatch) {
      setNicknameFeedback({ text: NICKNAME_RULE, isError: true });
      return;
    }
    if (!(field instanceof HTMLInputElement) || !field.reportValidity()) return;
    const nickname = field.value;
    onVerified?.(null);
    setNicknameFeedback(null);
    setChecking(true);
    try {
      const { available } = await checkNicknameAvailability(nickname);
      if (field.value !== nickname) return;
      onVerified?.(available ? nickname : null);
      setNicknameFeedback(
        available
          ? { text: '사용 가능한 닉네임입니다.', isError: false }
          : { text: '이미 사용 중인 닉네임입니다.', isError: true },
      );
    } catch (error) {
      if (field.value === nickname)
        setNicknameFeedback({ text: getErrorMessage(error), isError: true });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <label htmlFor="signup-nickname" className="typo-heading-h4 text-label-normal">
        닉네임
      </label>
      <div className="flex gap-3.75">
        <TextField
          id="signup-nickname"
          className="min-w-0"
          disabled={disabled}
          onChange={() => {
            onVerified?.(null);
            setNicknameFeedback(null);
          }}
          name="nickname"
          autoComplete="nickname"
          placeholder="닉네임을 입력해주세요"
          pattern={NICKNAME_PATTERN}
          title={NICKNAME_RULE}
          required
        />
        <TextFieldButton disabled={disabled || checking} onClick={handleCheckNickname}>
          중복 확인
        </TextFieldButton>
      </div>
      <FormMessage
        feedback={
          duplicate ? { text: '이미 사용 중인 닉네임입니다.', isError: true } : nicknameFeedback
        }
      />
    </div>
  );
}
export function SignupAgreements() {
  return (
    <div className="flex flex-col gap-3">
      {AGREEMENTS.map(({ name, label }) => (
        <div key={name} className="flex items-center justify-between">
          <label className="flex items-center gap-4 typo-title-20-regular text-label-neutral">
            <span className="relative size-6 shrink-0">
              <input
                type="checkbox"
                name={name}
                required
                className="peer block size-6 appearance-none rounded-small border border-label-neutral checked:border-primary-normal checked:bg-primary-normal"
              />
              <IconCheck className="pointer-events-none absolute inset-0 hidden size-6 text-label-strong peer-checked:block" />
            </span>
            {label}
          </label>
          {/* shortcut: 약관 본문이 아직 없어 펼치기 동작 없이 아이콘만 표시, 본문이 나오면 펼침 연결 */}
          <IconChevronDown className="text-label-neutral" />
        </div>
      ))}
    </div>
  );
}
