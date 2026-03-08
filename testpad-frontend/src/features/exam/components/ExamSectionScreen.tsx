import { useState } from "react";
import { Button } from "../../../components/ui/Button";
import type { ExamSection } from "../types";

interface ExamSectionScreenProps {
  sections: ExamSection[];
  answers: Record<string, string | undefined>;
  submittedQuestions: string[];
  onSelectQuestion: (questionId: string) => void;
  onSubmitTest: () => void;
}

const questionStatusLabel = (
  questionId: string,
  answers: Record<string, string | undefined>,
  submittedQuestions: string[]
) => {
  if (submittedQuestions.includes(questionId)) return "Done";
  if (answers[questionId]) return "Answered";
  return "Pending";
};

export const ExamSectionScreen = ({
  sections,
  answers,
  submittedQuestions,
  onSelectQuestion,
  onSubmitTest
}: ExamSectionScreenProps) => {
  const [openSection, setOpenSection] = useState<string | null>(sections[0]?.id || null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Sections</div>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900" style={{ fontFamily: '"Fraunces", serif' }}>
            Pick a section to continue
          </h2>
        </div>
        <Button variant="secondary" onClick={onSubmitTest}>
          Submit Test
        </Button>
      </div>

      <div className="space-y-4">
        {sections.map((section) => {
          const isOpen = openSection === section.id;
          return (
            <div key={section.id} className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <button
                type="button"
                onClick={() => setOpenSection(isOpen ? null : section.id)}
                className="flex w-full items-center justify-between px-6 py-4 text-left"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900">{section.title}</div>
                  <div className="text-xs text-slate-500">{section.questions.length} questions</div>
                </div>
                <span className="text-xs text-slate-400">{isOpen ? "Hide" : "View"}</span>
              </button>
              {isOpen ? (
                <div className="border-t border-slate-100 px-6 py-4">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {section.questions.map((question, index) => (
                      <button
                        key={question.id}
                        type="button"
                        onClick={() => onSelectQuestion(question.id)}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 transition hover:border-slate-300 hover:bg-white"
                      >
                        <span>Question {index + 1}</span>
                        <span className="text-xs text-slate-500">
                          {questionStatusLabel(question.id, answers, submittedQuestions)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};
