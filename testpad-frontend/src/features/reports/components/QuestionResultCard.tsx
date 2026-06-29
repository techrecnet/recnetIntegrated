import { useState } from "react";
import type { QuestionResult } from "../types/studentTestReport.types";

interface QuestionResultCardProps {
  result: QuestionResult;
}

export const QuestionResultCard = ({ result }: QuestionResultCardProps) => {
  const [showFeedback, setShowFeedback] = useState(false);

  return (
    <article
      className={`rounded-2xl border p-4 shadow-sm transition-colors ${
        result.passed ? "border-emerald-200 bg-white" : "border-rose-200 bg-rose-50/60"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{result.title}</h3>
          <p className="mt-1 text-xs text-slate-500">Question #{result.questionId}</p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
              result.passed ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
            }`}
            aria-hidden="true"
          >
            {result.passed ? "✓" : "✕"}
          </span>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              result.passed
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {result.passed ? "Passed" : "Failed"}
          </span>
        </div>
      </div>

      {result.feedback ? (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowFeedback((prev) => !prev)}
            className="text-xs font-semibold text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline"
          >
            {showFeedback ? "Hide feedback" : "Show feedback"}
          </button>
          {showFeedback ? (
            <p className="mt-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">{result.feedback}</p>
          ) : null}
        </div>
      ) : null}
    </article>
  );
};
