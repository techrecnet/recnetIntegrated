import { useEffect, useState } from "react";
import { Modal } from "../../../components/ui/Modal";
import { Loader } from "../../../components/ui/Loader";
import { questionsService } from "../services/questions.service";
import type { IQuestion } from "../types";

interface QuestionPreviewModalProps {
  questionId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export const QuestionPreviewModal = ({ questionId, isOpen, onClose }: QuestionPreviewModalProps) => {
  const [question, setQuestion] = useState<IQuestion | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !questionId) return;
    setLoading(true);
    setError(null);
    questionsService
      .getQuestionById(questionId)
      .then((data) => setQuestion(data))
      .catch((err) => setError(err?.message || "Unable to load question details."))
      .finally(() => setLoading(false));
  }, [isOpen, questionId]);

  useEffect(() => {
    if (!isOpen) {
      setQuestion(null);
      setError(null);
    }
  }, [isOpen]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Question Preview">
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
      <div className="max-h-[70vh] overflow-y-auto space-y-4">
        {loading ? <Loader /> : null}
        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            {error}
          </div>
        ) : null}
        {!loading && !error && question ? (
          <div className="space-y-4">
            <div>
              <div className="text-xs font-semibold uppercase text-slate-400">Title</div>
              <div className="text-base font-semibold text-slate-900">{question.title}</div>
            </div>
            {question.description ? (
              <div>
                <div className="text-xs font-semibold uppercase text-slate-400">Description</div>
                <div className="text-sm text-slate-700">{question.description}</div>
              </div>
            ) : null}
            {question.content ? (
              <div>
                <div className="text-xs font-semibold uppercase text-slate-400">Content</div>
                <div
                  className="prose max-w-none text-sm text-slate-700 question-content"
                  dangerouslySetInnerHTML={{ __html: question.content }}
                />
              </div>
            ) : null}
            <div>
              <div className="text-xs font-semibold uppercase text-slate-400">Options</div>
              <div className="mt-2 space-y-2">
                {(question.options || []).map((option) => (
                  <div key={option.id || option.label} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                    <div 
                      className="prose prose-sm max-w-none text-slate-700 question-content"
                      dangerouslySetInnerHTML={{ __html: option.value }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
};
