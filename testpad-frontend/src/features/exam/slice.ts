/**
 * Exam slice - Redux Toolkit
 */

import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type {
  ExamState,
  ExamSection,
  ExamStudentInfo,
  ExamTestInfo,
  ExamQuestionOption,
  ExamQuestionAttemptState
} from "./types";

const initialState: ExamState = {
  testInfo: null,
  studentInfo: null,
  attemptId: null,
  sections: [],
  currentSectionId: null,
  currentQuestionId: null,
  answers: {},
  submittedQuestions: [],
  questionAttempts: {},
  fullscreenExitEvents: [],
  testTimer: {
    status: "not-started",
    remainingSeconds: 0
  },
  testSubmitted: false,
  isLoading: false,
  error: null
};

export const examSlice = createSlice({
  name: "exam",
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    resetExam: () => ({ ...initialState }),
    setTestInfo: (state, action: PayloadAction<ExamTestInfo>) => {
      state.testInfo = action.payload;
    },
    setTestDuration: (state, action: PayloadAction<number>) => {
      if (state.testInfo) {
        state.testInfo.durationMinutes = action.payload;
      }
    },
    setTimerRemaining: (state, action: PayloadAction<number>) => {
      if (state.testTimer.status !== "running") return;
      state.testTimer.remainingSeconds = Math.max(0, action.payload);
      if (state.testTimer.remainingSeconds <= 0) {
        state.testTimer.status = "ended";
        state.testTimer.remainingSeconds = 0;
      }
    },
    setStudentInfo: (state, action: PayloadAction<ExamStudentInfo>) => {
      state.studentInfo = action.payload;
    },
    setAttemptId: (state, action: PayloadAction<string | null>) => {
      state.attemptId = action.payload;
    },
    recordFullscreenExit: (state, action: PayloadAction<string>) => {
      state.fullscreenExitEvents = [...state.fullscreenExitEvents, action.payload];
    },
    setSections: (state, action: PayloadAction<ExamSection[]>) => {
      state.sections = action.payload;
      if (!state.currentSectionId && action.payload.length) {
        state.currentSectionId = action.payload[0].id;
      }
    },
    setCurrentSection: (state, action: PayloadAction<string | null>) => {
      state.currentSectionId = action.payload;
    },
    setCurrentQuestion: (state, action: PayloadAction<string | null>) => {
      state.currentQuestionId = action.payload;
    },
    selectAnswer: (state, action: PayloadAction<{ questionId: string; optionId: string }>) => {
      state.answers = {
        ...state.answers,
        [action.payload.questionId]: action.payload.optionId
      };
    },
    recordOptionSelection: (
      state,
      action: PayloadAction<{ questionId: string; optionId: string; timestamp: string }>
    ) => {
      const { questionId, optionId, timestamp } = action.payload;
      const existing = state.questionAttempts[questionId];
      if (existing?.submitted) return;
      const nextAttempt: ExamQuestionAttemptState = existing
        ? {
            ...existing,
            startTime: existing.startTime ?? timestamp
          }
        : {
            startTime: timestamp,
            accumulatedTimeSeconds: 0,
            attempts: [],
            submitted: false,
            totalTimeSpentSeconds: 0
          };

      nextAttempt.attempts = [...nextAttempt.attempts, { selectedOption: optionId, timestamp }];
      state.questionAttempts[questionId] = nextAttempt;
      state.answers = {
        ...state.answers,
        [questionId]: optionId
      };
    },
    startQuestionAttempt: (state, action: PayloadAction<{ questionId: string; timestamp: string }>) => {
      const { questionId, timestamp } = action.payload;
      const existing = state.questionAttempts[questionId];
      if (existing?.submitted) return;
      if (existing) {
        if (!existing.startTime) {
          existing.startTime = timestamp;
        }
        return;
      }
      state.questionAttempts[questionId] = {
        startTime: timestamp,
        accumulatedTimeSeconds: 0,
        attempts: [],
        submitted: false,
        totalTimeSpentSeconds: 0
      };
    },
    pauseQuestionAttempt: (state, action: PayloadAction<{ questionId: string; timestamp: string }>) => {
      const { questionId, timestamp } = action.payload;
      const existing = state.questionAttempts[questionId];
      if (!existing || !existing.startTime || existing.submitted) return;
      const startedAt = new Date(existing.startTime).getTime();
      const endedAt = new Date(timestamp).getTime();
      const diffSeconds = Math.max(0, Math.floor((endedAt - startedAt) / 1000));
      existing.accumulatedTimeSeconds += diffSeconds;
      existing.startTime = null;
    },
    finalizeQuestionAttempt: (
      state,
      action: PayloadAction<{ questionId: string; finalAnswer?: string; timestamp: string }>
    ) => {
      const { questionId, finalAnswer, timestamp } = action.payload;
      const existing = state.questionAttempts[questionId];
      const attempt: ExamQuestionAttemptState = existing
        ? { ...existing }
        : {
            startTime: null,
            accumulatedTimeSeconds: 0,
            attempts: [],
            submitted: false,
            totalTimeSpentSeconds: 0
          };

      if (attempt.startTime) {
        const startedAt = new Date(attempt.startTime).getTime();
        const endedAt = new Date(timestamp).getTime();
        const diffSeconds = Math.max(0, Math.floor((endedAt - startedAt) / 1000));
        attempt.accumulatedTimeSeconds += diffSeconds;
        attempt.startTime = null;
      }

      attempt.finalAnswer = finalAnswer;
      attempt.submitted = true;
      attempt.totalTimeSpentSeconds = attempt.accumulatedTimeSeconds;
      state.questionAttempts[questionId] = attempt;

      if (finalAnswer) {
        state.answers = { ...state.answers, [questionId]: finalAnswer as string };
      }

      if (!state.submittedQuestions.includes(questionId)) {
        state.submittedQuestions = [...state.submittedQuestions, questionId];
      }
    },
    markSubmittedQuestion: (state, action: PayloadAction<string>) => {
      if (!state.submittedQuestions.includes(action.payload)) {
        state.submittedQuestions = [...state.submittedQuestions, action.payload];
      }
    },
    startExam: (state, action: PayloadAction<{ durationSeconds: number; startedAt: string }>) => {
      state.testTimer = {
        status: "running",
        remainingSeconds: action.payload.durationSeconds,
        startedAt: action.payload.startedAt
      };
      state.testSubmitted = false;
    },
    tickTimer: (state) => {
      if (state.testTimer.status !== "running") return;
      if (state.testTimer.remainingSeconds <= 0) {
        state.testTimer.status = "ended";
        state.testTimer.remainingSeconds = 0;
        return;
      }
      state.testTimer.remainingSeconds -= 1;
      if (state.testTimer.remainingSeconds <= 0) {
        state.testTimer.remainingSeconds = 0;
        state.testTimer.status = "ended";
      }
    },
    submitExam: (
      state,
      action: PayloadAction<{ endedAt: string; totalTimeSpentSeconds: number }>
    ) => {
      state.testSubmitted = true;
      state.testTimer.status = "ended";
      state.testTimer.endedAt = action.payload.endedAt;
      state.testTimer.totalTimeSpentSeconds = action.payload.totalTimeSpentSeconds;
    },
    hydrateQuestion: (
      state,
      action: PayloadAction<{
        questionId: string;
        title?: string;
        content?: string;
        type?: string;
        marks?: number;
        options?: ExamQuestionOption[];
        codeTemplates?: Array<{
          language: string;
          headCode: string;
          bodyCode: string;
          tailCode: string;
        }>;
        webCodeTemplate?: {
          html: string;
          css: string;
          javascript: string;
        };
        evaluators?: Array<{
          description: string;
          evaluatorCode: string;
          marks: number;
        }>;
      }>
    ) => {
      state.sections = state.sections.map((section) => ({
        ...section,
        questions: section.questions.map((question) =>
          question.id === action.payload.questionId
            ? {
                ...question,
                title: action.payload.title ?? question.title,
                content: action.payload.content ?? question.content,
                type: action.payload.type ?? question.type,
                marks: action.payload.marks ?? question.marks,
                options: action.payload.options ?? question.options,
                codeTemplates: action.payload.codeTemplates ?? question.codeTemplates,
                webCodeTemplate: action.payload.webCodeTemplate ?? question.webCodeTemplate,
                evaluators: action.payload.evaluators ?? question.evaluators
              }
            : question
        )
      }));
    }
  }
});

export const {
  setLoading,
  setError,
  resetExam,
  setTestInfo,
  setTestDuration,
  setTimerRemaining,
  setStudentInfo,
  setAttemptId,
  recordFullscreenExit,
  setSections,
  setCurrentSection,
  setCurrentQuestion,
  selectAnswer,
  recordOptionSelection,
  startQuestionAttempt,
  pauseQuestionAttempt,
  finalizeQuestionAttempt,
  markSubmittedQuestion,
  startExam,
  tickTimer,
  submitExam,
  hydrateQuestion
} = examSlice.actions;

export default examSlice.reducer;
