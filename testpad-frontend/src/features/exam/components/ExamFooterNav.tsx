import { Button } from "../../../components/ui/Button";

interface ExamFooterNavProps {
  isFirst: boolean;
  isLast: boolean;
  onPrev: () => void;
  onSubmitQuestion: () => void;
  onNext: () => void;
}

export const ExamFooterNav = ({
  isFirst,
  isLast,
  onPrev,
  onSubmitQuestion,
  onNext
}: ExamFooterNavProps) => {
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <Button variant="secondary" onClick={onPrev} disabled={isFirst}>
        Prev
      </Button>
      <Button onClick={onSubmitQuestion}>Submit Question</Button>
      <Button variant="secondary" onClick={onNext}>
        {isLast ? "Back to Sections" : "Next"}
      </Button>
    </div>
  );
};
