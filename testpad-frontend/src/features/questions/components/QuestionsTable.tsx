import { useState } from "react";
import type { IQuestion } from "../types";
import { Button } from "../../../components/ui/Button";
import { Modal } from "../../../components/ui/Modal";
import { QuestionPreviewModal } from "./QuestionPreviewModal";

interface QuestionsTableProps {
  questions: IQuestion[];
  selectedIds: Set<string>;
  onSelectionChange: (ids: Set<string>) => void;
  onEdit: (question: IQuestion) => void;
  onClone: (question: IQuestion) => void;
  onDelete: (question: IQuestion) => void;
}

export const QuestionsTable = ({ questions, selectedIds, onSelectionChange, onEdit, onClone, onDelete }: QuestionsTableProps) => {
  const [confirmQuestion, setConfirmQuestion] = useState<IQuestion | null>(null);
  const [previewQuestionId, setPreviewQuestionId] = useState<string | null>(null);
  const selectAllCheckboxRef = (el: HTMLInputElement | null) => {
    if (el && questions.length > 0) {
      el.indeterminate = selectedIds.size > 0 && selectedIds.size < questions.length;
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      onSelectionChange(new Set(questions.map(q => q.id)));
    } else {
      onSelectionChange(new Set());
    }
  };

  const handleSelectOne = (questionId: string) => {
    const newSelection = new Set(selectedIds);
    if (newSelection.has(questionId)) {
      newSelection.delete(questionId);
    } else {
      newSelection.add(questionId);
    }
    onSelectionChange(newSelection);
  };

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm" style={{ tableLayout: 'fixed' }}>
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="px-4 py-3 w-12">
                  <input
                    ref={selectAllCheckboxRef}
                    type="checkbox"
                    checked={questions.length > 0 && selectedIds.size === questions.length}
                    onChange={handleSelectAll}
                    className="cursor-pointer"
                  />
                </th>
                <th className="px-6 py-3 text-xs font-semibold uppercase text-slate-600">Title</th>
                <th className="px-6 py-3 text-xs font-semibold uppercase text-slate-600">Course</th>
                <th className="px-6 py-3 text-xs font-semibold uppercase text-slate-600">Marks</th>
                <th className="px-6 py-3 text-xs font-semibold uppercase text-slate-600">Visibility</th>
                <th className="px-6 py-3 text-xs font-semibold uppercase text-slate-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {questions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                    No questions found
                  </td>
                </tr>
              ) : (
                questions.map((question, index) => (
                  <tr
                    key={question.id}
                    className={`transition hover:bg-slate-50 ${
                      index % 2 === 0 ? "bg-white" : "bg-slate-50/60"
                    } ${selectedIds.has(question.id) ? "bg-blue-50" : ""}`}
                  >
                    <td className="px-4 py-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(question.id)}
                        onChange={() => handleSelectOne(question.id)}
                        className="cursor-pointer"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={() => setPreviewQuestionId(question.id)}
                        className="text-left font-medium text-blue-600 hover:text-blue-700"
                      >
                        {question.title}
                      </button>
                      <div className="text-xs text-slate-500">v{question.version}</div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{question.course || "-"}</td>
                    <td className="px-6 py-4 text-slate-600">{question.marks}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                          question.isPublic
                            ? "bg-blue-100 text-blue-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {question.isPublic ? "Public" : "Private"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onEdit(question)}
                          className="cursor-pointer text-lg transition hover:opacity-70"
                          title="Edit"
                          aria-label="Edit"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => onClone(question)}
                          className="cursor-pointer text-lg transition hover:opacity-70"
                          title="Clone"
                          aria-label="Clone"
                        >
                          📄
                        </button>
                        <button
                          onClick={() => setConfirmQuestion(question)}
                          className="cursor-pointer text-lg transition hover:opacity-70"
                          title="Delete"
                          aria-label="Delete"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={Boolean(confirmQuestion)}
        onClose={() => setConfirmQuestion(null)}
        title="Delete question"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Are you sure you want to delete{" "}
            <span className="font-semibold text-slate-800">{confirmQuestion?.title}</span>?
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setConfirmQuestion(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (confirmQuestion) {
                  onDelete(confirmQuestion);
                }
                setConfirmQuestion(null);
              }}
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      <QuestionPreviewModal
        isOpen={Boolean(previewQuestionId)}
        questionId={previewQuestionId}
        onClose={() => setPreviewQuestionId(null)}
      />
    </>
  );
};
