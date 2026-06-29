import { Outlet, useParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import {
  hydrateQuestion,
  pauseQuestionAttempt,
  recordFullscreenExit,
  setSections,
  setTestDuration,
  setTestInfo,
  setTimerRemaining,
  submitExam
} from "../features/exam/slice";
import { examService } from "../features/exam/services/exam.service";
import { testsService } from "../features/tests/services/tests.service";
import { questionsService } from "../features/questions/services/questions.service";
import { socketService, type TestUpdatePayload } from "../services/socket.service";
import { useToast } from "../components/ui/Toast";
import { applyPoolSelection } from "../features/exam/utils/pool";

export const ExamLayout = () => {
  const { testId } = useParams();
  const dispatch = useAppDispatch();
  const {
    attemptId,
    testInfo,
    studentInfo,
    sections,
    currentSectionId,
    currentQuestionId,
    testTimer,
    testSubmitted,
    questionAttempts,
    answers
  } = useAppSelector((state) => state.exam);
  const warningToastShownRef = useRef<{ fiveMin: boolean; twoMin: boolean }>({ fiveMin: false, twoMin: false });
  const warningCycleKeyRef = useRef<string>("");
  const authUser = useAppSelector((state) => state.auth.user);
  const [fullscreenBlocked, setFullscreenBlocked] = useState(false);
  const { addToast } = useToast();
  const testTimerRef = useRef(testTimer);

  useEffect(() => {
    testTimerRef.current = testTimer;
  }, [testTimer]);


  useEffect(() => {
    if (!testId) return;
    socketService.connect();
    socketService.joinTest(testId);

    const handleUpdate = async (payload: TestUpdatePayload) => {
      if (!payload?.testId || payload.testId !== testId) return;

      if (payload.type === "duration-updated" && payload.durationMinutes) {
        dispatch(setTestDuration(payload.durationMinutes));

        const timer = testTimerRef.current;
        if (timer.status === "running" && timer.startedAt) {
          const elapsed = Math.max(0, Math.floor((Date.now() - new Date(timer.startedAt).getTime()) / 1000));
          const nextRemaining = Math.max(0, payload.durationMinutes * 60 - elapsed);
          dispatch(setTimerRemaining(nextRemaining));
        }

        addToast("Exam duration updated.", "info");
      }

      if (payload.type === "extra-time-granted") {
        if (payload.studentId) {
          if (!authUser?.id || payload.studentId !== authUser.id) return;
        }
        if (payload.attemptId && attemptId && payload.attemptId !== attemptId) return;

        const extraMinutes = Number(payload.extraMinutes ?? 0);
        const currentDurationMinutes = Number(testInfo?.durationMinutes ?? 0);
        const nextDurationSeconds = Number(payload.totalDurationSeconds ?? 0);
        const nextDurationMinutes = nextDurationSeconds > 0
          ? Math.ceil(nextDurationSeconds / 60)
          : Math.max(0, currentDurationMinutes + extraMinutes);

        if (nextDurationMinutes > 0) {
          dispatch(setTestDuration(nextDurationMinutes));
        }

        const timer = testTimerRef.current;
        if (timer.status === "running" && timer.startedAt) {
          const elapsed = Math.max(0, Math.floor((Date.now() - new Date(timer.startedAt).getTime()) / 1000));
          const baselineSeconds = nextDurationSeconds > 0 ? nextDurationSeconds : nextDurationMinutes * 60;
          const nextRemaining = Math.max(0, baselineSeconds - elapsed);
          dispatch(setTimerRemaining(nextRemaining));
        }

        addToast("Extra time granted. Timer updated.", "info");
      }

      if (payload.type === "questions-updated" && payload.questionId) {
        // A specific question's content was updated — re-hydrate it
        try {
          const q = await questionsService.getQuestionById(payload.questionId);
          if (q) {
            dispatch(hydrateQuestion({
              questionId: payload.questionId,
              title: q.title,
              content: q.content,
              type: q.type,
              marks: q.marks,
              options: (q.options ?? []).map((o) => ({ id: o.id ?? o.label, label: o.label, text: o.value, isCorrect: o.isCorrect })),
              codeTemplates: q.codeTemplates,
              webCodeTemplate: q.webCodeTemplate,
              evaluators: q.evaluators
            }));
          }
          addToast("A question has been updated by the admin.", "info");
        } catch {
          addToast("Unable to refresh question data.", "error");
        }
        return;
      }

      if (payload.type === "questions-updated" || payload.type === "security-updated") {
        try {
          const test = await testsService.getTestById(testId);
          if (!test) return;

          const mappedSections = (test.sections || []).map((section) => {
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
          dispatch(setSections(mappedSections));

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

          if (payload.type === "questions-updated") {
            addToast("Exam questions updated.", "info");
          } else {
            addToast("Exam security settings updated.", "info");
          }
        } catch {
          addToast("Unable to refresh exam data.", "error");
        }
      }
    };

    const unsubscribe = socketService.onTestUpdate(handleUpdate);

    return () => {
      unsubscribe?.();
      socketService.leaveTest(testId);
    };
  }, [addToast, attemptId, authUser?.id, dispatch, testId, testInfo?.durationMinutes]);

  useEffect(() => {
    if (testTimer.status !== "running" || testSubmitted) return;
    if (!testTimer.startedAt || !testInfo?.durationMinutes) return;

    const startedAtMs = new Date(testTimer.startedAt).getTime();
    const totalSeconds = Math.max(0, Math.floor(testInfo.durationMinutes * 60));
    const cycleKey = `${testTimer.startedAt}-${totalSeconds}`;
    if (warningCycleKeyRef.current !== cycleKey) {
      warningCycleKeyRef.current = cycleKey;
      warningToastShownRef.current = { fiveMin: false, twoMin: false };
    }

    const updateRemaining = () => {
      const elapsed = Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000));
      const remaining = Math.max(0, totalSeconds - elapsed);
      dispatch(setTimerRemaining(remaining));

      // Show low-time warning toasts (only once each)
      if (remaining <= 300 && !warningToastShownRef.current.fiveMin) {
        warningToastShownRef.current.fiveMin = true;
        addToast("5 minutes remaining - your test will be auto-submitted when time runs out.", "warning");
      }
      if (remaining <= 120 && !warningToastShownRef.current.twoMin) {
        warningToastShownRef.current.twoMin = true;
        addToast("2 minutes remaining - please review and submit soon.", "warning");
      }
    };

    updateRemaining();
    
    const tick = setInterval(updateRemaining, 1000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        updateRemaining();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(tick);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [addToast, dispatch, testInfo?.durationMinutes, testSubmitted, testTimer.startedAt, testTimer.status]);

  useEffect(() => {
    if (!testInfo?.fullscreenRequired) return;
    if (testTimer.status !== "running" || testSubmitted) return;

    const request = async () => {
      if (document.fullscreenElement) return;
      try {
        await document.documentElement.requestFullscreen();
        setFullscreenBlocked(false);
      } catch {
        setFullscreenBlocked(true);
      }
    };

    request();
  }, [testInfo, testTimer.status, testSubmitted]);

  useEffect(() => {
    if (!testInfo?.fullscreenRequired) return;

    const handleFullscreenChange = () => {
      const inFullscreen = Boolean(document.fullscreenElement);
      if (!inFullscreen && testTimer.status === "running" && !testSubmitted) {
        setFullscreenBlocked(true);
        dispatch(recordFullscreenExit(new Date().toISOString()));
      } else {
        setFullscreenBlocked(false);
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange as EventListener);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange as EventListener);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange as EventListener);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange as EventListener);
      document.removeEventListener("mozfullscreenchange", handleFullscreenChange as EventListener);
      document.removeEventListener("MSFullscreenChange", handleFullscreenChange as EventListener);
    };
  }, [dispatch, testInfo, testTimer.status, testSubmitted]);

  useEffect(() => {
    if (!fullscreenBlocked) return;
    if (document.fullscreenElement) {
      setFullscreenBlocked(false);
    }
  }, [fullscreenBlocked]);

  useEffect(() => {
    if (testTimer.status !== "ended" || testSubmitted) return;
    const endedAt = new Date().toISOString();

    // Pause the currently active question attempt before auto-submitting
    if (currentQuestionId) {
      dispatch(pauseQuestionAttempt({ questionId: currentQuestionId, timestamp: endedAt }));
    }

    const startedAt = testTimer.startedAt ? new Date(testTimer.startedAt).getTime() : null;
    const totalTimeSpentSeconds = startedAt
      ? Math.max(0, Math.floor((new Date(endedAt).getTime() - startedAt) / 1000))
      : 0;

    addToast("Time's up! Your exam has been auto-submitted.", "info");
    dispatch(submitExam({ endedAt, totalTimeSpentSeconds }));
    
    // Submit exam summary with error handling
    examService.submitExamSummary({
      attemptId,
      testId: testInfo?.id,
      totalTimeSpentSeconds,
      questionAttempts,
      answers,
      sections
    }).catch((error) => {
      console.error("Auto-submission failed:", error);
      addToast("Auto-submission encountered an error. Please contact support.", "error");
    });
  }, [addToast, attemptId, currentQuestionId, dispatch, testInfo?.id, testTimer.startedAt, testTimer.status, testSubmitted, questionAttempts, answers, sections]);

  return (
    <div
      className="h-screen max-h-screen overflow-hidden bg-gradient-to-br from-slate-50 via-white to-slate-100 text-slate-900"
      style={{ fontFamily: '"Space Grotesk", sans-serif' }}
    >
      <style>{
        "@import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@500;700&family=Space+Grotesk:wght@400;500;600&display=swap');"
      }</style>
      <div className="mx-auto flex h-screen max-h-screen w-full flex-col">
        <main className="flex-1 min-h-0 overflow-hidden">
          <Outlet />
        </main>
        {/* <footer className="mt-auto flex items-center justify-between rounded-2xl border border-slate-200 bg-white/70 px-4 py-3 text-xs text-slate-500 shadow-sm">
          <span>Exam mode active</span>
          <span>Do not refresh during the attempt</span>
        </footer> */}
      </div>

      {testInfo?.fullscreenRequired && fullscreenBlocked ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 px-6">
          <div className="max-w-md rounded-2xl border border-slate-700/50 bg-slate-950/80 p-6 text-center text-sm text-slate-100 shadow-xl">
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Fullscreen Required</div>
            <div className="mt-3 text-lg font-semibold">
              Please return to fullscreen mode to continue.
            </div>
            <p className="mt-2 text-xs text-slate-300">
              Exit fullscreen will pause access until fullscreen is restored.
            </p>
            <button
              type="button"
              onClick={async () => {
                try {
                  await document.documentElement.requestFullscreen();
                  setFullscreenBlocked(false);
                } catch {
                  setFullscreenBlocked(true);
                }
              }}
              className="mt-4 rounded-full border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-800"
            >
              Re-enter fullscreen
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};
