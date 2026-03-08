import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../app/hooks";
import { questionsService } from "../../questions/services/questions.service";
import { appConfig } from "../../../config/app.config";
import {
  finalizeQuestionAttempt,
  hydrateQuestion,
  pauseQuestionAttempt,
  recordOptionSelection,
  setCurrentQuestion,
  setCurrentSection,
  startQuestionAttempt
} from "../slice";
import { ExamSidebar } from "../components/ExamSidebar";
import { ExamFooterNav } from "../components/ExamFooterNav";
import { examService } from "../services/exam.service";
import { Button } from "../../../components/ui/Button";

export const ExamQuestionPage = () => {
  const { testId, questionId } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const exam = useAppSelector((state) => state.exam);
  const authToken = useAppSelector((state) => state.auth.token);

  const section = useMemo(() => {
    if (!questionId) return null;
    return exam.sections.find((item) => item.questions.some((question) => question.id === questionId)) || null;
  }, [exam.sections, questionId]);

  const questionIndex = useMemo(() => {
    if (!section || !questionId) return -1;
    return section.questions.findIndex((question) => question.id === questionId);
  }, [section, questionId]);

  const question = section && questionIndex >= 0 ? section.questions[questionIndex] : null;
  const selectedAnswer = question ? exam.answers[question.id] : undefined;
  const [singleWordAnswer, setSingleWordAnswer] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (!exam.testInfo || exam.testTimer.status !== "running" || exam.testSubmitted) {
      if (testId) navigate(`/exam/${testId}`);
    }
  }, [exam.testInfo, exam.testTimer.status, exam.testSubmitted, navigate, testId]);

  useEffect(() => {
    if (!question || !section) return;
    dispatch(setCurrentSection(section.id));
    dispatch(setCurrentQuestion(question.id));
  }, [dispatch, question, section]);

  useEffect(() => {
    if (!question) return;
    dispatch(startQuestionAttempt({ questionId: question.id, timestamp: new Date().toISOString() }));
    return () => {
      dispatch(pauseQuestionAttempt({ questionId: question.id, timestamp: new Date().toISOString() }));
    };
  }, [dispatch, question]);

  useEffect(() => {
    if (!question || (question.content && question.options?.length)) return;
    questionsService.getQuestionById(question.id).then((data) => {
      dispatch(
        hydrateQuestion({
          questionId: data.id,
          title: data.title,
          content: data.content,
          type: data.type,
          marks: data.marks,
          options: (data.options || []).map((option) => ({
            id: option.id || option.label,
            label: option.label,
            text: option.value,
            isCorrect: option.isCorrect
          }))
        })
      );
    });
  }, [dispatch, question]);

  useEffect(() => {
    if (!question || question.type !== "single_word") return;
    setSingleWordAnswer(selectedAnswer || "");
  }, [question, selectedAnswer]);

  useEffect(() => {
    if (!question || question.type !== "file_upload") return;
    setUploadedFileUrl(selectedAnswer || null);
    setSelectedFile(null);
    setUploadError(null);
  }, [question, selectedAnswer]);

  if (!section || !question || !testId) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
        Unable to load the question. Return to the sections list.
      </div>
    );
  }

  const handleSelect = (optionId: string) => {
    dispatch(
      recordOptionSelection({
        questionId: question.id,
        optionId,
        timestamp: new Date().toISOString()
      })
    );
  };

  const handleSingleWordSubmit = () => {
    const value = singleWordAnswer.trim();
    dispatch(
      recordOptionSelection({
        questionId: question.id,
        optionId: value,
        timestamp: new Date().toISOString()
      })
    );
  };

  const handleFileUpload = async () => {
    if (!selectedFile) return;
    setIsUploading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(appConfig.uploadUrl, {
        method: "POST",
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
        body: formData
      });

      const payload = await response.json();
      if (!response.ok || payload?.error) {
        throw new Error(payload?.error || "File upload failed");
      }

      const fileUrl = payload?.url || payload?.filename;
      if (!fileUrl) {
        throw new Error("Upload response missing file url");
      }
      setUploadedFileUrl(fileUrl);
      dispatch(
        recordOptionSelection({
          questionId: question.id,
          optionId: fileUrl,
          timestamp: new Date().toISOString()
        })
      );
    } catch (err: any) {
      setUploadError(err?.message || "Unable to upload file");
    } finally {
      setIsUploading(false);
    }
  };

  const handlePrev = () => {
    if (questionIndex <= 0) return;
    dispatch(pauseQuestionAttempt({ questionId: question.id, timestamp: new Date().toISOString() }));
    const prev = section.questions[questionIndex - 1];
    navigate(`/exam/${testId}/question/${prev.id}`);
  };

  const handleNext = () => {
    dispatch(pauseQuestionAttempt({ questionId: question.id, timestamp: new Date().toISOString() }));
    if (questionIndex >= section.questions.length - 1) {
      navigate(`/exam/${testId}`);
      return;
    }
    const next = section.questions[questionIndex + 1];
    navigate(`/exam/${testId}/question/${next.id}`);
  };

  const handleSubmitQuestion = () => {
    const timestamp = new Date().toISOString();
    const selectedOption = (question.options || []).find((option) => option.id === selectedAnswer);
    const finalAnswer =
      question.type === "single_word"
        ? singleWordAnswer.trim()
        : question.type === "file_upload"
          ? uploadedFileUrl || selectedAnswer || ""
          : selectedOption?.text || selectedAnswer;
    if (question.type === "single_word") {
      handleSingleWordSubmit();
    }
    dispatch(
      finalizeQuestionAttempt({
        questionId: question.id,
        finalAnswer,
        timestamp
      })
    );
    const attempt = exam.questionAttempts[question.id];
    const accumulated = attempt?.accumulatedTimeSeconds ?? 0;
    const totalTimeSpentSeconds = attempt?.startTime
      ? accumulated + Math.max(0, Math.floor((new Date(timestamp).getTime() - new Date(attempt.startTime).getTime()) / 1000))
      : accumulated;

    examService.submitQuestionAttempt({
      attemptId: exam.attemptId,
      testId,
      questionId: question.id,
      finalAnswer,
      totalTimeSpentSeconds,
      attempts: attempt?.attempts || []
    });
    handleNext();
  };

  return (
    <div className="space-y-6">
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
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <ExamSidebar
          questions={section.questions}
          currentQuestionId={question.id}
          submittedQuestions={exam.submittedQuestions}
          onSelect={(id) => {
            dispatch(pauseQuestionAttempt({ questionId: question.id, timestamp: new Date().toISOString() }));
            navigate(`/exam/${testId}/question/${id}`);
          }}
        />
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Question {questionIndex + 1}</span>
            <span>{question.marks} marks</span>
          </div>
          <h2 className="mt-2 text-lg font-semibold text-slate-900">{question.title}</h2>
          {question.content ? (
            <div
              className="prose mt-3 max-w-none text-sm text-slate-700 question-content"
              dangerouslySetInnerHTML={{ __html: question.content }}
            />
          ) : null}
          {question.type === "single_word" ? (
            <div className="mt-6">
              <label className="text-xs font-semibold text-slate-600">Your answer</label>
              <input
                value={singleWordAnswer}
                onChange={(event) => setSingleWordAnswer(event.target.value)}
                onBlur={handleSingleWordSubmit}
                placeholder="Type your answer"
                className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          ) : question.type === "file_upload" ? (
            <div className="mt-6 space-y-3 rounded-xl border border-dashed border-slate-200 p-6">
              <div className="text-sm font-semibold text-slate-700">Upload your answer</div>
              <input
                type="file"
                onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
                className="text-sm"
              />
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="secondary"
                  isLoading={isUploading}
                  onClick={handleFileUpload}
                  disabled={!selectedFile || isUploading}
                >
                  Upload file
                </Button>
                {uploadedFileUrl ? (
                  <span className="text-xs text-emerald-600">Uploaded: {uploadedFileUrl}</span>
                ) : null}
                {uploadError ? (
                  <span className="text-xs text-rose-600">{uploadError}</span>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {(question.options || []).map((option) => (
                <label
                  key={option.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                    selectedAnswer === option.id
                      ? "border-slate-900 bg-slate-50"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <input
                    type="radio"
                    checked={selectedAnswer === option.id}
                    onChange={() => handleSelect(option.id)}
                    className="mt-1 h-4 w-4 border-slate-300 text-slate-900"
                  />
                  <div
                    className="prose prose-sm max-w-none text-slate-700 question-content"
                    dangerouslySetInnerHTML={{ __html: option.text || "" }}
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      <ExamFooterNav
        isFirst={questionIndex === 0}
        isLast={questionIndex === section.questions.length - 1}
        onPrev={handlePrev}
        onSubmitQuestion={handleSubmitQuestion}
        onNext={handleNext}
      />
    </div>
  );
};
