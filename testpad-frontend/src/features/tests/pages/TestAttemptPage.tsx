import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../app/hooks";
import {
  loadAttempt,
  setRemainingSeconds,
  setCurrentQuestionIndex,
  markVisited,
  selectAnswer,
  toggleMarkForReview,
  saveAttemptProgress,
  submitAttempt
} from "../slice";
import { testsService } from "../services/tests.service";
import { AttemptTopBar } from "../components/AttemptTopBar";
import { QuestionCard } from "../components/QuestionCard";
import { QuestionPalette } from "../components/QuestionPalette";
import { NavigationFooter } from "../components/NavigationFooter";
import { SubmitConfirmModal } from "../components/SubmitConfirmModal";

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

export const TestAttemptPage = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const attempt = useAppSelector((state) => state.tests.attempt);
  const [showSubmit, setShowSubmit] = useState(false);
  const [fullscreenWarning, setFullscreenWarning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!testId) return;
    setError(null);
    testsService
      .getAttempt(testId)
      .then((data) => {
        dispatch(loadAttempt(data));
        const firstId = data.questions[0]?.id;
        if (firstId) {
          dispatch(markVisited(firstId));
        }
      })
      .catch((err: any) => {
        setError(err?.message || "Unable to start test attempt.");
      });
  }, [dispatch, testId]);

  useEffect(() => {
    const tick = setInterval(() => {
      if (attempt.status !== "in-progress") return;
      if (attempt.remainingSeconds <= 0) return;
      dispatch(setRemainingSeconds(attempt.remainingSeconds - 1));
    }, 1000);

    return () => clearInterval(tick);
  }, [attempt.remainingSeconds, attempt.status, dispatch]);

  useEffect(() => {
    if (attempt.remainingSeconds === 0 && attempt.status === "in-progress") {
      handleSubmit();
    }
  }, [attempt.remainingSeconds, attempt.status]);

  useEffect(() => {
    const autosave = setInterval(() => {
      if (attempt.status !== "in-progress") return;
      if (!attempt.attemptId) return;
      testsService.saveAttemptAnswers(attempt.attemptId, attempt.answers).then(() => {
        dispatch(saveAttemptProgress(new Date().toISOString()));
      });
    }, 5000);

    return () => clearInterval(autosave);
  }, [attempt.answers, attempt.status, attempt.testId, dispatch]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    const handleFullscreenChange = () => {
      const isFull = Boolean(document.fullscreenElement);
      setFullscreenWarning(!isFull);
    };

    const request = async () => {
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        setFullscreenWarning(true);
      }
    };

    request();
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  const currentQuestion = attempt.questions[attempt.currentIndex];
  const selectedAnswer = currentQuestion ? attempt.answers[currentQuestion.id] : undefined;
  const isLowTime = attempt.remainingSeconds <= 300;

  const answeredCount = useMemo(
    () => attempt.questions.filter((q) => attempt.answers[q.id]).length,
    [attempt.answers, attempt.questions]
  );

  const markedCount = attempt.markedForReview.length;
  const unansweredCount = attempt.questions.length - answeredCount;

  const handleSelectOption = (optionId: string) => {
    if (!currentQuestion) return;
    dispatch(selectAnswer({ questionId: currentQuestion.id, optionId }));
    dispatch(markVisited(currentQuestion.id));
  };

  const handlePaletteJump = (index: number) => {
    dispatch(setCurrentQuestionIndex(index));
    const target = attempt.questions[index];
    if (target) dispatch(markVisited(target.id));
  };

  const handlePrev = () => {
    if (attempt.currentIndex === 0) return;
    handlePaletteJump(attempt.currentIndex - 1);
  };

  const handleNext = () => {
    if (attempt.currentIndex >= attempt.questions.length - 1) return;
    handlePaletteJump(attempt.currentIndex + 1);
  };

  const handleSubmit = () => {
    setShowSubmit(true);
  };

  const handleConfirmSubmit = async () => {
    if (attempt.attemptId) {
      await testsService.submitAttempt(attempt.attemptId);
    }
    dispatch(submitAttempt());
    setShowSubmit(false);
    navigate("/student/dashboard");
  };

  if (!currentQuestion) {
    if (error) {
      return (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      );
    }
    return (
      <div className="flex items-center justify-center py-20 text-sm text-text-secondary">
        Loading attempt...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AttemptTopBar
        title={attempt.title}
        timeLabel={formatTime(attempt.remainingSeconds)}
        isLowTime={isLowTime}
        onSubmit={handleSubmit}
      />

      {fullscreenWarning ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Please stay in fullscreen mode during the test.
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <QuestionCard
          question={currentQuestion}
          selectedOptionId={selectedAnswer}
          onSelect={handleSelectOption}
        />
        <QuestionPalette
          questions={attempt.questions}
          currentIndex={attempt.currentIndex}
          visited={attempt.visited}
          markedForReview={attempt.markedForReview}
          answers={attempt.answers}
          onSelect={handlePaletteJump}
        />
      </div>

      <NavigationFooter
        isFirst={attempt.currentIndex === 0}
        isLast={attempt.currentIndex === attempt.questions.length - 1}
        isMarked={attempt.markedForReview.includes(currentQuestion.id)}
        onPrev={handlePrev}
        onNext={handleNext}
        onToggleReview={() => {
          dispatch(toggleMarkForReview(currentQuestion.id));
          if (attempt.attemptId) {
            testsService.markForReview(attempt.attemptId, currentQuestion.id);
          }
        }}
      />

      <SubmitConfirmModal
        isOpen={showSubmit}
        answered={answeredCount}
        unanswered={unansweredCount}
        marked={markedCount}
        onClose={() => setShowSubmit(false)}
        onConfirm={handleConfirmSubmit}
      />
    </div>
  );
};
