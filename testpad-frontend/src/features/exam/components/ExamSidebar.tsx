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
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Questions</div>
      <div className="mt-4 grid grid-cols-5 gap-2">
        {questions.map((question, index) => {
          const isActive = question.id === currentQuestionId;
          const isSubmitted = submittedQuestions.includes(question.id);
          return (
            <button
              key={question.id}
              type="button"
              onClick={() => onSelect(question.id)}
              className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
                isActive
                  ? "bg-slate-900 text-white"
                  : isSubmitted
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
      <div className="mt-4 text-xs text-slate-500">
        Green = submitted, dark = current
      </div>
    </div>
  );
};
