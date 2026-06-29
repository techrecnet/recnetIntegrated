/**
 * Exam feature types
 */

export type ExamTimerStatus = "not-started" | "running" | "ended";

export interface ExamQuestionOption {
  id: string;
  label: string;
  text: string;
  isCorrect?: boolean;
}

export interface ExamQuestion {
  id: string;
  title: string;
  content?: string;
  type?: string;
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
  marks: number;
}

export interface ExamSection {
  id: string;
  title: string;
  questions: ExamQuestion[];
  totalMarks: number;
}

export interface ExamTestInfo {
  id: string;
  title: string;
  description?: string;
  durationMinutes: number;
  startDateTime: string;
  totalMarks: number;
  showMarksInstant: boolean;
  fullscreenRequired: boolean;
}

export interface ExamStudentInfo {
  name: string;
  rollNumber?: string;
  batch?: string;
}

export interface ExamTimer {
  status: ExamTimerStatus;
  remainingSeconds: number;
  startedAt?: string;
  endedAt?: string;
  totalTimeSpentSeconds?: number;
}

export interface ExamQuestionAttemptLog {
  selectedOption: string;
  timestamp: string;
}

export interface ExamQuestionAttemptState {
  startTime?: string | null;
  accumulatedTimeSeconds: number;
  attempts: ExamQuestionAttemptLog[];
  finalAnswer?: string;
  submitted: boolean;
  totalTimeSpentSeconds: number;
}

export interface ExamState {
  testInfo: ExamTestInfo | null;
  studentInfo: ExamStudentInfo | null;
  attemptId: string | null;
  sections: ExamSection[];
  currentSectionId: string | null;
  currentQuestionId: string | null;
  answers: Record<string, string | undefined>;
  submittedQuestions: string[];
  questionAttempts: Record<string, ExamQuestionAttemptState>;
  fullscreenExitEvents: string[];
  testTimer: ExamTimer;
  testSubmitted: boolean;
  isLoading: boolean;
  error: string | null;
}
