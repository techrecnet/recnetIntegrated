import { Button } from "../../../components/ui/Button";

interface NavigationFooterProps {
  isFirst: boolean;
  isLast: boolean;
  isMarked: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToggleReview: () => void;
}

export const NavigationFooter = ({ isFirst, isLast, isMarked, onPrev, onNext, onToggleReview }: NavigationFooterProps) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-6 py-4 shadow-md">
      <div className="flex gap-2">
        <Button variant="secondary" onClick={onPrev} disabled={isFirst}>
          Prev
        </Button>
        <Button variant="secondary" onClick={onNext} disabled={isLast}>
          Next
        </Button>
      </div>
      <Button variant={isMarked ? "secondary" : "primary"} onClick={onToggleReview}>
        {isMarked ? "Unmark Review" : "Mark for Review"}
      </Button>
    </div>
  );
};
