import { Modal } from "../../../components/ui/Modal";
import { Button } from "../../../components/ui/Button";

interface SubmitConfirmModalProps {
  isOpen: boolean;
  answered: number;
  unanswered: number;
  marked: number;
  onClose: () => void;
  onConfirm: () => void;
}

export const SubmitConfirmModal = ({ isOpen, answered, unanswered, marked, onClose, onConfirm }: SubmitConfirmModalProps) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Submit Test?">
      <div className="space-y-4">
        <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
          <div className="flex justify-between"><span>Answered</span><span>{answered}</span></div>
          <div className="flex justify-between"><span>Unanswered</span><span>{unanswered}</span></div>
          <div className="flex justify-between"><span>Marked for review</span><span>{marked}</span></div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            Submit Now
          </Button>
        </div>
      </div>
    </Modal>
  );
};
