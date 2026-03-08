interface ExamTopBarProps {
  testTitle: string;
  sectionTitle?: string;
  timeLabel: string;
  studentName: string;
  rollNumber: string;
}

export const ExamTopBar = ({
  testTitle,
  sectionTitle,
  timeLabel,
  studentName,
  rollNumber
}: ExamTopBarProps) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white/80 px-5 py-4 shadow-sm">
      <div className="min-w-[200px]">
        <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Exam</div>
        <div className="text-lg font-semibold text-slate-900" style={{ fontFamily: '"Fraunces", serif' }}>
          {testTitle}
        </div>
        {sectionTitle ? <div className="text-xs text-slate-500">{sectionTitle}</div> : null}
      </div>
      <div className="min-w-[160px] rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-center">
        <div className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Timer</div>
        <div className="text-lg font-semibold text-slate-900">{timeLabel}</div>
      </div>
      <div className="min-w-[200px] text-right">
        <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Candidate</div>
        <div className="text-sm font-semibold text-slate-900">{studentName}</div>
        <div className="text-xs text-slate-500">Roll No: {rollNumber}</div>
      </div>
    </div>
  );
};
