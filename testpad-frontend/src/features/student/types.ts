/**
 * Student Feature Types
 */

export interface IAttemptAnswer {
  questionId: string;
  selectedAnswer?: string;
  markedForReview: boolean;
  timeSpent: number;
  isCorrect?: boolean;
}

export interface IAttempt {
  id: string;
  testId: string;
  studentId: string;
  status: 'in-progress' | 'submitted' | 'abandoned';
  answers: IAttemptAnswer[];
  startedAt: string;
  submittedAt?: string;
  totalMarks: number;
  marksObtained: number;
  percentage: number;
  rank?: number;
  percentile?: number;
}

export interface IScheduledTest {
  id: string;
  title: string;
  description?: string;
  startDateTime: string;
  endDateTime: string;
  duration: number;
  totalMarks: number;
  status: 'scheduled' | 'live' | 'closed';
  attempted: boolean;
  shortLink: string;
}

export interface IStudentState {
  scheduledTests: IScheduledTest[];
  attempts: IAttempt[];
  isLoading: boolean;
  error: string | null;
}
