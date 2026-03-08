import { useMemo, useState } from "react";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import type { ITestSection } from "../types";

interface TestSectionsStepProps {
  sections: ITestSection[];
  onAdd: (section: ITestSection) => void;
  onUpdate: (section: ITestSection) => void;
  onRemove: (id: string) => void;
  onMove: (from: number, to: number) => void;
  onOpenQuestions: (sectionId: string) => void;
}

const createSection = (): ITestSection => ({
  id: `section-${Date.now()}`,
  title: "",
  description: "",
  duration: 30,
  shuffleQuestions: false,
  questions: []
});

export const TestSectionsStep = ({
  sections,
  onAdd,
  onUpdate,
  onRemove,
  onMove,
  onOpenQuestions
}: TestSectionsStepProps) => {
  const [draft, setDraft] = useState<ITestSection>(createSection());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const totalMarks = useMemo(
    () => sections.reduce((sum, section) => sum + section.questions.reduce((acc, q) => acc + q.marks, 0), 0),
    [sections]
  );

  const validate = () => {
    const nextErrors: Record<string, string> = {};

    if (!draft.title.trim()) {
      nextErrors.title = "Section title is required";
    }
    if (!draft.duration || draft.duration <= 0) {
      nextErrors.duration = "Duration must be at least 1 minute";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    if (editingId) {
      onUpdate(draft);
      setEditingId(null);
    } else {
      onAdd(draft);
    }
    setDraft(createSection());
    setErrors({});
  };

  const startEdit = (section: ITestSection) => {
    setDraft(section);
    setEditingId(section.id);
    setErrors({});
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white p-6 shadow-md space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-700">Sections</h3>
          <div className="text-sm text-slate-600">Total Marks: {totalMarks}</div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Section Title"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            error={errors.title}
          />
          <Input
            label="Duration (minutes)"
            type="number"
            value={draft.duration}
            onChange={(e) => setDraft({ ...draft, duration: Number(e.target.value) })}
            error={errors.duration}
          />
          <Input
            label="Description"
            value={draft.description || ""}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            error={errors.description}
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={draft.shuffleQuestions}
            onChange={(e) => setDraft({ ...draft, shuffleQuestions: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200"
          />
          Shuffle questions in this section
        </label>
        <div className="flex justify-end gap-2">
          {editingId ? (
            <Button variant="secondary" onClick={() => {
              setDraft(createSection());
              setEditingId(null);
            }} type="button">
              Cancel
            </Button>
          ) : null}
          <Button type="button" onClick={handleSubmit}>
            {editingId ? "Update Section" : "Add Section"}
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {sections.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            Add a section to start configuring your test.
          </div>
        ) : (
          sections.map((section, index) => (
            <div key={section.id} className="rounded-xl bg-white p-5 shadow-md space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-slate-800">{section.title}</div>
                  <div className="text-xs text-slate-500">
                    {section.questions.length} questions · {section.questions.reduce((sum, q) => sum + q.marks, 0)} total marks
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" onClick={() => onMove(index, Math.max(0, index - 1))} type="button">
                    ↑
                  </Button>
                  <Button variant="secondary" onClick={() => onMove(index, Math.min(sections.length - 1, index + 1))} type="button">
                    ↓
                  </Button>
                  <Button variant="secondary" onClick={() => startEdit(section)} type="button">
                    Edit
                  </Button>
                  <Button variant="secondary" onClick={() => onOpenQuestions(section.id)} type="button">
                    Select Questions
                  </Button>
                  <Button variant="danger" onClick={() => onRemove(section.id)} type="button">
                    Delete
                  </Button>
                </div>
              </div>
              <div className="grid gap-3 text-xs text-slate-500 md:grid-cols-3">
                <div>Duration: {section.duration} mins</div>
                <div>Total Marks: {section.questions.reduce((sum, q) => sum + q.marks, 0)}</div>
                <div>Selected Questions: {section.questions.length}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
