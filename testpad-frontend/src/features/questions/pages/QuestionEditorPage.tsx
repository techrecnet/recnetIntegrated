import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "../../../components/ui/Button";
import { Loader } from "../../../components/ui/Loader";
import { useToast } from "../../../components/ui/Toast";
import { questionsService } from "../services/questions.service";
import { QuestionForm } from "../components/QuestionForm";
import type { IQuestion } from "../types";
import type { QuestionFormValues } from "../validation";

export const QuestionEditorPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [question, setQuestion] = useState<IQuestion | null>(null);
  const [loading, setLoading] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    questionsService
      .getQuestionById(id)
      .then((data) => setQuestion(data))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async (data: QuestionFormValues & { correctAnswers: string[] }) => {
    const payload = {
      ...data,
      options: data.options || [],
      tags: (data.tags || []).filter(Boolean),
      keywords: (data.keywords || []).filter(Boolean),
      correctAnswers: (data.correctAnswers || []).filter(Boolean)
    };
    setSaveError("");
    try {
      console.log("Saving question with payload:", payload);
      if (id) {
        await questionsService.updateQuestion(id, payload);
        addToast("Question updated successfully", "success");
      } else {
        await questionsService.createQuestion(payload);
        addToast("Question created successfully", "success");
      }
      navigate("/admin/questions");
    } catch (error) {
      console.error("Failed to save question", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to save question. Please check required fields and try again.";
      setSaveError(errorMessage);
      addToast(errorMessage, "error");
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold font-heading text-text-primary">
            {id ? "Edit Question" : "Create Question"}
          </h1>
          <p className="text-sm text-text-secondary">Build rich, high-quality questions</p>
        </div>
        <Button variant="secondary" onClick={() => navigate("/admin/questions")}>Back to Question Bank</Button>
      </div>

      <QuestionForm question={question} onSubmit={handleSave} onCancel={() => navigate("/admin/questions")} />
      {saveError ? (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {saveError}
        </div>
      ) : null}
    </div>
  );
};
