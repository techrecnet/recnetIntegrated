import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../app/hooks";
import { testsService } from "../../tests/services/tests.service";
import {
  pauseQuestionAttempt,
  resetExam,
  setError,
  setLoading,
  setSections,
  setAttemptId,
  setStudentInfo,
  setTestInfo,
  startExam,
  submitExam
} from "../slice";
import type { ExamSection } from "../types";
import { applyPoolSelection } from "../utils/pool";
import { ExamStartScreen } from "../components/ExamStartScreen";
import { ExamSectionScreen } from "../components/ExamSectionScreen";
import { SubmitExamModal } from "../components/SubmitExamModal";
import { ExamResultScreen } from "../components/ExamResultScreen";
import { Loader } from "../../../components/ui/Loader";
import { examService } from "../services/exam.service";

const formatCountdown = (seconds: number) => {
  if (seconds <= 0) return "Ready";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const isRateLimitError = (err: any) => {
  const message = String(err?.message || "").toLowerCase();
  return message.includes("429") || message.includes("too many requests") || message.includes("rate limit");
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const ExamEntryPage = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const exam = useAppSelector((state) => state.exam);
  const authUser = useAppSelector((state) => state.auth.user);
  const [now, setNow] = useState(Date.now());
  const [showSubmit, setShowSubmit] = useState(false);
  const showInlineEntryError = exam.error === "Test already submitted";

  useEffect(() => {
    if (!testId) return;
    if (exam.testTimer.status === "running" || exam.testSubmitted) return;

    let cancelled = false;

    dispatch(resetExam());
    dispatch(setLoading(true));

    const loadExam = async () => {
      const maxRetries = 3;

      for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
        try {
          const test = await testsService.getTestById(testId);
          if (cancelled) return;

          if (!test) {
            dispatch(setError("Test not found"));
            return;
          }

          const mappedSections: ExamSection[] = (test.sections || []).map((section) => {
            const poolKey = `${test.id}:${section.id}:${authUser?.id || authUser?.email || "student"}`;
            const fullList = (section.questions || []).map((question) => ({
              id: question.id,
              title: question.title,
              marks: question.marks
            }));
            const questions = applyPoolSelection(fullList, section.poolCount, poolKey);
            const totalMarks = questions.reduce((sum, question) => sum + question.marks, 0);
            return {
              id: section.id,
              title: section.title,
              questions,
              totalMarks
            };
          });

          const totalMarks = mappedSections.reduce((sum, section) => sum + section.totalMarks, 0);
          dispatch(
            setTestInfo({
              id: test.id,
              title: test.title,
              description: test.description || "",
              durationMinutes: test.duration,
              startDateTime: test.startDateTime,
              totalMarks,
              showMarksInstant: Boolean((test as any)?.settings?.showMarksInstant),
              fullscreenRequired: Boolean((test as any)?.settings?.fullscreenOnly)
            })
          );
          dispatch(setSections(mappedSections));
          dispatch(
            setStudentInfo({
              name: authUser?.name || "Student",
              rollNumber: (authUser as any)?.rollNumber || "N/A",
              batch: "N/A"
            })
          );
          dispatch(setError(null));
          return;
        } catch (err: any) {
          if (cancelled) return;

          const shouldRetry = isRateLimitError(err) && attempt < maxRetries;
          if (shouldRetry) {
            await wait(1000 * Math.pow(2, attempt));
            continue;
          }

          if (isRateLimitError(err)) {
            dispatch(setError("Server is busy right now (429). Please wait a few seconds and try again."));
          } else {
            dispatch(setError(err?.message || "Unable to load exam"));
          }
          return;
        }
      }
    };

    loadExam().finally(() => {
      if (!cancelled) {
        dispatch(setLoading(false));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [authUser, dispatch, exam.testSubmitted, exam.testTimer.status, testId]);

  useEffect(() => {
    if (exam.testTimer.status !== "not-started") return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [exam.testTimer.status]);

  const startCountdown = useMemo(() => {
    if (!exam.testInfo) return "";
    const startTime = new Date(exam.testInfo.startDateTime).getTime();
    const diffSeconds = Math.max(0, Math.floor((startTime - now) / 1000));
    return formatCountdown(diffSeconds);
  }, [exam.testInfo, now]);

  const isStartEnabled = useMemo(() => {
    if (!exam.testInfo) return false;
    const startTime = new Date(exam.testInfo.startDateTime).getTime();
    return now >= startTime;
  }, [exam.testInfo, now]);

  const handleStart = async () => {
    if (!exam.testInfo || !testId) return;
    dispatch(setLoading(true));
    dispatch(setError(null));
    try {
      const attempt = await testsService.startAttempt(testId);
      dispatch(setAttemptId(attempt.id));
      dispatch(
        startExam({
          durationSeconds: attempt.totalDuration,
          startedAt: new Date().toISOString()
        })
      );
    } catch (err: any) {
      const message = String(err?.message || "");
      if (message.includes("ALREADY_SUBMITTED") || message.toLowerCase().includes("already submitted")) {
        dispatch(setError("Test already submitted"));
      } else {
        dispatch(setError(err?.message || "Unable to start exam"));
      }
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleSelectQuestion = (questionId: string) => {
    if (!testId) return;
    navigate(`/exam/${testId}/question/${questionId}`);
  };

  if (exam.isLoading) {
    return <Loader />;
  }

  if (exam.error && !showInlineEntryError) {
    return <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">{exam.error}</div>;
  }

  if (!exam.testInfo || !exam.studentInfo) {
    return <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Loading exam...</div>;
  }

  if (exam.testSubmitted) {
    return (
      <ExamResultScreen
        sections={exam.sections}
        answers={exam.answers}
        showMarksInstant={exam.testInfo.showMarksInstant}
      />
    );
  }

  if (exam.testTimer.status === "running") {
    return (
      <div className="max-w-[80%] mx-auto mt-10 ">
        <ExamSectionScreen
          sections={exam.sections}
          answers={exam.answers}
          submittedQuestions={exam.submittedQuestions}
          onSelectQuestion={handleSelectQuestion}
          onSubmitTest={() => setShowSubmit(true)}
        />
        <SubmitExamModal
          isOpen={showSubmit}
          onClose={() => setShowSubmit(false)}
          onConfirm={() => {
            const endedAt = new Date().toISOString();
            const startedAt = exam.testTimer.startedAt ? new Date(exam.testTimer.startedAt).getTime() : null;
            const totalTimeSpentSeconds = startedAt
              ? Math.max(0, Math.floor((new Date(endedAt).getTime() - startedAt) / 1000))
              : 0;

            if (exam.currentQuestionId) {
              dispatch(
                pauseQuestionAttempt({
                  questionId: exam.currentQuestionId,
                  timestamp: endedAt
                })
              );
            }

            dispatch(submitExam({ endedAt, totalTimeSpentSeconds }));
            examService.submitExamSummary({
              attemptId: exam.attemptId,
              testId: exam.testInfo?.id,
              totalTimeSpentSeconds,
              questionAttempts: exam.questionAttempts,
              answers: exam.answers,
              sections: exam.sections
            });
            setShowSubmit(false);
          }}
          sections={exam.sections}
          answers={exam.answers}
        />
      </div>
    );
  }

  return (
    <ExamStartScreen
      testInfo={exam.testInfo}
      studentInfo={exam.studentInfo}
      errorMessage={showInlineEntryError ? exam.error : null}
      isStartEnabled={isStartEnabled}
      startCountdownLabel={startCountdown}
      onStart={handleStart}
    />
  );
};
