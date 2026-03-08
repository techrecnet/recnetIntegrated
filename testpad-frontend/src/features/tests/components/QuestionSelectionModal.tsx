import { useEffect, useMemo, useState } from "react";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Select } from "../../../components/ui/Select";
import { Modal } from "../../../components/ui/Modal";
import type { IQuestionLite } from "../types";
import { testsService } from "../services/tests.service";
import { QuestionPreviewModal } from "../../questions/components/QuestionPreviewModal";

interface QuestionSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  selected: IQuestionLite[];
  lockedQuestionIds: string[];
  onApply: (questions: IQuestionLite[]) => void;
}

export const QuestionSelectionModal = ({
  isOpen,
  onClose,
  selected,
  lockedQuestionIds,
  onApply
}: QuestionSelectionModalProps) => {
  const [questions, setQuestions] = useState<IQuestionLite[]>([]);
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [course, setCourse] = useState("");
  const [marks, setMarks] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>(selected.map((question) => question.id));
  const [previewQuestionId, setPreviewQuestionId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    testsService.listQuestions().then(setQuestions);
  }, [isOpen]);

  useEffect(() => {
    setSelectedIds(selected.map((question) => question.id));
  }, [selected, isOpen]);

  const filtered = useMemo(() => {
    return questions.filter((question) => {
      const matchesSearch = search
        ? question.title.toLowerCase().includes(search.toLowerCase())
        : true;
      const matchesDifficulty = difficulty ? question.difficulty === difficulty : true;
      const matchesCourse = course ? question.course?.toLowerCase().includes(course.toLowerCase()) : true;
      const matchesMarks = marks ? question.marks === Number(marks) : true;
      return matchesSearch && matchesDifficulty && matchesCourse && matchesMarks;
    });
  }, [questions, search, difficulty, course, marks]);

  const toggleQuestion = (id: string) => {
    if (lockedQuestionIds.includes(id) && !selectedIds.includes(id)) return;
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectedQuestions = useMemo(() => {
    const fromList = questions.filter((question) => selectedIds.includes(question.id));
    const fromExisting = selected.filter((question) => selectedIds.includes(question.id));
    const combined = [...fromList, ...fromExisting];
    const unique = new Map<string, IQuestionLite>();
    combined.forEach((question) => {
      unique.set(question.id, question);
    });
    return Array.from(unique.values());
  }, [questions, selected, selectedIds]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Select Questions">
      <div className="space-y-4">
        <Input label="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="grid gap-3 md:grid-cols-3">
          <Select
            label="Difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            options={[
              { value: "", label: "All" },
              { value: "EASY", label: "Easy" },
              { value: "MEDIUM", label: "Medium" },
              { value: "HARD", label: "Hard" }
            ]}
          />
          <Input label="Course" value={course} onChange={(e) => setCourse(e.target.value)} />
          <Input label="Marks" type="number" value={marks} onChange={(e) => setMarks(e.target.value)} />
        </div>
        <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
          {filtered.length === 0 ? (
            <div className="text-sm text-slate-500">No questions match the filters.</div>
          ) : (
            filtered.map((question) => {
              const isLocked = lockedQuestionIds.includes(question.id) && !selectedIds.includes(question.id);
              return (
                <label
                  key={question.id}
                  className={`flex items-start gap-3 rounded-lg bg-white px-3 py-2 shadow-sm ${
                    isLocked ? "opacity-60" : ""
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(question.id)}
                    onChange={() => toggleQuestion(question.id)}
                    disabled={isLocked}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200"
                  />
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.preventDefault();
                        setPreviewQuestionId(question.id);
                      }}
                      className="text-left text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                      {question.title}
                    </button>
                    <div className="text-xs text-slate-500">
                      {question.course || "General"} · {question.difficulty} · {question.marks} marks
                    </div>
                    {isLocked ? (
                      <div className="text-[11px] text-amber-600">Already assigned in another section.</div>
                    ) : null}
                  </div>
                </label>
              );
            })
          )}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button
            onClick={() => {
              onApply(selectedQuestions);
              onClose();
            }}
            type="button"
          >
            Add Selected
          </Button>
        </div>
      </div>
      <QuestionPreviewModal
        isOpen={Boolean(previewQuestionId)}
        questionId={previewQuestionId}
        onClose={() => setPreviewQuestionId(null)}
      />
    </Modal>
  );
};
