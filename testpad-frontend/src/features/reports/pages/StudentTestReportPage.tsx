import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuthUser } from "../../../app/hooks";
import { Loader } from "../../../components/ui/Loader";
import { testsService } from "../../tests/services/tests.service";
import { reportsService } from "../services/reports.service";
import { SummaryCard } from "../components/SummaryCard";
import type { IQuestionAttemptStat, IStudentAttemptReport } from "../types";

const toDateValue = (value?: string) => {
  if (!value) return 0;
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatDateTime = (value?: string) => {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString();
};

const formatDuration = (seconds: number) => {
  if (!seconds) return "0m";
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  if (!remainder) return `${minutes}m`;
  return `${minutes}m ${remainder}s`;
};

const getQuestionStatus = (question: IQuestionAttemptStat) => {
  if (question.correct > 0) return "Passed";
  if (question.wrong > 0) return "Failed";
  return "Unattempted";
};

const getQuestionStatusClass = (status: string) => {
  if (status === "Passed") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "Failed") return "border-rose-200 bg-rose-50 text-rose-700";
  return "border-slate-200 bg-slate-50 text-slate-700";
};

const groupQuestionsBySection = (report: IStudentAttemptReport) => {
  const map = new Map<string, { sectionId: string; sectionTitle: string; questions: IQuestionAttemptStat[] }>();

  report.questionStats.forEach((question) => {
    if (!map.has(question.sectionId)) {
      map.set(question.sectionId, {
        sectionId: question.sectionId,
        sectionTitle: question.sectionTitle,
        questions: []
      });
    }
    map.get(question.sectionId)?.questions.push(question);
  });

  return Array.from(map.values());
};

export const StudentTestReportPage = () => {
  const navigate = useNavigate();
  const user = useAuthUser();
  const { testId } = useParams<{ testId: string }>();
  const [testTitle, setTestTitle] = useState("Test Report");
  const [latestAttempt, setLatestAttempt] = useState<IStudentAttemptReport | null>(null);
  const [openSectionId, setOpenSectionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadReport = async () => {
      if (!testId || !user?.id) {
        setError("Missing test or student details.");
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        const [attemptReports, testData] = await Promise.all([
          reportsService.getStudentAttemptReports(testId, user.id),
          testsService.getTestById(testId)
        ]);

        const sorted = [...attemptReports].sort(
          (a, b) =>
            toDateValue(b.submittedAt) - toDateValue(a.submittedAt) ||
            toDateValue(b.startedAt) - toDateValue(a.startedAt)
        );

        if (isMounted) {
          setLatestAttempt(sorted[0] || null);
          setTestTitle(testData?.title || "Test Report");
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err?.message || "Unable to load report.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadReport();

    return () => {
      isMounted = false;
    };
  }, [testId, user?.id]);

  const sectionGroups = useMemo(() => {
    if (!latestAttempt) return [];
    return groupQuestionsBySection(latestAttempt);
  }, [latestAttempt]);

  useEffect(() => {
    if (sectionGroups.length === 0) {
      setOpenSectionId(null);
      return;
    }
    setOpenSectionId((current) => current ?? sectionGroups[0].sectionId);
  }, [sectionGroups]);

  const { percentage, failedCount, isPassed } = useMemo(() => {
    const total = Number(latestAttempt?.correct || 0) + Number(latestAttempt?.wrong || 0) + Number(latestAttempt?.unattempted || 0);
    const percent = Number(latestAttempt?.percentage || 0);
    const failed = Number(latestAttempt?.wrong || 0);
    return {
      percentage: Math.max(0, Math.round(percent)),
      failedCount: failed,
      isPassed: percent >= 50
    };
  }, [latestAttempt]);

  if (isLoading) {
    return <Loader />;
  }

  if (error) {
    return <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>;
  }

  if (!latestAttempt) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Test Report</h1>
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600">
          No attempted report found for this test.
        </div>
        <button
          type="button"
          onClick={() => navigate("/student/tests")}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          Back to My Tests
        </button>
      </div>
    );
  }

  const totalQuestions = latestAttempt.correct + latestAttempt.wrong + latestAttempt.unattempted;

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Test Report</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">{testTitle}</h1>
            <p className="mt-2 text-sm text-slate-600">
              Score: <span className="font-semibold text-slate-900">{latestAttempt.scoreObtained} / {latestAttempt.totalMarks}</span>
              <span className="mx-2 text-slate-300">|</span>
              Percentage: <span className="font-semibold text-slate-900">{percentage}%</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Latest Attempt: {formatDateTime(latestAttempt.submittedAt || latestAttempt.startedAt)}
            </p>
          </div>

          <span
            className={`rounded-full border px-4 py-2 text-sm font-bold ${
              isPassed
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {isPassed ? "Pass" : "Fail"}
          </span>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Total Questions" value={totalQuestions} tone="neutral" />
        <SummaryCard label="Correct" value={latestAttempt.correct} tone="success" />
        <SummaryCard label="InCorrect" value={failedCount} tone="danger" />
        <SummaryCard label="Score %" value={`${percentage}%`} tone="info" />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Section Summary</h2>
          <span className="text-xs text-slate-500">Time: {formatDuration(latestAttempt.timeTakenSeconds)}</span>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {latestAttempt.sectionPerformance.map((section) => (
            <div key={section.sectionId} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-sm font-semibold text-slate-900">{section.sectionTitle}</div>
              <div className="mt-1 text-xs text-slate-600">
                Score {section.scoreObtained}/{section.totalMarks} • {Math.round(section.percentage)}%
              </div>
              <div className="mt-2 text-xs text-slate-600">
                Attempted: {section.attempted}/{section.totalQuestions} | Correct: {section.correct} | Wrong: {section.wrong}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Question Breakdown</h2>
          <p className="text-sm text-slate-600">Latest attempt question-wise report for this test.</p>
        </div>

        <div className="space-y-3">
          {sectionGroups.map((section) => {
            const isOpen = openSectionId === section.sectionId;
            return (
              <div key={section.sectionId} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <button
                  type="button"
                  onClick={() => setOpenSectionId((current) => (current === section.sectionId ? null : section.sectionId))}
                  className="flex w-full items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3 pr-6 text-left text-sm font-semibold text-slate-700"
                >
                  <span className="flex items-center gap-2">
                    <span className="text-xl mb-1 font-bold text-slate-700">{isOpen ? "-" : "+"}</span>
                    <span>{section.sectionTitle}</span>
                  </span>
                  <span className="text-xs text-slate-500">
                    {section.questions.length} questions
                  </span>
                </button>
                {isOpen ? (
                  <div className="overflow-x-auto pr-3">
                    <table className="min-w-full text-left text-sm">
                      <thead className="text-xs uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Question</th>
                          <th className="px-4 py-3 pr-6">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {section.questions.map((question) => {
                          const status = getQuestionStatus(question);
                          return (
                            <tr key={question.questionId} className={status === "Failed" ? "bg-rose-50/40" : "hover:bg-slate-50"}>
                              <td className="px-4 py-3 text-slate-700">{question.title}</td>
                              <td className="px-4 py-3 pr-6">
                                <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getQuestionStatusClass(status)}`}>
                                  {status === "Passed" ? "✓ Passed" : status === "Failed" ? "✕ Failed" : "- Unattempted"}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <footer className="flex flex-wrap gap-3 pt-2">
        <button
          type="button"
          onClick={() => navigate(`/student/tests/${latestAttempt.testId}`)}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
        >
          Retake Test
        </button>
        <button
          type="button"
          onClick={() => navigate("/student/tests")}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          Back to My Tests
        </button>
      </footer>
    </div>
  );
};
