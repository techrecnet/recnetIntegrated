import { Outlet, useParams } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import {
  recordFullscreenExit,
  setSections,
  setTestDuration,
  setTestInfo,
  setTimerRemaining,
  submitExam
} from "../features/exam/slice";
import { ExamTopBar } from "../features/exam/components/ExamTopBar";
import { examService } from "../features/exam/services/exam.service";
import { testsService } from "../features/tests/services/tests.service";
import { socketService, type TestUpdatePayload } from "../services/socket.service";
import { useToast } from "../components/ui/Toast";
import { applyPoolSelection } from "../features/exam/utils/pool";

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

export const ExamLayout = () => {
  const { testId } = useParams();
  const dispatch = useAppDispatch();
  const {
    attemptId,
    testInfo,
    studentInfo,
    sections,
    currentSectionId,
    testTimer,
    testSubmitted,
    questionAttempts,
    answers
  } = useAppSelector((state) => state.exam);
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
  }, [addToast, dispatch, testId]);

  useEffect(() => {
    if (testTimer.status !== "running" || testSubmitted) return;
    if (!testTimer.startedAt || !testInfo?.durationMinutes) return;

    const startedAtMs = new Date(testTimer.startedAt).getTime();
    const totalSeconds = Math.max(0, Math.floor(testInfo.durationMinutes * 60));

    const updateRemaining = () => {
      const elapsed = Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000));
      const remaining = Math.max(0, totalSeconds - elapsed);
      dispatch(setTimerRemaining(remaining));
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
  }, [dispatch, testInfo?.durationMinutes, testSubmitted, testTimer.startedAt, testTimer.status]);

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
    const startedAt = testTimer.startedAt ? new Date(testTimer.startedAt).getTime() : null;
    const totalTimeSpentSeconds = startedAt
      ? Math.max(0, Math.floor((new Date(endedAt).getTime() - startedAt) / 1000))
      : 0;
    dispatch(submitExam({ endedAt, totalTimeSpentSeconds }));
    examService.submitExamSummary({
      attemptId,
      testId: testInfo?.id,
      totalTimeSpentSeconds,
      questionAttempts,
      answers,
      sections
    });
  }, [attemptId, dispatch, testInfo?.id, testTimer.startedAt, testTimer.status, testSubmitted, questionAttempts, answers, sections]);

  const sectionTitle = useMemo(() => {
    if (!currentSectionId) return "";
    return sections.find((section) => section.id === currentSectionId)?.title || "";
  }, [sections, currentSectionId]);

  const timeLabel = useMemo(() => {
    if (testTimer.status === "running") return formatTime(testTimer.remainingSeconds);
    if (testTimer.status === "ended") return "Ended";
    return "Not started";
  }, [testTimer]);

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 text-slate-900"
      style={{ fontFamily: '"Space Grotesk", sans-serif' }}
    >
      <style>{
        "@import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@500;700&family=Space+Grotesk:wght@400;500;600&display=swap');"
      }</style>
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-6 sm:px-6">
        <ExamTopBar
          testTitle={testInfo?.title || "Exam"}
          sectionTitle={sectionTitle}
          timeLabel={timeLabel}
          studentName={studentInfo?.name || "Student"}
          rollNumber={studentInfo?.rollNumber || "N/A"}
        />
        <main className="flex-1 py-6">
          <Outlet />
        </main>
        <footer className="mt-auto flex items-center justify-between rounded-2xl border border-slate-200 bg-white/70 px-4 py-3 text-xs text-slate-500 shadow-sm">
          <span>Exam mode active</span>
          <span>Do not refresh during the attempt</span>
        </footer>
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
