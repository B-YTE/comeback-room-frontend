import { Button } from '@/shared/ui/Button';
import { Dialog } from '@/shared/ui/Dialog';

interface RoomEndedDialogProps {
  onClose: () => void;
  onLeave: () => void;
  onReplay?: () => void;
}

// Figma GUI > 종료 팝업 (node 895:2971)
export const RoomEndedDialog = ({ onClose, onLeave, onReplay }: RoomEndedDialogProps) => (
  <Dialog title="시청이 종료됐어요." onClose={onClose} contentClassName="gap-12">
    <div className="grid grid-cols-2 gap-4.5">
      <Button variant="secondary" disabled={!onReplay} onClick={onReplay}>
        다시보기로 이동
      </Button>
      <Button data-dialog-autofocus onClick={onLeave}>
        나가기
      </Button>
    </div>
  </Dialog>
);
