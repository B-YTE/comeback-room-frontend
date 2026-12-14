import { Button } from '@/shared/ui/Button';
import { Dialog } from '@/shared/ui/Dialog';

interface RoomEndedDialogProps {
  onClose: () => void;
  onLeave: () => void;
  onReplay: () => void;
  isPending: boolean;
  error: string;
}

// Figma GUI > 종료 팝업 (node 895:2971)
export const RoomEndedDialog = ({
  onClose,
  onLeave,
  onReplay,
  isPending,
  error,
}: RoomEndedDialogProps) => (
  <Dialog
    title="시청이 종료됐어요."
    description={error}
    onClose={onClose}
    contentClassName="gap-12"
  >
    <div className="grid grid-cols-2 gap-4.5">
      <Button variant="secondary" disabled={isPending} aria-busy={isPending} onClick={onReplay}>
        {isPending ? '확인 중…' : error ? '다시 시도' : '다시보기로 이동'}
      </Button>
      <Button data-dialog-autofocus onClick={onLeave}>
        나가기
      </Button>
    </div>
  </Dialog>
);
