import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Card } from "../../../components/ui/Card";
import { Loader } from "../../../components/ui/Loader";
import { testsService } from "../../tests/services/tests.service";
import { reportsService } from "../services/reports.service";
import type { IQuestionAttemptStat, IStudentAttemptReport, ITestAttemptSummary } from "../types";

const formatDateTime = (value?: string) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
};

const formatDuration = (seconds: number) => {
  if (!seconds) return "0m";
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  if (!remainder) return `${minutes}m`;
  return `${minutes}m ${remainder}s`;
};

const getQuestionStatus = (stat: IQuestionAttemptStat) => {
  if (stat.correct > 0) return "Correct";
  if (stat.wrong > 0) return "Wrong";
  return "Unattempted";
};

const getStatusStyle = (status: string) => {
  switch (status) {
    case "Correct":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Wrong":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-slate-50 text-slate-700 border-slate-200";
  }
};

const groupQuestionsBySection = (report: IStudentAttemptReport) => {
  const map = new Map<string, { sectionId: string; sectionTitle: string; questions: IQuestionAttemptStat[] }>();

  report.questionStats.forEach((stat) => {
    const key = stat.sectionId;
    if (!map.has(key)) {
      map.set(key, { sectionId: stat.sectionId, sectionTitle: stat.sectionTitle, questions: [] });
    }
    map.get(key)?.questions.push(stat);
  });

  return Array.from(map.values()).map((section) => ({
    ...section,
    questions: section.questions.sort((a, b) => a.title.localeCompare(b.title))
  }));
};

const AttemptReportContent = ({ report }: { report: IStudentAttemptReport }) => {
  const groupedQuestions = useMemo(() => groupQuestionsBySection(report), [report]);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card title="Score">
          <div className="text-2xl font-semibold text-slate-900">
            {report.scoreObtained}/{report.totalMarks}
          </div>
          <div className="mt-1 text-xs text-slate-500">{report.percentage.toFixed(2)}%</div>
        </Card>
        <Card title="Correct">
          <div className="text-2xl font-semibold text-emerald-600">{report.correct}</div>
          <div className="mt-1 text-xs text-slate-500">Questions answered correctly</div>
        </Card>
        <Card title="Wrong">
          <div className="text-2xl font-semibold text-rose-600">{report.wrong}</div>
          <div className="mt-1 text-xs text-slate-500">Questions answered incorrectly</div>
        </Card>
        <Card title="Unattempted">
          <div className="text-2xl font-semibold text-slate-600">{report.unattempted}</div>
          <div className="mt-1 text-xs text-slate-500">Questions left blank</div>
        </Card>
      </div>

      <Card title="Section breakdown">
        <div className="space-y-3">
          {groupedQuestions.map((section) => {
            const stats = report.sectionPerformance.find((item) => item.sectionId === section.sectionId);
            return (
              <details key={`${report.attemptId}-${section.sectionId}`} className="rounded-xl border border-slate-200 bg-white">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-slate-700">
                  <span>{section.sectionTitle}</span>
                  <span className="text-xs text-slate-500">
                    {stats?.scoreObtained ?? 0}/{stats?.totalMarks ?? 0} • {stats?.percentage ?? 0}%
                  </span>
                </summary>
                <div className="border-t border-slate-200 px-4 py-4">
                  <div className="mb-4 grid gap-3 md:grid-cols-4">
                    <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      Attempted: <span className="font-semibold text-slate-800">{stats?.attempted ?? 0}</span>
                    </div>
                    <div className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                      Correct: <span className="font-semibold">{stats?.correct ?? 0}</span>
                    </div>
                    <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                      Wrong: <span className="font-semibold">{stats?.wrong ?? 0}</span>
                    </div>
                    <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      Unattempted: <span className="font-semibold text-slate-800">{stats?.unattempted ?? 0}</span>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-slate-200">
                    <table className="w-full text-left text-sm" style={{ tableLayout: "fixed" }}>
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Question</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Attempts</th>
                          <th className="px-4 py-3">Correct</th>
                          <th className="px-4 py-3">Wrong</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {section.questions.map((question) => {
                          const status = getQuestionStatus(question);
                          return (
                            <tr key={`${report.attemptId}-${question.questionId}`} className="hover:bg-slate-50">
                              <td className="px-4 py-3 text-slate-700">{question.title}</td>
                              <td className="px-4 py-3">
                                <span
                                  className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${getStatusStyle(
                                    status
                                  )}`}
                                >
                                  {status}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-slate-600">{question.attempts}</td>
                              <td className="px-4 py-3 text-emerald-600">{question.correct}</td>
                              <td className="px-4 py-3 text-rose-600">{question.wrong}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </details>
            );
          })}
        </div>
      </Card>
    </div>
  );
};

export const AdminStudentReportPage = () => {
  const { testId, studentId } = useParams<{ testId: string; studentId: string }>();

  const [attemptReports, setAttemptReports] = useState<IStudentAttemptReport[]>([]);
  const [attempts, setAttempts] = useState<ITestAttemptSummary[]>([]);
  const [testTitle, setTestTitle] = useState("Student Report");
  const [studentName, setStudentName] = useState("Student");
  const [studentEmail, setStudentEmail] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!testId || !studentId) {
        setError("Missing test or student id.");
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);
        const [attemptReportsData, attemptsData, testData] = await Promise.all([
          reportsService.getStudentAttemptReports(testId, studentId),
          reportsService.getTestAttempts(testId),
          testsService.getTestById(testId)
        ]);
        setAttemptReports(
          [...attemptReportsData].sort((a, b) => {
            const dateA = new Date(a.submittedAt || a.startedAt || 0).getTime();
            const dateB = new Date(b.submittedAt || b.startedAt || 0).getTime();
            return dateB - dateA;
          })
        );
        setAttempts(attemptsData);
        setTestTitle(testData?.title || "Student Report");

        const studentAttempt = attemptsData.find((attempt) => attempt.studentId === studentId);
        setStudentName(studentAttempt?.studentName || "Student");
        setStudentEmail(studentAttempt?.studentEmail || "");
      } catch (err: any) {
        setError(err?.message || "Unable to load student report.");
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [testId, studentId]);

  const studentAttempts = useMemo(
    () => attempts.filter((attempt) => attempt.studentId === studentId),
    [attempts, studentId]
  );

  const latestAttempt = useMemo(() => {
    return [...studentAttempts].sort((a, b) => {
      const dateA = new Date(a.submittedAt || a.startedAt || 0).getTime();
      const dateB = new Date(b.submittedAt || b.startedAt || 0).getTime();
      return dateB - dateA;
    })[0];
  }, [studentAttempts]);

  if (isLoading) return <Loader />;

  if (error || attemptReports.length === 0) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        {error || "Unable to load student report."}
      </div>
    );
  }

  const hasMultipleAttempts = attemptReports.length > 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{studentName}</h1>
          <p className="text-sm text-slate-500">{studentEmail || "No email on file"}</p>
          <p className="text-xs text-slate-400">Test: {testTitle}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <div className="text-xs text-slate-500">Attempt count</div>
            <div className="text-lg font-semibold text-slate-900">{studentAttempts.length}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <div className="text-xs text-slate-500">Latest attempt</div>
            <div className="text-sm font-semibold text-slate-900">
              {formatDateTime(latestAttempt?.submittedAt || latestAttempt?.startedAt)}
            </div>
          </div>
        </div>
      </div>

      {!hasMultipleAttempts ? (
        <AttemptReportContent report={attemptReports[0]} />
      ) : (
        <Card title="Attempt history">
          <div className="space-y-3">
            {attemptReports.map((attemptReport, index) => (
              <details key={attemptReport.attemptId} className="rounded-xl border border-slate-200 bg-white" open={index === 0}>
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-slate-700">
                  <span>
                    Attempt #{attemptReports.length - index}
                    <span className="ml-2 text-xs font-normal text-slate-500">{formatDateTime(attemptReport.submittedAt || attemptReport.startedAt)}</span>
                  </span>
                  <span className="text-xs text-slate-600">
                    Score {attemptReport.scoreObtained}/{attemptReport.totalMarks} • {attemptReport.percentage.toFixed(2)}% • {formatDuration(attemptReport.timeTakenSeconds)}
                  </span>
                </summary>
                <div className="border-t border-slate-200 px-4 py-4">
                  <AttemptReportContent report={attemptReport} />
                </div>
              </details>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
