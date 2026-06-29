import { Button } from "../../../components/ui/Button";
import type { ExamStudentInfo, ExamTestInfo } from "../types";

interface ExamStartScreenProps {
  testInfo: ExamTestInfo;
  studentInfo: ExamStudentInfo;
  errorMessage?: string | null;
  isStartEnabled: boolean;
  startCountdownLabel: string;
  onStart: () => void;
}

const formatDateTime = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
};

export const ExamStartScreen = ({
  testInfo,
  studentInfo,
  errorMessage,
  isStartEnabled,
  startCountdownLabel,
  onStart
}: ExamStartScreenProps) => {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="w-full max-w-4xl space-y-6 px-4">
      {errorMessage ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-700">
          {errorMessage}
        </div>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Test Details</div>
        <h2 className="mt-2 text-2xl font-semibold text-slate-900" style={{ fontFamily: '"Fraunces", serif' }}>
          {testInfo.title}
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {testInfo.description || "No description provided."}
        </p>
        <div className="mt-6 grid gap-4 text-sm text-slate-600 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 px-4 py-3">
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Duration</div>
          <div className="mt-1 text-base font-semibold text-slate-900">{testInfo.durationMinutes} mins</div>
          </div>
          <div className="rounded-xl bg-slate-50 px-4 py-3">
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Total Marks</div>
          <div className="mt-1 text-base font-semibold text-slate-900">{testInfo.totalMarks}</div>
          </div>
          <div className="rounded-xl bg-slate-50 px-4 py-3 sm:col-span-2">
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Start Time</div>
          <div className="mt-1 text-base font-semibold text-slate-900">{formatDateTime(testInfo.startDateTime)}</div>
          </div>
        </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Student</div>
        <div className="mt-3 space-y-3 text-sm text-slate-600">
          <div>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Name</div>
          <div className="mt-1 text-base font-semibold text-slate-900">{studentInfo.name}</div>
          </div>
          <div>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Roll Number</div>
          <div className="mt-1 text-base font-semibold text-slate-900">{studentInfo.rollNumber || "N/A"}</div>
          </div>
          <div>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Batch</div>
          <div className="mt-1 text-base font-semibold text-slate-900">{studentInfo.batch || "N/A"}</div>
          </div>
        </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Countdown</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900">{startCountdownLabel}</div>
        </div>
        <Button onClick={onStart} disabled={!isStartEnabled || Boolean(errorMessage)}>
          {isStartEnabled ? "Start Test" : "Start Locked"}
        </Button>
        </div>
      </div>
      </div>
    </div>
  );
};
