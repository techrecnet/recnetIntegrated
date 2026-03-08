import type { IAttemptQuestion } from "../types";

interface QuestionCardProps {
  question: IAttemptQuestion;
  selectedOptionId?: string;
  onSelect: (optionId: string) => void;
}

export const QuestionCard = ({ question, selectedOptionId, onSelect }: QuestionCardProps) => {
  return (
    <>
      <style>{`
        .question-content .ql-syntax {
          background-color: #1e293b;
          color: #e2e8f0;
          padding: 1rem;
          border-radius: 0.5rem;
          overflow-x: auto;
          font-family: 'Courier New', Courier, monospace;
          font-size: 0.875rem;
          line-height: 1.5;
          margin: 0.5rem 0;
        }
        .question-content pre.ql-syntax {
          white-space: pre;
          word-wrap: normal;
        }
      `}</style>
      <div className="space-y-4 rounded-xl bg-white p-6 shadow-md">
        <div>
          <div className="text-xs font-semibold uppercase text-text-secondary">Question</div>
          <div className="text-base font-bold text-text-primary">{question.title}</div>
        </div>
        <div className="text-sm text-text-primary">{question.prompt}</div>
        <div className="space-y-3">
          {question.options.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelect(option.id)}
              className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                selectedOptionId === option.id
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-border-light bg-white text-text-primary hover:border-primary"
              }`}
            >
              <span className={`flex h-6 w-6 min-w-fit items-center justify-center rounded-full border text-xs font-semibold mt-0.5 ${
                selectedOptionId === option.id
                  ? "border-blue-500 bg-blue-100 text-blue-700"
                  : "border-border-light text-text-secondary"
              }`}>
                {option.id}
              </span>
              <div 
                className="prose prose-sm max-w-none flex-1 question-content"
                dangerouslySetInnerHTML={{ __html: option.text }}
              />
            </button>
          ))}
        </div>
      </div>
    </>
  );
};
