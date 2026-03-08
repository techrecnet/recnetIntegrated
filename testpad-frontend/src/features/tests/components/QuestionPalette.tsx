import type { IAttemptQuestion } from "../types";

interface QuestionPaletteProps {
  questions: IAttemptQuestion[];
  currentIndex: number;
  visited: string[];
  markedForReview: string[];
  answers: Record<string, string | undefined>;
  onSelect: (index: number) => void;
}

export const QuestionPalette = ({ questions, currentIndex, visited, markedForReview, answers, onSelect }: QuestionPaletteProps) => {
  const getStatus = (id: string) => {
    if (markedForReview.includes(id)) return "review";
    if (answers[id]) return "answered";
    if (visited.includes(id)) return "visited";
    return "not-visited";
  };

  const statusStyles: Record<string, string> = {
    "not-visited": "bg-background-light text-text-secondary",
    visited: "bg-blue-100 text-blue-700",
    answered: "bg-green-100 text-green-700",
    review: "bg-purple-100 text-purple-700"
  };

  return (
    <div className="rounded-xl bg-white p-6 shadow-md">
      <div className="text-sm font-bold text-text-primary">Question Palette</div>
      <div className="mt-4 grid grid-cols-5 gap-2">
        {questions.map((question, index) => {
          const status = getStatus(question.id);
          const isActive = index === currentIndex;
          return (
            <button
              key={question.id}
              type="button"
              onClick={() => onSelect(index)}
              className={`flex h-10 w-10 items-center justify-center rounded-lg text-xs font-semibold transition ${statusStyles[status]} ${
                isActive ? "ring-2 ring-blue-500 ring-offset-2" : ""
              }`}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
      <div className="mt-4 space-y-2 text-xs text-text-secondary">
        <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-slate-300" />Not visited</div>
        <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-blue-400" />Visited</div>
        <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-green-400" />Answered</div>
        <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-purple-400" />Marked for review</div>
      </div>
    </div>
  );
};
