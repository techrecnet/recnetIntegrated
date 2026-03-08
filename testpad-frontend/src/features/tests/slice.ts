/**
 * Tests Slice - Redux Toolkit
 */

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ITestsState, ITest, ITestFilters, ITestDraft, ITestSection, TestStep, ITestAttempt, IQuestionLite } from './types';

const defaultSettings = {
  fullscreenOnly: false,
  shuffleOptions: false,
  negativeMarking: false,
  sectionalTimer: false,
  resumeAllowed: true,
  gracePeriodMinutes: 5,
  autoSubmit: false,
  shuffleQuestions: false,
  showMarksInstant: false,
  maxFullscreenViolations: 3,
  maxTabSwitchViolations: 5,
};

const initialDraft: ITestDraft = {
  title: '',
  description: '',
  startDateTime: '',
  endDateTime: '',
  duration: 60,
  shortLink: '',
  visibilityType: 'all',
  allowedBatchIds: [],
  sections: [],
  settings: defaultSettings,
};

const initialAttempt: ITestAttempt = {
  attemptId: '',
  testId: '',
  title: '',
  durationSeconds: 0,
  remainingSeconds: 0,
  questions: [],
  currentIndex: 0,
  visited: [],
  markedForReview: [],
  answers: {},
  status: 'in-progress',
};

const initialState: ITestsState = {
  tests: [],
  total: 0,
  currentPage: 1,
  pageSize: 20,
  isLoading: false,
  error: null,
  filters: {},
  currentStep: 1,
  draft: initialDraft,
  attempt: initialAttempt,
};

export const testsSlice = createSlice({
  name: 'tests',
  initialState,
  reducers: {
    setTests: (state, action: PayloadAction<{ tests: ITest[]; total: number }>) => {
      state.tests = action.payload.tests;
      state.total = action.payload.total;
      state.error = null;
    },
    addTest: (state, action: PayloadAction<ITest>) => {
      state.tests.unshift(action.payload);
      state.total += 1;
    },
    updateTest: (state, action: PayloadAction<ITest>) => {
      const index = state.tests.findIndex((t) => t.id === action.payload.id);
      if (index !== -1) {
        state.tests[index] = action.payload;
      }
    },
    deleteTest: (state, action: PayloadAction<string>) => {
      state.tests = state.tests.filter((t) => t.id !== action.payload);
      state.total -= 1;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
    },
    setPage: (state, action: PayloadAction<number>) => {
      state.currentPage = action.payload;
    },
    setFilters: (state, action: PayloadAction<ITestFilters>) => {
      state.filters = action.payload;
      state.currentPage = 1;
    },
    setStep: (state, action: PayloadAction<TestStep>) => {
      state.currentStep = action.payload;
    },
    updateDraft: (state, action: PayloadAction<Partial<ITestDraft>>) => {
      state.draft = { ...state.draft, ...action.payload };
    },
    resetDraft: (state) => {
      state.draft = initialDraft;
      state.currentStep = 1;
    },
    addSection: (state, action: PayloadAction<ITestSection>) => {
      state.draft.sections = [...state.draft.sections, action.payload];
    },
    updateSection: (state, action: PayloadAction<ITestSection>) => {
      state.draft.sections = state.draft.sections.map((section) =>
        section.id === action.payload.id ? action.payload : section
      );
    },
    removeSection: (state, action: PayloadAction<string>) => {
      state.draft.sections = state.draft.sections.filter((section) => section.id !== action.payload);
    },
    moveSection: (state, action: PayloadAction<{ from: number; to: number }>) => {
      const { from, to } = action.payload;
      const sections = [...state.draft.sections];
      const [moved] = sections.splice(from, 1);
      sections.splice(to, 0, moved);
      state.draft.sections = sections;
    },
    setSectionQuestions: (state, action: PayloadAction<{ sectionId: string; questions: IQuestionLite[] }>) => {
      state.draft.sections = state.draft.sections.map((section) =>
        section.id === action.payload.sectionId
          ? { ...section, questions: action.payload.questions }
          : section
      );
    },
    loadAttempt: (state, action: PayloadAction<ITestAttempt>) => {
      state.attempt = action.payload;
    },
    setRemainingSeconds: (state, action: PayloadAction<number>) => {
      state.attempt.remainingSeconds = Math.max(0, action.payload);
    },
    setCurrentQuestionIndex: (state, action: PayloadAction<number>) => {
      state.attempt.currentIndex = action.payload;
    },
    markVisited: (state, action: PayloadAction<string>) => {
      if (!state.attempt.visited.includes(action.payload)) {
        state.attempt.visited = [...state.attempt.visited, action.payload];
      }
    },
    selectAnswer: (state, action: PayloadAction<{ questionId: string; optionId: string }>) => {
      state.attempt.answers = {
        ...state.attempt.answers,
        [action.payload.questionId]: action.payload.optionId,
      };
    },
    toggleMarkForReview: (state, action: PayloadAction<string>) => {
      const exists = state.attempt.markedForReview.includes(action.payload);
      state.attempt.markedForReview = exists
        ? state.attempt.markedForReview.filter((id) => id !== action.payload)
        : [...state.attempt.markedForReview, action.payload];
    },
    saveAttemptProgress: (state, action: PayloadAction<string>) => {
      state.attempt.lastSavedAt = action.payload;
    },
    submitAttempt: (state) => {
      state.attempt.status = 'submitted';
    },
    resetAttempt: (state) => {
      state.attempt = initialAttempt;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
});

export const {
  setTests,
  addTest,
  updateTest,
  deleteTest,
  setLoading,
  setError,
  setPage,
  setFilters,
  setStep,
  updateDraft,
  resetDraft,
  addSection,
  updateSection,
  removeSection,
  moveSection,
  setSectionQuestions,
  loadAttempt,
  setRemainingSeconds,
  setCurrentQuestionIndex,
  markVisited,
  selectAnswer,
  toggleMarkForReview,
  saveAttemptProgress,
  submitAttempt,
  resetAttempt,
  clearError,
} = testsSlice.actions;
export default testsSlice.reducer;
