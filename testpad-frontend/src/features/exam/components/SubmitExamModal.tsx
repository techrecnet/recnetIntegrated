import { Modal } from "../../../components/ui/Modal";
import { Button } from "../../../components/ui/Button";
import type { ExamSection } from "../types";

interface SubmitExamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  sections: ExamSection[];
  answers: Record<string, string | undefined>;
}

export const SubmitExamModal = ({
  isOpen,
  onClose,
  onConfirm,
  sections,
  answers
}: SubmitExamModalProps) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Submit Test">
      <div className="space-y-4">
        <p className="text-sm text-slate-600">
          Review your progress by section before submitting.
        </p>
        <div className="space-y-3">
          {sections.map((section) => {
            const attempted = section.questions.filter((question) => answers[question.id]).length;
            const remaining = section.questions.length - attempted;
            return (
              <div key={section.id} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="text-sm font-semibold text-slate-900">{section.title}</div>
                <div className="text-xs text-slate-600">
                  Attempted: {attempted} · Remaining: {remaining}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button onClick={onConfirm} type="button">
            Confirm Submit
          </Button>
        </div>
      </div>
    </Modal>
  );
};
