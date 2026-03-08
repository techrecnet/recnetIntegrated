import type { ExamSection } from "../types";

interface ExamResultScreenProps {
  sections: ExamSection[];
  answers: Record<string, string | undefined>;
  showMarksInstant: boolean;
}

const getQuestionStatus = (questionId: string, answers: Record<string, string | undefined>, section: ExamSection) => {
  const answer = answers[questionId];
  const question = section.questions.find((item) => item.id === questionId);
  if (!question) return "unknown";
  if (!answer) return "unattempted";
  const correct = (question.options || []).find((option) => option.isCorrect);
  if (!correct) return "attempted";
  return correct.id === answer ? "correct" : "wrong";
};

export const ExamResultScreen = ({ sections, answers, showMarksInstant }: ExamResultScreenProps) => {
  const attemptedTotal = sections.reduce(
    (sum, section) => sum + section.questions.filter((question) => answers[question.id]).length,
    0
  );
  const totalQuestions = sections.reduce((sum, section) => sum + section.questions.length, 0);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Submission Complete</div>
        <h2 className="mt-2 text-2xl font-semibold text-slate-900" style={{ fontFamily: '"Fraunces", serif' }}>
          Attempt Summary
        </h2>
        <div className="mt-4 text-sm text-slate-600">
          Attempted {attemptedTotal} out of {totalQuestions} questions.
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {sections.map((section) => {
          const attempted = section.questions.filter((question) => answers[question.id]).length;
          const remaining = section.questions.length - attempted;
          return (
            <div key={section.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="text-sm font-semibold text-slate-900">{section.title}</div>
              <div className="mt-2 text-xs text-slate-600">
                Attempted: {attempted} · Remaining: {remaining}
              </div>
            </div>
          );
        })}
      </div>

      {showMarksInstant ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Detailed Review</div>
          <div className="mt-4 space-y-3">
            {sections.map((section) => (
              <div key={section.id} className="space-y-2">
                <div className="text-sm font-semibold text-slate-900">{section.title}</div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {section.questions.map((question) => {
                    const status = getQuestionStatus(question.id, answers, section);
                    const statusStyle =
                      status === "correct"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : status === "wrong"
                        ? "border-rose-200 bg-rose-50 text-rose-700"
                        : status === "unattempted"
                        ? "border-slate-200 bg-slate-50 text-slate-500"
                        : "border-amber-200 bg-amber-50 text-amber-700";
                    return (
                      <div
                        key={question.id}
                        className={`rounded-xl border px-3 py-2 text-xs ${statusStyle}`}
                      >
                        {question.title}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
};
