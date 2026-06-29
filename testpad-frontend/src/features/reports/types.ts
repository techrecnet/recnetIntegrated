/**
 * Reports Feature Types
 */

export interface IReportStatistics {
  totalAttempts: number;
  avgScore: number;
  maxScore: number;
  minScore: number;
  successRate: number;
}

export interface ITopicPerformance {
  topic: string;
  attempts: number;
  correct: number;
  accuracy: number;
}

export interface IDifficultyPerformance {
  difficulty: 'easy' | 'medium' | 'hard';
  attempts: number;
  correct: number;
  accuracy: number;
}

export interface IReport {
  id: string;
  testId: string;
  testTitle: string;
  studentId?: string;
  studentName?: string;
  batchId?: string;
  batchName?: string;
  statistics: IReportStatistics;
  topicWisePerformance: ITopicPerformance[];
  difficultyWisePerformance: IDifficultyPerformance[];
  createdAt: string;
  updatedAt: string;
}

export interface ISectionPerformance {
  sectionId: string;
  sectionTitle: string;
  totalQuestions: number;
  attempted: number;
  correct: number;
  wrong: number;
  unattempted: number;
  scoreObtained: number;
  totalMarks: number;
  percentage: number;
  timeTakenSeconds: number;
}

export interface IQuestionAttemptStat {
  questionId: string;
  title: string;
  sectionId: string;
  sectionTitle: string;
  attempts: number;
  correct: number;
  wrong: number;
  unattempted: number;
}

export interface ITestReportSummary {
  testId: string;
  totalAttempts: number;
  submittedAttempts: number;
  totalMarks: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  averageTimeSeconds: number;
  sectionPerformance: ISectionPerformance[];
  questionStats: IQuestionAttemptStat[];
}

export interface IStudentTestReport {
  testId: string;
  studentId: string;
  totalMarks: number;
  scoreObtained: number;
  percentage: number;
  timeTakenSeconds: number;
  correct: number;
  wrong: number;
  unattempted: number;
  sectionPerformance: ISectionPerformance[];
  questionStats: IQuestionAttemptStat[];
}

export interface IStudentAttemptReport extends IStudentTestReport {
  attemptId: string;
  status: string;
  startedAt?: string;
  submittedAt?: string;
}

export interface IStudentTestSummary {
  testId: string;
  testTitle: string;
  scoreObtained: number;
  totalMarks: number;
  percentage: number;
  submittedAt?: string;
}

export interface IStudentDashboard {
  studentId: string;
  totalAttempts: number;
  submittedAttempts: number;
  averageScore: number;
  latestAttemptAt?: string;
  tests: IStudentTestSummary[];
}

export interface IAdminDashboardSummary {
  totalUsers: number;
  totalStudents: number;
  totalMentors: number;
  totalTests: number;
  totalQuestions: number;
  activeTests: number;
  upcomingTests: number;
}

export interface IAdminDashboardTest {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  totalAttempts: number;
}

export interface IAdminDashboardUpcomingTest {
  id: string;
  title: string;
  startTime: string;
  assignedStudentsCount: number;
}

export interface IAdminDashboardActivity {
  type: string;
  description: string;
  timestamp: string;
}

export interface IMonthlyCountStat {
  month: string;
  count: number;
}

export interface IMonthlyAverageStat {
  month: string;
  value: number;
}

export interface IAdminDashboardMonthlyStats {
  testsPerMonth: IMonthlyCountStat[];
  attemptsTrend: IMonthlyCountStat[];
  averageScoreTrend: IMonthlyAverageStat[];
}

export interface IAdminDashboard {
  summary: IAdminDashboardSummary;
  activeTests: IAdminDashboardTest[];
  upcomingTests: IAdminDashboardUpcomingTest[];
  recentActivities: IAdminDashboardActivity[];
  monthlyStats: IAdminDashboardMonthlyStats;
}

export interface ILiveTestStats {
  totalAssigned: number;
  activeNow: number;
  completed: number;
  suspicious: number;
  avgTimeSeconds: number;
}

export interface ILiveStudentStatus {
  attemptId: string;
  studentId: string;
  name: string;
  rollNumber?: string;
  status: "IN_PROGRESS" | "SUBMITTED" | "ABANDONED" | string;
  currentSection?: string;
  currentQuestion?: string;
  timeSpentSeconds: number;
  attempted: number;
  fullscreenStatus: string;
  tabSwitchCount: number;
  lastActivity?: string;
  isSuspicious: boolean;
}

export interface ILiveSuspiciousEntry {
  studentId: string;
  name: string;
  reason: string;
  lastActivity?: string;
}

export interface ILiveTestMonitor {
  stats: ILiveTestStats;
  students: ILiveStudentStatus[];
  suspiciousStudents: ILiveSuspiciousEntry[];
}

export interface ITestAttemptSummary {
  attemptId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  status: string;
  scoreObtained: number;
  totalMarks: number;
  percentage: number;
  timeTakenSeconds: number;
  startedAt?: string;
  submittedAt?: string;
}

export interface IReportsState {
  reports: IReport[];
  total: number;
  currentPage: number;
  pageSize: number;
  isLoading: boolean;
  error: string | null;
  filters: IReportFilters;
}

export interface IReportFilters {
  testId?: string;
  studentId?: string;
  batchId?: string;
  dateRange?: { from: string; to: string };
}
