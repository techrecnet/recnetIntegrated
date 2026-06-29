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
  selectAnswer,
  setCurrentQuestion,
  setCurrentSection,
  startQuestionAttempt
} from "../slice";
import { ExamSidebar } from "../components/ExamSidebar";
import { ExamFooterNav } from "../components/ExamFooterNav";
import { QuestionRenderer } from "../components/QuestionRenderer";
import { CodingSubmitModal } from "../components/CodingSubmitModal";
import type { CodingRunResult } from "../components/CodingSubmitModal";
import { examService } from "../services/exam.service";
import { Button } from "../../../components/ui/Button";
import type { ProgrammingLanguage } from "../../questions/types";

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
  const [codingAnswer, setCodingAnswer] = useState<{ language: string; code: string } | undefined>();
  const [webAnswer, setWebAnswer] = useState<{ html: string; css: string; javascript: string } | undefined>();
  const [isCodingSubmitModalOpen, setIsCodingSubmitModalOpen] = useState(false);

  const finalCodingCode = useMemo(() => {
    if (!codingAnswer) return "";
    const template = (question?.codeTemplates ?? []).find(
      (t) => t.language === codingAnswer.language
    );
    if (!template) return codingAnswer.code;
    return template.headCode + codingAnswer.code + template.tailCode;
  }, [codingAnswer, question?.codeTemplates]);
  const isCodeLikeQuestion = question?.type === "coding" || question?.type === "web";
  const remainingSeconds = exam.testTimer.remainingSeconds;
  const isLowTime = remainingSeconds <= 300;
  const isCriticalTime = remainingSeconds <= 120;
  const showNegativeCountdown = remainingSeconds <= 60;
  const timerLabel = `${showNegativeCountdown ? "-" : ""}${String(Math.floor(remainingSeconds / 60)).padStart(2, "0")}:${String(remainingSeconds % 60).padStart(2, "0")}`;
  const answerPaneLayout = question?.type === "coding" || question?.type === "web"
    ? "xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
    : "xl:grid-cols-[minmax(0,1fr)_minmax(360px,420px)]";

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
    if (!question) return;

    const needsContentHydration = typeof question.content === "undefined";
    const needsOptionsHydration = question.type === "mcq" && !(question.options?.length);
    const needsCodingTemplateHydration =
      question.type === "coding" && (!Array.isArray(question.codeTemplates) || question.codeTemplates.length === 0);

    if (!needsContentHydration && !needsOptionsHydration && !needsCodingTemplateHydration) return;

    questionsService.getQuestionById(question.id).then((data) => {
      const normalizedCodeTemplates = Array.isArray((data as any).codeTemplates)
        ? (data as any).codeTemplates
        : (data as any).codeTemplates && typeof (data as any).codeTemplates === "object"
          ? Object.values((data as any).codeTemplates)
          : [];

      dispatch(
        hydrateQuestion({
          questionId: data.id,
          title: data.title,
          content: data.content,
          type: data.type,
          marks: data.marks,
          codeTemplates: normalizedCodeTemplates as any,
          webCodeTemplate: (data as any).webCodeTemplate,
          evaluators: Array.isArray((data as any).evaluators) ? (data as any).evaluators : [],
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
  }, [question?.id, question?.type, selectedAnswer]);

  useEffect(() => {
    if (!question || question.type !== "file_upload") return;
    setUploadedFileUrl(selectedAnswer || null);
    setSelectedFile(null);
    setUploadError(null);
  }, [question?.id, question?.type, selectedAnswer]);

  useEffect(() => {
    if (!question || question.type !== "coding") return;

    const fallbackTemplate = Array.isArray(question.codeTemplates) && question.codeTemplates.length > 0
      ? question.codeTemplates[0]
      : undefined;

    if (selectedAnswer && typeof selectedAnswer === "string") {
      try {
        const parsed = JSON.parse(selectedAnswer);
        setCodingAnswer(parsed);
      } catch {
        setCodingAnswer(
          fallbackTemplate
            ? { language: fallbackTemplate.language, code: fallbackTemplate.bodyCode || "" }
            : undefined
        );
      }
    } else {
      setCodingAnswer(
        fallbackTemplate
          ? { language: fallbackTemplate.language, code: fallbackTemplate.bodyCode || "" }
          : undefined
      );
    }
  }, [question?.id, question?.type, question?.codeTemplates, selectedAnswer]);

  useEffect(() => {
    if (!question || question.type !== "web") return;
    if (selectedAnswer && typeof selectedAnswer === "string") {
      try {
        const parsed = JSON.parse(selectedAnswer);
        setWebAnswer(parsed);
      } catch {
        setWebAnswer(question.webCodeTemplate || undefined);
      }
    } else {
      setWebAnswer(question.webCodeTemplate || undefined);
    }
  }, [question?.id, question?.type, question?.webCodeTemplate, selectedAnswer]);

  // Auto-save coding answer to Redux so it survives question navigation
  useEffect(() => {
    if (!question || question.type !== "coding" || !codingAnswer) return;
    dispatch(
      selectAnswer({
        questionId: question.id,
        optionId: JSON.stringify(codingAnswer)
      })
    );
  }, [dispatch, question?.id, question?.type, codingAnswer]);

  // Auto-save web answer to Redux so it survives question navigation
  useEffect(() => {
    if (!question || question.type !== "web" || !webAnswer) return;
    dispatch(
      selectAnswer({
        questionId: question.id,
        optionId: JSON.stringify(webAnswer)
      })
    );
  }, [dispatch, question?.id, question?.type, webAnswer]);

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

  const handleCodingSubmitConfirm = (runResult: CodingRunResult | null) => {
    setIsCodingSubmitModalOpen(false);
    const timestamp = new Date().toISOString();
    const finalAnswer = codingAnswer ? JSON.stringify(codingAnswer) : "";

    dispatch(
      finalizeQuestionAttempt({
        questionId: question.id,
        finalAnswer,
        timestamp,
      })
    );

    const attempt = exam.questionAttempts[question.id];
    const accumulated = attempt?.accumulatedTimeSeconds ?? 0;
    const totalTimeSpentSeconds = attempt?.startTime
      ? accumulated +
        Math.max(
          0,
          Math.floor(
            (new Date(timestamp).getTime() - new Date(attempt.startTime).getTime()) / 1000
          )
        )
      : accumulated;

    examService.submitQuestionAttempt({
      attemptId: exam.attemptId,
      testId,
      questionId: question.id,
      finalAnswer,
      totalTimeSpentSeconds,
      marksObtained: runResult?.marksObtained,
      totalMarks: runResult?.totalMarks,
      attempts: attempt?.attempts || [],
    });

    handleNext();
  };

  const handleSubmitQuestion = () => {
    if (question.type === "coding") {
      setIsCodingSubmitModalOpen(true);
      return;
    }

    const timestamp = new Date().toISOString();
    const selectedOption = (question.options || []).find((option) => option.id === selectedAnswer);
    let finalAnswer: string | object = "";
    
    switch (question.type) {
      case "single_word":
        finalAnswer = singleWordAnswer.trim();
        handleSingleWordSubmit();
        break;
      case "file_upload":
        finalAnswer = uploadedFileUrl || selectedAnswer || "";
        break;
      case "coding":
        finalAnswer = codingAnswer ? JSON.stringify(codingAnswer) : "";
        break;
      case "web":
        finalAnswer = webAnswer ? JSON.stringify(webAnswer) : "";
        break;
      default:
        finalAnswer = selectedOption?.text || selectedAnswer || "";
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
    <>
    <div className="flex h-screen flex-col overflow-hidden">
      {/* Slim Header - Full Width */}
      <div className="w-full shrink-0 border-b border-slate-200 bg-white px-6 py-3 shadow-sm">
        <div className="flex items-center justify-between text-sm">
          <div className="font-semibold text-slate-900">{exam.testInfo?.title || "Test"}</div>
          <div className={`${isCriticalTime ? "text-rose-700 font-extrabold" : isLowTime ? "text-rose-600 font-bold" : "text-slate-600"}`}>
            Time Remaining: {timerLabel}
          </div>
          <div className="text-slate-600">
            {exam.studentInfo?.name || "Student"} - {exam.studentInfo?.rollNumber || "-"}
          </div>
        </div>
      </div>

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
      <div className="flex-1 min-h-0 overflow-auto px-6 pt-6 pb-6">
        <div className="grid h-full min-h-0 gap-6 lg:grid-cols-[max-content_minmax(0,1fr)] lg:items-stretch">
          <ExamSidebar
            questions={section.questions}
            currentQuestionId={question.id}
            submittedQuestions={exam.submittedQuestions}
            onSelect={(id) => {
              dispatch(pauseQuestionAttempt({ questionId: question.id, timestamp: new Date().toISOString() }));
              navigate(`/exam/${testId}/question/${id}`);
            }}
          />
          <div className="h-full min-h-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className={`grid h-full min-h-0 gap-0 ${answerPaneLayout}`}>
              <section className="min-h-0 overflow-y-auto border-b border-slate-200 p-6 xl:border-b-0 xl:border-r">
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
              </section>

              <section className={`min-h-0 p-6 ${isCodeLikeQuestion ? "flex flex-col overflow-hidden" : "overflow-y-auto"}`}>
                {question?.type !== "coding" && question?.type !== "web" ? (
                  <div className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                    {question?.type === "mcq" ? "Options" : "Answer"}
                  </div>
                ) : null}
                <div className={isCodeLikeQuestion ? "flex-1 min-h-0" : ""}>
                  <QuestionRenderer
                    question={question}
                    selectedAnswer={selectedAnswer}
                    onAnswerChange={(answer) => handleSelect(answer)}
                    singleWordAnswer={singleWordAnswer}
                    onSingleWordChange={setSingleWordAnswer}
                    uploadedFileUrl={uploadedFileUrl}
                    onFileUpload={handleFileUpload}
                    uploadError={uploadError}
                    isUploading={isUploading}
                    codingAnswer={codingAnswer}
                    onCodingChange={setCodingAnswer}
                    codeTemplates={question.codeTemplates}
                    webAnswer={webAnswer}
                    onWebChange={setWebAnswer}
                    webCodeTemplate={question.webCodeTemplate}
                    evaluators={question.evaluators}
                  />
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
      <div className="shrink-0 px-6 py-4">
        <ExamFooterNav
          isFirst={questionIndex === 0}
          isLast={questionIndex === section.questions.length - 1}
          onPrev={handlePrev}
          onSubmitQuestion={handleSubmitQuestion}
          onNext={handleNext}
        />
      </div>
    </div>

    {question && (
      <CodingSubmitModal
        isOpen={isCodingSubmitModalOpen}
        onClose={() => setIsCodingSubmitModalOpen(false)}
        onConfirm={handleCodingSubmitConfirm}
        finalCode={finalCodingCode}
        language={codingAnswer?.language ?? "javascript"}
        questionId={question.id}
      />
    )}
    </>
  );
};
