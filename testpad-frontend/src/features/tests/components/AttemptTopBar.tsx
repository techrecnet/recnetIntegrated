import { Button } from "../../../components/ui/Button";

interface AttemptTopBarProps {
  title: string;
  timeLabel: string;
  isLowTime: boolean;
  onSubmit: () => void;
}

export const AttemptTopBar = ({ title, timeLabel, isLowTime, onSubmit }: AttemptTopBarProps) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-white px-6 py-4 shadow-md">
      <div>
        <div className="text-xs font-semibold uppercase text-text-secondary">Test Attempt</div>
        <div className="text-lg font-bold text-text-primary">{title}</div>
      </div>
      <div className="flex items-center gap-4">
        <div className={`rounded-md px-4 py-2 text-sm font-semibold ${isLowTime ? "bg-rose-50 text-rose-700" : "bg-background-light text-text-primary"}`}>
          {timeLabel}
        </div>
        <Button variant="danger" onClick={onSubmit}>
          Submit Test
        </Button>
      </div>
    </div>
  );
};
