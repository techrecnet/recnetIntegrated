type Test = {
  id: string;
  title: string;
  duration: number;
  totalQuestions: number;
  status: "not_started" | "in_progress" | "completed";
  score?: number;
};

interface TestCardProps {
  test: Test;
  onAction: (testId: string, status: Test["status"]) => void;
}

const statusConfig: Record<Test["status"], { label: string; badgeClass: string; actionLabel: string; buttonClass: string }> = {
  not_started: {
    label: "Pending",
    badgeClass: "bg-slate-100 text-slate-700 border border-slate-200",
    actionLabel: "Start Test",
    buttonClass: "bg-slate-900 text-white hover:bg-slate-700"
  },
  in_progress: {
    label: "In Progress",
    badgeClass: "bg-amber-100 text-amber-800 border border-amber-200",
    actionLabel: "Resume Test",
    buttonClass: "bg-amber-500 text-slate-950 hover:bg-amber-400"
  },
  completed: {
    label: "Completed",
    badgeClass: "bg-emerald-100 text-emerald-800 border border-emerald-200",
    actionLabel: "View Report",
    buttonClass: "bg-emerald-600 text-white hover:bg-emerald-500"
  }
};

export const TestCard = ({ test, onAction }: TestCardProps) => {
  const config = statusConfig[test.status];

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
      <div className="mb-4 flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-slate-900">{test.title}</h3>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${config.badgeClass}`}>
          {config.label}
        </span>
      </div>

      <div className="space-y-2 text-sm text-slate-600">
        <p>
          Duration: <span className="font-medium text-slate-800">{test.duration} mins</span>
        </p>
        <p>
          Total Questions: <span className="font-medium text-slate-800">{test.totalQuestions}</span>
        </p>
        {test.status === "completed" && typeof test.score === "number" ? (
          <p>
            Score: <span className="font-medium text-slate-800">{test.score}%</span>
          </p>
        ) : null}
      </div>

      <button
        type="button"
        onClick={() => onAction(test.id, test.status)}
        className={`mt-5 w-full rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${config.buttonClass}`}
      >
        {config.actionLabel}
      </button>
    </article>
  );
};

export type { Test };
