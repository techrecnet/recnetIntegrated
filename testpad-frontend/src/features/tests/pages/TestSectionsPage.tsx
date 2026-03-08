import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { useToast } from "../../../components/ui/Toast";
import { testsService } from "../services/tests.service";
import type { IQuestionLite, ITest } from "../types";
import { QuestionSelectionModal } from "../components/QuestionSelectionModal";
import { QuestionPreviewModal } from "../../questions/components/QuestionPreviewModal";

const createSectionDraft = () => ({
  title: "",
  poolCount: 0,
  questions: [] as IQuestionLite[]
});

export const TestSectionsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [test, setTest] = useState<ITest | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openSectionId, setOpenSectionId] = useState<string | null>(null);
  const [sectionDraft, setSectionDraft] = useState(createSectionDraft());
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{ title: string; poolCount: number }>({
    title: "",
    poolCount: 0
  });
  const { addToast } = useToast();
  const [previewQuestionId, setPreviewQuestionId] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    testsService
      .getTestById(id)
      .then((data) => setTest(data))
      .finally(() => setLoading(false));
  }, [id]);

  const totalMarks = useMemo(() => {
    if (!test) return 0;
    return test.sections.reduce((sum, section) => sum + section.questions.reduce((acc, q) => acc + q.marks, 0), 0);
  }, [test]);

  const hasStarted = useMemo(() => {
    if (!test?.startDateTime) return false;
    const start = new Date(test.startDateTime).getTime();
    if (Number.isNaN(start)) return false;
    return start <= Date.now();
  }, [test?.startDateTime]);

  const lockedQuestionIds = useMemo(() => {
    if (!test) return [];
    return test.sections
      .filter((section) => section.id !== activeSectionId)
      .flatMap((section) => section.questions.map((question) => question.id));
  }, [test, activeSectionId]);

  const handleOpenQuestions = (sectionId: string) => {
    setActiveSectionId(sectionId);
  };

  const handleSelectQuestions = async (questions: IQuestionLite[]) => {
    if (!id) return;

    if (activeSectionId === "new") {
      setSectionDraft((prev) => ({
        ...prev,
        questions,
        poolCount: prev.poolCount ? Math.min(prev.poolCount, questions.length) : questions.length
      }));
      return;
    }

    if (!test) return;
    const section = test.sections.find((item) => item.id === activeSectionId);
    if (!section) return;

    setSaving(true);
    setError(null);
    try {
      const updated = await testsService.updateTestSection(id, section.id, {
        questions,
        poolCount: Math.min(section.poolCount || questions.length, questions.length)
      });
      setTest(updated);
      addToast("Section questions updated.", "success");
    } catch (err: any) {
      setError(err?.message || "Unable to update section questions.");
      addToast(err?.message || "Unable to update section questions.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleAddSection = async () => {
    if (!id || !sectionDraft.title.trim()) return;
    if (sectionDraft.questions.length === 0) {
      setError("Select at least one question.");
      return;
    }

    if (sectionDraft.poolCount > sectionDraft.questions.length) {
      setError("Pool count cannot exceed total questions.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const updated = await testsService.addSectionToTest(id, {
        title: sectionDraft.title,
        duration: 30,
        shuffleQuestions: false,
        questions: sectionDraft.questions,
        poolCount: sectionDraft.poolCount || sectionDraft.questions.length
      });
      setTest(updated);
      setSectionDraft(createSectionDraft());
      setOpenSectionId(null);
      addToast("Section added successfully.", "success");
    } catch (err: any) {
      setError(err?.message || "Unable to add section.");
      addToast(err?.message || "Unable to add section.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleEditSection = (sectionId: string) => {
    const section = test?.sections.find((item) => item.id === sectionId);
    if (!section) return;
    setEditingSectionId(sectionId);
    setEditDraft({
      title: section.title,
      poolCount: section.poolCount ?? section.questions.length
    });
  };

  const handleSaveEdit = async () => {
    if (!id || !editingSectionId || !test) return;
    const section = test.sections.find((item) => item.id === editingSectionId);
    if (!section) return;

    if (editDraft.poolCount > section.questions.length) {
      setError("Pool count cannot exceed total questions.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const updated = await testsService.updateTestSection(id, section.id, {
        title: editDraft.title,
        poolCount: editDraft.poolCount,
        questions: section.questions
      });
      setTest(updated);
      setEditingSectionId(null);
      addToast("Section updated successfully.", "success");
    } catch (err: any) {
      setError(err?.message || "Unable to update section.");
      addToast(err?.message || "Unable to update section.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSection = async (sectionId: string) => {
    if (!id) return;
    if (!window.confirm("Delete this section?")) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await testsService.deleteTestSection(id, sectionId);
      setTest(updated);
      addToast("Section deleted successfully.", "success");
    } catch (err: any) {
      setError(err?.message || "Unable to delete section.");
      addToast(err?.message || "Unable to delete section.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveQuestion = async (sectionId: string, questionId: string) => {
    if (!id || !test) return;
    const section = test.sections.find((item) => item.id === sectionId);
    if (!section) return;

    const nextQuestions = section.questions.filter((question) => question.id !== questionId);
    const nextPool = Math.min(section.poolCount ?? nextQuestions.length, nextQuestions.length);
    setSaving(true);
    setError(null);
    try {
      const updated = await testsService.updateTestSection(id, sectionId, {
        questions: nextQuestions,
        poolCount: nextPool
      });
      setTest(updated);
      addToast("Question removed from section.", "success");
    } catch (err: any) {
      setError(err?.message || "Unable to update section.");
      addToast(err?.message || "Unable to update section.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (!id) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        Missing test id.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white p-6 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Sections</h1>
            <p className="text-sm text-slate-500">Manage pools and questions for each section.</p>
          </div>
          <div className="text-sm text-slate-600">Total Marks: {totalMarks}</div>
        </div>
        {hasStarted ? (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700">
            This test has already started. Updates will apply to live attempts where possible.
          </div>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      ) : null}

      {loading ? (
        <div className="rounded-xl bg-white p-6 text-sm text-slate-500 shadow-md">Loading sections...</div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-xl bg-white p-6 shadow-md space-y-4">
            <h3 className="text-sm font-semibold text-slate-700">Create Section</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                label="Section Name"
                value={sectionDraft.title}
                onChange={(event) => setSectionDraft({ ...sectionDraft, title: event.target.value })}
              />
              <Input
                label="Pool Count"
                type="number"
                value={sectionDraft.poolCount}
                onChange={(event) => setSectionDraft({ ...sectionDraft, poolCount: Number(event.target.value) })}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
              <div>
                Selected questions: <span className="font-semibold">{sectionDraft.questions.length}</span>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => handleOpenQuestions("new")}
                  aria-label="Add questions"
                  title="Add questions"
                  className="px-3"
                >
                  🧩
                </Button>
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => handleOpenQuestions("new")}
                  aria-label="Bulk add questions"
                  title="Bulk add questions"
                  className="px-3"
                >
                  📥
                </Button>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Button
                variant="secondary"
                type="button"
                onClick={() => navigate("/admin/questions/new")}
                aria-label="Create question"
                title="Create question"
                className="px-3"
              >
                📝
              </Button>
              <Button
                type="button"
                onClick={handleAddSection}
                isLoading={saving}
                aria-label="Add section"
                title="Add section"
                className="px-3"
              >
                ➕
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            {test?.sections.length ? (
              test.sections.map((section) => {
                const isOpen = openSectionId === section.id;
                const isEditing = editingSectionId === section.id;
                const sectionMarks = section.questions.reduce((sum, q) => sum + q.marks, 0);
                return (
                  <div key={section.id} className="rounded-xl border border-slate-200 bg-white shadow-sm">
                    <button
                      type="button"
                      onClick={() => setOpenSectionId(isOpen ? null : section.id)}
                      className="flex w-full items-center justify-between px-6 py-4 text-left"
                    >
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{section.title}</div>
                        <div className="text-xs text-slate-500">
                          {section.questions.length} questions · Total {sectionMarks} marks · Pool {section.poolCount ?? section.questions.length}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="secondary"
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            handleEditSection(section.id);
                            setOpenSectionId(section.id);
                          }}
                          aria-label="Edit section"
                          title="Edit section"
                          className="px-3"
                        >
                          ✏️
                        </Button>
                        <Button
                          variant="danger"
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            handleDeleteSection(section.id);
                          }}
                          aria-label="Delete section"
                          title="Delete section"
                          className="px-3"
                        >
                          🗑️
                        </Button>
                      </div>
                    </button>

                    {isOpen ? (
                      <div className="border-t border-slate-100 px-6 py-5 space-y-4">
                        {isEditing ? (
                          <div className="grid gap-4 md:grid-cols-2">
                            <Input
                              label="Section Name"
                              value={editDraft.title}
                              onChange={(event) => setEditDraft({ ...editDraft, title: event.target.value })}
                            />
                            <Input
                              label="Pool Count"
                              type="number"
                              value={editDraft.poolCount}
                              onChange={(event) =>
                                setEditDraft({ ...editDraft, poolCount: Number(event.target.value) })
                              }
                            />
                            <div className="flex items-center gap-2">
                              <Button type="button" onClick={handleSaveEdit} isLoading={saving}>
                                Save
                              </Button>
                              <Button
                                variant="secondary"
                                type="button"
                                onClick={() => setEditingSectionId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : null}

                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                          <div>
                            Selected questions: <span className="font-semibold">{section.questions.length}</span>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="secondary"
                              type="button"
                              onClick={() => handleOpenQuestions(section.id)}
                              aria-label="Add questions"
                              title="Add questions"
                              className="px-3"
                            >
                              🧩
                            </Button>
                            <Button
                              variant="secondary"
                              type="button"
                              onClick={() => handleOpenQuestions(section.id)}
                              aria-label="Bulk add questions"
                              title="Bulk add questions"
                              className="px-3"
                            >
                              📥
                            </Button>
                            <Button
                              variant="secondary"
                              type="button"
                              onClick={() => navigate("/admin/questions/new")}
                              aria-label="Create question"
                              title="Create question"
                              className="px-3"
                            >
                              📝
                            </Button>
                          </div>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-slate-200">
                          <table className="w-full text-sm" style={{ tableLayout: 'fixed' }}>
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                              <tr>
                                <th className="px-4 py-3 text-left">Question</th>
                                <th className="px-4 py-3 text-left">Difficulty</th>
                                <th className="px-4 py-3 text-left">Marks</th>
                                <th className="px-4 py-3 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {section.questions.map((question) => (
                                <tr key={question.id} className="border-t border-slate-100">
                                  <td className="px-4 py-3 text-slate-700">
                                    <button
                                      type="button"
                                      onClick={() => setPreviewQuestionId(question.id)}
                                      className="text-left text-sm font-medium text-blue-600 hover:text-blue-700"
                                    >
                                      {question.title}
                                    </button>
                                  </td>
                                  <td className="px-4 py-3 text-slate-500">{question.difficulty}</td>
                                  <td className="px-4 py-3 text-slate-500">{question.marks}</td>
                                  <td className="px-4 py-3 text-right">
                                    <Button
                                      variant="secondary"
                                      type="button"
                                      onClick={() => handleRemoveQuestion(section.id, question.id)}
                                      aria-label="Remove question"
                                      title="Remove question"
                                      className="px-3"
                                    >
                                      ✖️
                                    </Button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
                No sections added yet.
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <Button variant="secondary" type="button" onClick={() => navigate("/admin/tests")}> 
          Back to Tests
        </Button>
      </div>

      <QuestionSelectionModal
        isOpen={Boolean(activeSectionId)}
        onClose={() => setActiveSectionId(null)}
        selected={
          activeSectionId && activeSectionId !== "new"
            ? test?.sections.find((section) => section.id === activeSectionId)?.questions || []
            : sectionDraft.questions
        }
        lockedQuestionIds={lockedQuestionIds}
        onApply={handleSelectQuestions}
      />

      <QuestionPreviewModal
        isOpen={Boolean(previewQuestionId)}
        questionId={previewQuestionId}
        onClose={() => setPreviewQuestionId(null)}
      />
    </div>
  );
};
