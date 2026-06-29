import type { ExamQuestion } from "../types";

interface ExamSidebarProps {
  questions: ExamQuestion[];
  currentQuestionId: string;
  submittedQuestions: string[];
  onSelect: (questionId: string) => void;
}

export const ExamSidebar = ({
  questions,
  currentQuestionId,
  submittedQuestions,
  onSelect
}: ExamSidebarProps) => {
  return (
    <div className="h-full min-h-0 w-fit overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex h-full min-h-0 flex-col gap-2 overflow-y-auto pr-1">
        {questions.map((question, index) => {
          const isActive = question.id === currentQuestionId;
          const isSubmitted = submittedQuestions.includes(question.id);
          return (
            <button
              key={question.id}
              type="button"
              onClick={() => onSelect(question.id)}
              title={`Question ${index + 1}${isSubmitted ? " submitted" : ""}`}
              className={`relative flex h-10 w-10 items-center justify-center rounded-lg text-xs font-semibold transition ${
                isActive
                  ? "bg-slate-900 text-white"
                  : isSubmitted
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {index + 1}
              {isSubmitted ? (
                <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-white">
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="h-2.5 w-2.5 fill-none stroke-current stroke-[3]">
                    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                  </svg>
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
};
