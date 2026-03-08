/**
 * Tests Feature Types
 */

export type TestStep = 1 | 2 | 3 | 4;

export type VisibilityType = "all" | "specific";

export interface IQuestionLite {
  id: string;
  title: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  course?: string;
  marks: number;
}

export interface ITestSection {
  id: string;
  title: string;
  description?: string;
  duration: number;
  shuffleQuestions: boolean;
  questions: IQuestionLite[];
  poolCount?: number;
}

export interface ITest {
  id: string;
  title: string;
  description?: string;
  startDateTime: string;
  endDateTime: string;
  duration: number;
  sections: ITestSection[];
  allowedBatchIds: string[];
  visibilityType: VisibilityType;
  creatorId: string;
  totalMarks: number;
  totalAttempts: number;
  totalSubmitted: number;
  shortLink: string;
  settings: ITestSettings;
  createdAt: string;
  updatedAt: string;
  totalQuestions: number;
}

export interface ITestSettings {
  fullscreenOnly: boolean;
  shuffleOptions: boolean;
  negativeMarking: boolean;
  sectionalTimer: boolean;
  resumeAllowed: boolean;
  gracePeriodMinutes: number;
  autoSubmit: boolean;
  shuffleQuestions: boolean;
  showMarksInstant: boolean;
  maxFullscreenViolations: number;
  maxTabSwitchViolations: number;
}

export interface ITestsState {
  tests: ITest[];
  total: number;
  currentPage: number;
  pageSize: number;
  isLoading: boolean;
  error: string | null;
  filters: ITestFilters;
  currentStep: TestStep;
  draft: ITestDraft;
  attempt: ITestAttempt;
}

export interface ITestFilters {
  searchTerm?: string;
}

export interface ITestFormData {
  title: string;
  description?: string;
  startDateTime: string;
  endDateTime: string;
  duration: number;
  shortLink: string;
  visibilityType: VisibilityType;
  allowedBatchIds: string[];
  sections: ITestSection[];
  settings: ITestSettings;
}

export interface ITestDraft extends ITestFormData {}

export interface IAttemptOption {
  id: string;
  text: string;
}

export interface IAttemptQuestion {
  id: string;
  title: string;
  prompt: string;
  options: IAttemptOption[];
  marks: number;
}

export interface ITestAttempt {
  attemptId: string;
  testId: string;
  title: string;
  durationSeconds: number;
  remainingSeconds: number;
  questions: IAttemptQuestion[];
  currentIndex: number;
  visited: string[];
  markedForReview: string[];
  answers: Record<string, string | undefined>;
  status: "in-progress" | "submitted";
  lastSavedAt?: string;
}
