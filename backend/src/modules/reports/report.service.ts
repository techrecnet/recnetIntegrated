import { Types } from 'mongoose';
import { Attempt } from '../../db/models/testpad/Attempt.js';
import { Batch } from '../../db/models/lms/Batch.js';
import { Question } from '../../db/models/testpad/Question.js';
import { Test } from '../../db/models/testpad/Test.js';
import { User } from '../../db/models/lms/User.js';

export interface SectionPerformance {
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

export interface QuestionAttemptStat {
  questionId: string;
  title: string;
  sectionId: string;
  sectionTitle: string;
  attempts: number;
  correct: number;
  wrong: number;
  unattempted: number;
}

export interface TestReportSummary {
  testId: string;
  totalAttempts: number;
  submittedAttempts: number;
  totalMarks: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  averageTimeSeconds: number;
  sectionPerformance: SectionPerformance[];
  questionStats: QuestionAttemptStat[];
}

export interface StudentTestReport {
  testId: string;
  studentId: string;
  totalMarks: number;
  scoreObtained: number;
  percentage: number;
  timeTakenSeconds: number;
  correct: number;
  wrong: number;
  unattempted: number;
  sectionPerformance: SectionPerformance[];
  questionStats: QuestionAttemptStat[];
}

export interface StudentAttemptReport extends StudentTestReport {
  attemptId: string;
  status: string;
  startedAt?: Date;
  submittedAt?: Date;
}

export interface StudentTestSummary {
  testId: string;
  testTitle: string;
  scoreObtained: number;
  totalMarks: number;
  percentage: number;
  submittedAt?: string;
}

export interface StudentDashboard {
  studentId: string;
  totalAttempts: number;
  submittedAttempts: number;
  averageScore: number;
  latestAttemptAt?: string;
  tests: StudentTestSummary[];
}

export interface AdminDashboardSummary {
  totalUsers: number;
  totalStudents: number;
  totalMentors: number;
  totalTests: number;
  activeTests: number;
  upcomingTests: number;
}

export interface AdminDashboardTest {
  id: string;
  title: string;
  startTime: Date;
  endTime: Date;
  totalAttempts: number;
}

export interface AdminDashboardUpcomingTest {
  id: string;
  title: string;
  startTime: Date;
  assignedStudentsCount: number;
}

export interface AdminDashboardActivity {
  type: string;
  description: string;
  timestamp: Date;
}

export interface MonthlyCountStat {
  month: string;
  count: number;
}

export interface MonthlyAverageStat {
  month: string;
  value: number;
}

export interface AdminDashboardMonthlyStats {
  testsPerMonth: MonthlyCountStat[];
  attemptsTrend: MonthlyCountStat[];
  averageScoreTrend: MonthlyAverageStat[];
}

export interface AdminDashboard {
  summary: AdminDashboardSummary;
  activeTests: AdminDashboardTest[];
  upcomingTests: AdminDashboardUpcomingTest[];
  recentActivities: AdminDashboardActivity[];
  monthlyStats: AdminDashboardMonthlyStats;
}

export interface LiveTestStats {
  totalAssigned: number;
  activeNow: number;
  completed: number;
  suspicious: number;
  avgTimeSeconds: number;
}

export interface LiveStudentStatus {
  attemptId: string;
  studentId: string;
  name: string;
  rollNumber?: string;
  status: string;
  currentSection?: string;
  currentQuestion?: string;
  timeSpentSeconds: number;
  attempted: number;
  fullscreenStatus: string;
  tabSwitchCount: number;
  lastActivity?: Date;
  isSuspicious: boolean;
}

export interface LiveSuspiciousEntry {
  studentId: string;
  name: string;
  reason: string;
  lastActivity?: Date;
}

export interface LiveTestMonitor {
  stats: LiveTestStats;
  students: LiveStudentStatus[];
  suspiciousStudents: LiveSuspiciousEntry[];
}

export interface TestAttemptSummary {
  attemptId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  status: string;
  scoreObtained: number;
  totalMarks: number;
  percentage: number;
  timeTakenSeconds: number;
  startedAt?: Date;
  submittedAt?: Date;
}

interface QuestionMeta {
  id: string;
  title: string;
  marks: number;
  correctAnswers: string[];
  sectionId: string;
  sectionTitle: string;
}

const buildQuestionMeta = (test: any) => {
  const questions: QuestionMeta[] = [];
  (test.sections || []).forEach((section: any) => {
    (section.questions || []).forEach((question: any) => {
      questions.push({
        id: question.id ?? question._id?.toString(),
        title: question.title,
        marks: Number(question.marks || 0),
        correctAnswers: Array.isArray(question.correctAnswers) ? question.correctAnswers : [],
        sectionId: section.id ?? section._id?.toString(),
        sectionTitle: section.title
      });
    });
  });
  const questionMap = new Map<string, QuestionMeta>();
  questions.forEach((q) => questionMap.set(q.id, q));
  return { questions, questionMap };
};

const buildSectionTotals = (test: any) => {
  const sectionTotals = new Map<string, { title: string; totalMarks: number; totalQuestions: number }>();
  (test.sections || []).forEach((section: any) => {
    const totalMarks = (section.questions || []).reduce((sum: number, question: any) => sum + (question.marks || 0), 0);
    const totalQuestions = Array.isArray(section.questions) ? section.questions.length : 0;
    sectionTotals.set(section.id ?? section._id?.toString(), {
      title: section.title,
      totalMarks,
      totalQuestions
    });
  });
  return sectionTotals;
};

const computeAttemptStats = (attempt: any, questionMap: Map<string, QuestionMeta>) => {
  const answers = Array.isArray(attempt.answers) ? attempt.answers : [];
  const answerMap = new Map<string, any>();
  answers.forEach((answer: any) => {
    answerMap.set(answer.questionId?.toString(), answer);
  });

  let scoreObtained = 0;
  let correct = 0;
  let wrong = 0;
  let attempted = 0;

  questionMap.forEach((meta) => {
    const answer = answerMap.get(meta.id);
    if (!answer || !answer.selectedAnswer) return;
    attempted += 1;
    const isCorrect = meta.correctAnswers.includes(answer.selectedAnswer);
    if (isCorrect) {
      correct += 1;
      scoreObtained += meta.marks;
    } else {
      wrong += 1;
    }
  });

  const totalQuestions = questionMap.size;
  const unattempted = Math.max(0, totalQuestions - attempted);

  return { scoreObtained, correct, wrong, attempted, unattempted };
};

const getAttemptTimeTakenSeconds = (attempt: any) => {
  if (!attempt?.startedAt) return 0;

  const startTime = new Date(attempt.startedAt);
  const endTime = attempt.submittedAt ? new Date(attempt.submittedAt) : new Date();
  const diffMs = Math.max(0, endTime.getTime() - startTime.getTime());
  return Math.floor(diffMs / 1000);
};

const buildStudentAttemptReport = (
  test: any,
  attempt: any,
  questionMap: Map<string, QuestionMeta>,
  sectionTotals: Map<string, { title: string; totalMarks: number; totalQuestions: number }>
): StudentAttemptReport => {
  const questionStats = new Map<string, QuestionAttemptStat>();
  questionMap.forEach((meta) => {
    questionStats.set(meta.id, {
      questionId: meta.id,
      title: meta.title,
      sectionId: meta.sectionId,
      sectionTitle: meta.sectionTitle,
      attempts: 0,
      correct: 0,
      wrong: 0,
      unattempted: 0
    });
  });

  const sectionPerformance = new Map<string, SectionPerformance>();
  sectionTotals.forEach((value, sectionId) => {
    sectionPerformance.set(sectionId, {
      sectionId,
      sectionTitle: value.title,
      totalQuestions: value.totalQuestions,
      attempted: 0,
      correct: 0,
      wrong: 0,
      unattempted: 0,
      scoreObtained: 0,
      totalMarks: value.totalMarks,
      percentage: 0,
      timeTakenSeconds: 0
    });
  });

  let scoreObtained = 0;
  let correct = 0;
  let wrong = 0;
  let attempted = 0;

  questionMap.forEach((meta) => {
    const answer = (attempt.answers || []).find((item: any) => item.questionId?.toString() === meta.id);
    const stat = questionStats.get(meta.id);
    if (!stat) return;
    if (!answer || !answer.selectedAnswer) return;
    stat.attempts = 1;
    attempted += 1;
    const isCorrect = meta.correctAnswers.includes(answer.selectedAnswer);
    if (isCorrect) {
      stat.correct = 1;
      correct += 1;
      scoreObtained += meta.marks;
    } else {
      stat.wrong = 1;
      wrong += 1;
    }

    const sectionStat = sectionPerformance.get(meta.sectionId);
    if (!sectionStat) return;
    sectionStat.attempted += 1;
    if (isCorrect) {
      sectionStat.correct += 1;
      sectionStat.scoreObtained += meta.marks;
    } else {
      sectionStat.wrong += 1;
    }
  });

  questionStats.forEach((stat) => {
    stat.unattempted = stat.attempts ? 0 : 1;
  });

  sectionPerformance.forEach((stat) => {
    stat.unattempted = Math.max(0, stat.totalQuestions - stat.attempted);
    stat.percentage = stat.totalMarks > 0 ? Number(((stat.scoreObtained / stat.totalMarks) * 100).toFixed(2)) : 0;
  });

  const totalQuestions = questionMap.size;
  const unattempted = Math.max(0, totalQuestions - attempted);
  const percentage = test.totalMarks ? Number(((scoreObtained / test.totalMarks) * 100).toFixed(2)) : 0;

  return {
    attemptId: attempt._id?.toString() ?? '',
    testId: test._id?.toString() ?? '',
    studentId: attempt.studentId?.toString() ?? '',
    status: toAttemptStatusEnum(attempt.status),
    startedAt: attempt.startedAt || undefined,
    submittedAt: attempt.submittedAt || undefined,
    totalMarks: Number(test.totalMarks || 0),
    scoreObtained,
    percentage,
    timeTakenSeconds: getAttemptTimeTakenSeconds(attempt),
    correct,
    wrong,
    unattempted,
    sectionPerformance: Array.from(sectionPerformance.values()),
    questionStats: Array.from(questionStats.values())
  };
};

const toAttemptStatusEnum = (status: unknown): string => {
  if (typeof status !== 'string') return 'IN_PROGRESS';
  return status.toUpperCase().replace('-', '_');
};

const buildMonthBuckets = (monthsBack: number, now: Date) => {
  const buckets: Array<{ year: number; month: number; key: string }> = [];
  const start = new Date(now.getFullYear(), now.getMonth() - (monthsBack - 1), 1);
  for (let i = 0; i < monthsBack; i += 1) {
    const date = new Date(start.getFullYear(), start.getMonth() + i, 1);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const key = `${year}-${String(month).padStart(2, '0')}`;
    buckets.push({ year, month, key });
  }
  return buckets;
};

const normalizeMonthlyCounts = (
  buckets: Array<{ year: number; month: number; key: string }>,
  results: Array<{ _id: { year: number; month: number }; count: number }>
) => {
  const map = new Map<string, number>();
  results.forEach((entry) => {
    const key = `${entry._id.year}-${String(entry._id.month).padStart(2, '0')}`;
    map.set(key, entry.count);
  });
  return buckets.map((bucket) => ({
    month: bucket.key,
    count: map.get(bucket.key) ?? 0
  }));
};

const normalizeMonthlyAverage = (
  buckets: Array<{ year: number; month: number; key: string }>,
  results: Array<{ _id: { year: number; month: number }; value: number }>
) => {
  const map = new Map<string, number>();
  results.forEach((entry) => {
    const key = `${entry._id.year}-${String(entry._id.month).padStart(2, '0')}`;
    map.set(key, Number(entry.value.toFixed(2)));
  });
  return buckets.map((bucket) => ({
    month: bucket.key,
    value: map.get(bucket.key) ?? 0
  }));
};

export const reportService = {
  async getTestReport(testId: string): Promise<TestReportSummary> {
    const test = await Test.findById(testId).populate('sections.questions').lean();
    if (!test) throw new Error('Test not found');

    const { questionMap } = buildQuestionMeta(test);
    const sectionTotals = buildSectionTotals(test);

    const attempts = await Attempt.find({ testId: new Types.ObjectId(testId), status: 'submitted', isDeleted: false }).lean();
    const totalAttempts = attempts.length;

    const questionStats = new Map<string, QuestionAttemptStat>();
    questionMap.forEach((meta) => {
      questionStats.set(meta.id, {
        questionId: meta.id,
        title: meta.title,
        sectionId: meta.sectionId,
        sectionTitle: meta.sectionTitle,
        attempts: 0,
        correct: 0,
        wrong: 0,
        unattempted: 0
      });
    });

    const sectionPerformance = new Map<string, SectionPerformance>();
    sectionTotals.forEach((value, sectionId) => {
      sectionPerformance.set(sectionId, {
        sectionId,
        sectionTitle: value.title,
        totalQuestions: value.totalQuestions,
        attempted: 0,
        correct: 0,
        wrong: 0,
        unattempted: 0,
        scoreObtained: 0,
        totalMarks: value.totalMarks,
        percentage: 0,
        timeTakenSeconds: 0
      });
    });

    let totalScore = 0;
    let highestScore = 0;
    let lowestScore = 0;
    let totalTimeSeconds = 0;

    attempts.forEach((attempt, index) => {
      const stats = computeAttemptStats(attempt, questionMap);
      totalScore += stats.scoreObtained;
      highestScore = index === 0 ? stats.scoreObtained : Math.max(highestScore, stats.scoreObtained);
      lowestScore = index === 0 ? stats.scoreObtained : Math.min(lowestScore, stats.scoreObtained);

      if (attempt.startedAt && attempt.submittedAt) {
        const timeSeconds = Math.max(0, Math.floor((new Date(attempt.submittedAt).getTime() - new Date(attempt.startedAt).getTime()) / 1000));
        totalTimeSeconds += timeSeconds;
      }

      questionMap.forEach((meta) => {
        const answer = (attempt.answers || []).find((item: any) => item.questionId?.toString() === meta.id);
        const stat = questionStats.get(meta.id);
        if (!stat) return;
        if (!answer || !answer.selectedAnswer) return;
        stat.attempts += 1;
        const isCorrect = meta.correctAnswers.includes(answer.selectedAnswer);
        if (isCorrect) {
          stat.correct += 1;
        } else {
          stat.wrong += 1;
        }

        const sectionStat = sectionPerformance.get(meta.sectionId);
        if (!sectionStat) return;
        sectionStat.attempted += 1;
        if (isCorrect) {
          sectionStat.correct += 1;
          sectionStat.scoreObtained += meta.marks;
        } else {
          sectionStat.wrong += 1;
        }
      });
    });

    questionStats.forEach((stat) => {
      stat.unattempted = Math.max(0, totalAttempts - stat.attempts);
    });

    sectionPerformance.forEach((stat) => {
      const totalAttemptsMarks = totalAttempts > 0 ? stat.totalMarks * totalAttempts : 0;
      stat.unattempted = Math.max(0, stat.totalQuestions * totalAttempts - stat.attempted);
      stat.percentage = totalAttemptsMarks > 0 ? Number(((stat.scoreObtained / totalAttemptsMarks) * 100).toFixed(2)) : 0;
    });

    return {
      testId,
      totalAttempts,
      submittedAttempts: totalAttempts,
      totalMarks: Number(test.totalMarks || 0),
      averageScore: totalAttempts > 0 ? Number((totalScore / totalAttempts).toFixed(2)) : 0,
      highestScore: totalAttempts > 0 ? highestScore : 0,
      lowestScore: totalAttempts > 0 ? lowestScore : 0,
      averageTimeSeconds: totalAttempts > 0 ? Math.floor(totalTimeSeconds / totalAttempts) : 0,
      sectionPerformance: Array.from(sectionPerformance.values()),
      questionStats: Array.from(questionStats.values())
    };
  },

  async getStudentTestReport(testId: string, studentId: string): Promise<StudentTestReport> {
    const reports = await this.getStudentAttemptReports(testId, studentId);
    if (reports.length === 0) {
      throw new Error('No submitted attempt found for this student');
    }

    const [latest] = reports;
    return {
      testId: latest.testId,
      studentId: latest.studentId,
      totalMarks: latest.totalMarks,
      scoreObtained: latest.scoreObtained,
      percentage: latest.percentage,
      timeTakenSeconds: latest.timeTakenSeconds,
      correct: latest.correct,
      wrong: latest.wrong,
      unattempted: latest.unattempted,
      sectionPerformance: latest.sectionPerformance,
      questionStats: latest.questionStats
    };
  },

  async getStudentAttemptReports(testId: string, studentId: string): Promise<StudentAttemptReport[]> {
    const test = await Test.findById(testId).populate('sections.questions').lean();
    if (!test) throw new Error('Test not found');

    const attempts = await Attempt.find({
      testId: new Types.ObjectId(testId),
      studentId: new Types.ObjectId(studentId),
      status: 'submitted',
      isDeleted: false
    }).sort({ submittedAt: -1, startedAt: -1 }).lean();

    if (!attempts.length) {
      return [];
    }

    const { questionMap } = buildQuestionMeta(test);
    const sectionTotals = buildSectionTotals(test);

    return attempts.map((attempt) => buildStudentAttemptReport(test, attempt, questionMap, sectionTotals));
  },

  async getStudentDashboard(studentId: string): Promise<StudentDashboard> {
    const attempts = await Attempt.find({
      studentId: new Types.ObjectId(studentId),
      status: 'submitted',
      isDeleted: false
    }).lean();

    const testIds = Array.from(new Set(attempts.map((attempt) => attempt.testId?.toString()).filter(Boolean)));
    const testsList = await Test.find({ _id: { $in: testIds } }).populate('sections.questions').lean();
    const testMap = new Map<string, any>();
    testsList.forEach((test) => {
      testMap.set(test._id?.toString(), test);
    });

    const totalAttempts = attempts.length;
    const submittedAttempts = totalAttempts;

    let totalScore = 0;
    let latestAttemptAt: string | undefined;

    const tests: StudentTestSummary[] = [];

    for (const attempt of attempts) {
      const test = testMap.get(attempt.testId?.toString());
      if (!test) continue;

      const { questionMap } = buildQuestionMeta(test);
      const stats = computeAttemptStats(attempt, questionMap);

      const totalMarks = Number(test.totalMarks || 0);
      const scoreObtained = stats.scoreObtained;
      totalScore += scoreObtained;

      const submittedAt = attempt.submittedAt ? new Date(attempt.submittedAt).toISOString() : undefined;
      if (!latestAttemptAt || (submittedAt && submittedAt > latestAttemptAt)) {
        latestAttemptAt = submittedAt;
      }

      const percentage = totalMarks > 0 ? Number(((scoreObtained / totalMarks) * 100).toFixed(2)) : 0;

      tests.push({
        testId: test.id ?? test._id?.toString() ?? '',
        testTitle: test.title || 'Test',
        scoreObtained,
        totalMarks,
        percentage,
        submittedAt
      });
    }

    const averageScore = totalAttempts > 0 ? Number((totalScore / totalAttempts).toFixed(2)) : 0;

    return {
      studentId,
      totalAttempts,
      submittedAttempts,
      averageScore,
      latestAttemptAt,
      tests
    };
  },

  async getTestAttempts(testId: string): Promise<TestAttemptSummary[]> {
    const test = await Test.findById(testId).populate('sections.questions').lean();
    if (!test) throw new Error('Test not found');

    const { questionMap } = buildQuestionMeta(test);
    const totalMarks = Number(test.totalMarks || 0);

    const attempts = await Attempt.find({ testId: new Types.ObjectId(testId), isDeleted: false }).lean();
    const studentIds = Array.from(new Set(attempts.map((attempt) => attempt.studentId?.toString()).filter(Boolean)));

    const students = await User.find({ _id: { $in: studentIds } }).select('firstName lastName email').lean();
    const studentMap = new Map<string, any>();
    students.forEach((student) => studentMap.set(student._id?.toString(), student));

    return attempts.map((attempt) => {
      const stats = computeAttemptStats(attempt, questionMap);
      const percentage = totalMarks > 0 ? Number(((stats.scoreObtained / totalMarks) * 100).toFixed(2)) : 0;
      const student = studentMap.get(attempt.studentId?.toString());
      const studentName = student
        ? [student.firstName, student.lastName].filter(Boolean).join(' ')
        : '';

      return {
        attemptId: attempt._id?.toString() ?? '',
        studentId: attempt.studentId?.toString() ?? '',
        studentName,
        studentEmail: student?.email || '',
        status: toAttemptStatusEnum(attempt.status),
        scoreObtained: stats.scoreObtained,
        totalMarks,
        percentage,
        timeTakenSeconds: getAttemptTimeTakenSeconds(attempt),
        startedAt: attempt.startedAt || undefined,
        submittedAt: attempt.submittedAt || undefined
      };
    });
  },

  async getAdminDashboard(): Promise<AdminDashboard> {
    const now = new Date();
    const monthsBack = 12;
    const monthStart = new Date(now.getFullYear(), now.getMonth() - (monthsBack - 1), 1);

    const [
      totalUsers,
      totalStudents,
      totalMentors,
      totalTests,
      activeTestsCount,
      upcomingTestsCount
    ] = await Promise.all([
      User.countDocuments({ isDeleted: false }),
      User.countDocuments({ isDeleted: false, role: 'student' }),
      User.countDocuments({ isDeleted: false, role: 'mentor' }),
      Test.countDocuments({ isDeleted: false }),
      Test.countDocuments({
        isDeleted: false,
        isPublished: true,
        startDateTime: { $lte: now },
        endDateTime: { $gte: now }
      }),
      Test.countDocuments({
        isDeleted: false,
        isPublished: true,
        startDateTime: { $gt: now }
      })
    ]);

    const activeTestsRaw = await Test.aggregate([
      {
        $match: {
          isDeleted: false,
          isPublished: true,
          startDateTime: { $lte: now },
          endDateTime: { $gte: now }
        }
      },
      {
        $lookup: {
          from: Attempt.collection.name,
          let: { testId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$testId', '$$testId'] },
                    { $eq: ['$isDeleted', false] }
                  ]
                }
              }
            },
            { $count: 'count' }
          ],
          as: 'attempts'
        }
      },
      {
        $addFields: {
          totalAttempts: { $ifNull: [{ $arrayElemAt: ['$attempts.count', 0] }, 0] }
        }
      },
      {
        $project: {
          title: 1,
          startDateTime: 1,
          endDateTime: 1,
          totalAttempts: 1
        }
      },
      { $sort: { startDateTime: 1 } }
    ]);

    const upcomingTestsRaw = await Test.find({
      isDeleted: false,
      isPublished: true,
      startDateTime: { $gt: now }
    }).select('title startDateTime allowedBatchIds').lean();

    const batchIds = Array.from(
      new Set(
        upcomingTestsRaw
          .flatMap((test: any) => (Array.isArray(test.allowedBatchIds) ? test.allowedBatchIds : []))
          .map((id: any) => id?.toString())
          .filter(Boolean)
      )
    );

    const batches = batchIds.length
      ? await Batch.find({ _id: { $in: batchIds }, isDeleted: false }).select('studentIds').lean()
      : [];

    const batchCounts = new Map<string, number>();
    batches.forEach((batch: any) => {
      batchCounts.set(batch._id?.toString(), Array.isArray(batch.studentIds) ? batch.studentIds.length : 0);
    });

    const activeTests: AdminDashboardTest[] = activeTestsRaw.map((test: any) => ({
      id: test._id?.toString() ?? '',
      title: test.title,
      startTime: test.startDateTime,
      endTime: test.endDateTime,
      totalAttempts: test.totalAttempts || 0
    }));

    const upcomingTests: AdminDashboardUpcomingTest[] = upcomingTestsRaw.map((test: any) => {
      const allowedBatchIds = Array.isArray(test.allowedBatchIds) ? test.allowedBatchIds : [];
      const assignedStudentsCount = allowedBatchIds.length
        ? allowedBatchIds.reduce((sum: number, batchId: any) => {
            const count = batchCounts.get(batchId?.toString()) || 0;
            return sum + count;
          }, 0)
        : totalStudents;

      return {
        id: test._id?.toString() ?? '',
        title: test.title,
        startTime: test.startDateTime,
        assignedStudentsCount
      };
    });

    const recentAttempts = await Attempt.find({ isDeleted: false, status: 'submitted' })
      .sort({ submittedAt: -1 })
      .limit(10)
      .select('testId studentId submittedAt createdAt')
      .lean();

    const recentTests = await Test.find({ isDeleted: false })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title createdAt')
      .lean();

    const attemptStudentIds = Array.from(
      new Set(recentAttempts.map((attempt) => attempt.studentId?.toString()).filter(Boolean))
    );
    const attemptTestIds = Array.from(
      new Set(recentAttempts.map((attempt) => attempt.testId?.toString()).filter(Boolean))
    );

    const [students, tests] = await Promise.all([
      attemptStudentIds.length
        ? User.find({ _id: { $in: attemptStudentIds } }).select('firstName lastName').lean()
        : [],
      attemptTestIds.length
        ? Test.find({ _id: { $in: attemptTestIds } }).select('title').lean()
        : []
    ]);

    const studentMap = new Map<string, string>();
    students.forEach((student: any) => {
      const name = [student.firstName, student.lastName].filter(Boolean).join(' ');
      studentMap.set(student._id?.toString(), name || 'Student');
    });

    const testMap = new Map<string, string>();
    tests.forEach((test: any) => {
      testMap.set(test._id?.toString(), test.title || 'Test');
    });

    const attemptActivities: AdminDashboardActivity[] = recentAttempts.map((attempt) => {
      const studentName = studentMap.get(attempt.studentId?.toString()) || 'Student';
      const testTitle = testMap.get(attempt.testId?.toString()) || 'test';
      const timestamp = attempt.submittedAt || attempt.createdAt || new Date();
      return {
        type: 'ATTEMPT_SUBMITTED',
        description: `${studentName} submitted ${testTitle}`,
        timestamp
      };
    });

    const testActivities: AdminDashboardActivity[] = recentTests.map((test: any) => ({
      type: 'TEST_CREATED',
      description: `Test created: ${test.title}`,
      timestamp: test.createdAt
    }));

    const recentActivities = [...attemptActivities, ...testActivities]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 10);

    const [testsPerMonthAgg, attemptsTrendAgg, averageScoreTrendAgg] = await Promise.all([
      Test.aggregate([
        { $match: { isDeleted: false, createdAt: { $gte: monthStart } } },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ]),
      Attempt.aggregate([
        {
          $match: {
            isDeleted: false,
            status: 'submitted',
            submittedAt: { $gte: monthStart }
          }
        },
        {
          $group: {
            _id: { year: { $year: '$submittedAt' }, month: { $month: '$submittedAt' } },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ]),
      Attempt.aggregate([
        {
          $match: {
            isDeleted: false,
            status: 'submitted',
            submittedAt: { $gte: monthStart }
          }
        },
        {
          $group: {
            _id: { year: { $year: '$submittedAt' }, month: { $month: '$submittedAt' } },
            value: { $avg: '$percentage' }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ])
    ]);

    const buckets = buildMonthBuckets(monthsBack, now);

    return {
      summary: {
        totalUsers,
        totalStudents,
        totalMentors,
        totalTests,
        activeTests: activeTestsCount,
        upcomingTests: upcomingTestsCount
      },
      activeTests,
      upcomingTests,
      recentActivities,
      monthlyStats: {
        testsPerMonth: normalizeMonthlyCounts(buckets, testsPerMonthAgg),
        attemptsTrend: normalizeMonthlyCounts(buckets, attemptsTrendAgg),
        averageScoreTrend: normalizeMonthlyAverage(buckets, averageScoreTrendAgg)
      }
    };
  },

  async getLiveTestMonitor(testId: string): Promise<LiveTestMonitor> {
    const test = await Test.findById(testId).select('allowedBatchIds sections').lean();
    if (!test) throw new Error('Test not found');

    const now = new Date();
    const idleThresholdMs = 5 * 60 * 1000;

    let totalAssigned = 0;
    const allowedBatchIds = Array.isArray(test.allowedBatchIds) ? test.allowedBatchIds : [];
    if (allowedBatchIds.length > 0) {
      const batches = await Batch.find({ _id: { $in: allowedBatchIds }, isDeleted: false })
        .select('studentIds')
        .lean();
      const studentSet = new Set<string>();
      batches.forEach((batch: any) => {
        (batch.studentIds || []).forEach((id: any) => studentSet.add(id?.toString()));
      });
      totalAssigned = studentSet.size;
    } else {
      totalAssigned = await User.countDocuments({ role: 'student', isDeleted: false });
    }

    const attempts = await Attempt.find({ testId: new Types.ObjectId(testId), isDeleted: false }).lean();

    const activeNow = attempts.filter((attempt) => attempt.status === 'in-progress').length;
    const completed = attempts.filter((attempt) => attempt.status === 'submitted').length;

    const studentIds = Array.from(
      new Set(attempts.map((attempt) => attempt.studentId?.toString()).filter(Boolean))
    );
    const students = await User.find({ _id: { $in: studentIds }, isDeleted: false })
      .select('firstName lastName rollNumber')
      .lean();
    const studentMap = new Map<string, { name: string; rollNumber?: string }>();
    students.forEach((student: any) => {
      const name = [student.firstName, student.lastName].filter(Boolean).join(' ') || 'Student';
      studentMap.set(student._id?.toString(), { name, rollNumber: student.rollNumber });
    });

    const questionIdSet = new Set<string>();
    attempts.forEach((attempt) => {
      (attempt.answers || []).forEach((answer: any) => {
        if (answer?.questionId) questionIdSet.add(answer.questionId.toString());
      });
    });

    const questions = questionIdSet.size
      ? await Question.find({ _id: { $in: Array.from(questionIdSet) } }).select('title').lean()
      : [];
    const questionMap = new Map<string, string>();
    questions.forEach((question: any) => {
      questionMap.set(question._id?.toString(), question.title || 'Question');
    });

    const sectionMap = new Map<string, string>();
    (test.sections || []).forEach((section: any) => {
      (section.questions || []).forEach((questionId: any) => {
        sectionMap.set(questionId?.toString(), section.title || 'Section');
      });
    });

    let totalTimeSeconds = 0;
    let completedCount = 0;

    const suspiciousStudents: LiveSuspiciousEntry[] = [];

    const studentsStatus: LiveStudentStatus[] = attempts.map((attempt: any) => {
      const statusValue = typeof attempt.status === 'string'
        ? attempt.status.toUpperCase().replace('-', '_')
        : attempt.status;
      const studentId = attempt.studentId?.toString() || '';
      const studentInfo = studentMap.get(studentId) || { name: 'Student' };

      const answers = Array.isArray(attempt.answers) ? attempt.answers : [];
      const attempted = answers.filter((answer: any) =>
        Boolean(answer?.selectedAnswer || (Array.isArray(answer?.selectedAnswers) && answer.selectedAnswers.length))
      ).length;

      const latestAnswer = answers.reduce((latest: any, answer: any) => {
        if (!latest) return answer;
        const latestTime = new Date(latest.lastUpdatedAt || 0).getTime();
        const nextTime = new Date(answer.lastUpdatedAt || 0).getTime();
        return nextTime > latestTime ? answer : latest;
      }, null as any);

      const currentQuestionId = latestAnswer?.questionId?.toString();
      const currentQuestion = currentQuestionId ? questionMap.get(currentQuestionId) : undefined;
      const currentSection = currentQuestionId ? sectionMap.get(currentQuestionId) : undefined;

      const endTime = attempt.submittedAt ? new Date(attempt.submittedAt) : now;
      const timeSpentSeconds = attempt.startedAt
        ? Math.max(0, Math.floor((endTime.getTime() - new Date(attempt.startedAt).getTime()) / 1000))
        : 0;

      if (attempt.status === 'submitted') {
        totalTimeSeconds += timeSpentSeconds;
        completedCount += 1;
      }

      const activityLog = Array.isArray(attempt.activityLog) ? attempt.activityLog : [];
      const fullscreenExitCount = activityLog.filter((entry: any) => entry.action === 'fullscreen_exit').length;
      const tabSwitchCount = activityLog.filter((entry: any) => entry.action === 'tab_switch').length;

      const lastActivityTime = activityLog.reduce((latest: Date | null, entry: any) => {
        const next = entry?.timestamp ? new Date(entry.timestamp) : null;
        if (!next || Number.isNaN(next.getTime())) return latest;
        if (!latest) return next;
        return next > latest ? next : latest;
      }, null as Date | null);

      const lastAnswerTime = latestAnswer?.lastUpdatedAt ? new Date(latestAnswer.lastUpdatedAt) : null;
      const lastActivity = [lastActivityTime, lastAnswerTime, attempt.submittedAt, attempt.startedAt]
        .filter(Boolean)
        .reduce((latest: Date | null, entry: any) => {
          const next = new Date(entry);
          if (!latest) return next;
          return next > latest ? next : latest;
        }, null as Date | null);

      const isIdle = attempt.status === 'in-progress' && lastActivity
        ? now.getTime() - new Date(lastActivity).getTime() > idleThresholdMs
        : false;
      const isSuspicious = fullscreenExitCount > 0 || tabSwitchCount > 0 || isIdle;

      if (isSuspicious) {
        const reasons: string[] = [];
        if (fullscreenExitCount > 0) reasons.push('fullscreen exit');
        if (tabSwitchCount > 0) reasons.push('tab switch');
        if (isIdle) reasons.push('idle');
        suspiciousStudents.push({
          studentId,
          name: studentInfo.name,
          reason: reasons.join(', ') || 'suspicious',
          lastActivity: lastActivity || undefined
        });
      }

      const fullscreenStatus = fullscreenExitCount > 0 ? 'Exited' : attempt.status === 'submitted' ? 'Completed' : 'Active';

      return {
        attemptId: attempt._id?.toString() ?? '',
        studentId,
        name: studentInfo.name,
        rollNumber: studentInfo.rollNumber,
        status: statusValue,
        currentSection: currentSection || '-',
        currentQuestion: currentQuestion || '-',
        timeSpentSeconds,
        attempted,
        fullscreenStatus,
        tabSwitchCount,
        lastActivity: lastActivity || undefined,
        isSuspicious
      };
    });

    const suspiciousCount = studentsStatus.filter((student) => student.isSuspicious).length;

    const stats: LiveTestStats = {
      totalAssigned,
      activeNow,
      completed,
      suspicious: suspiciousCount,
      avgTimeSeconds: completedCount ? Math.floor(totalTimeSeconds / completedCount) : 0
    };

    return {
      stats,
      students: studentsStatus,
      suspiciousStudents
    };
  }
};
