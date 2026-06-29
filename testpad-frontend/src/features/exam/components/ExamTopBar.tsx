interface ExamTopBarProps {
  testTitle: string;
  sectionTitle?: string;
  timeLabel: string;
  isLowTime?: boolean;
  isCriticalTime?: boolean;
  studentName: string;
  rollNumber: string;
}

export const ExamTopBar = ({
  testTitle,
  sectionTitle,
  timeLabel,
  isLowTime = false,
  isCriticalTime = false,
  studentName,
  rollNumber
}: ExamTopBarProps) => {
  const timerBorder = isCriticalTime
    ? "border-rose-400 bg-rose-50 animate-pulse"
    : isLowTime
    ? "border-amber-400 bg-amber-50"
    : "border-slate-200 bg-slate-50";

  const timerTextColor = isCriticalTime
    ? "text-rose-700"
    : isLowTime
    ? "text-amber-700"
    : "text-slate-900";

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white/80 px-5 py-4 shadow-sm">
      <div className="min-w-[200px]">
        <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Exam</div>
        <div className="text-lg font-semibold text-slate-900" style={{ fontFamily: '"Fraunces", serif' }}>
          {testTitle}
        </div>
        {sectionTitle ? <div className="text-xs text-slate-500">{sectionTitle}</div> : null}
      </div>
      <div className={`min-w-[160px] rounded-xl border px-4 py-2 text-center transition-colors ${timerBorder}`}>
        <div className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
          {isCriticalTime ? "⚠ Timer" : isLowTime ? "⚠ Timer" : "Timer"}
        </div>
        <div className={`text-lg font-semibold ${timerTextColor}`}>{timeLabel}</div>
      </div>
      <div className="min-w-[200px] text-right">
        <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Candidate</div>
        <div className="text-sm font-semibold text-slate-900">{studentName}</div>
        <div className="text-xs text-slate-500">Roll No: {rollNumber}</div>
      </div>
    </div>
  );
};
