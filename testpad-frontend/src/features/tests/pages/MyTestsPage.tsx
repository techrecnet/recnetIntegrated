import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthUser } from "../../../app/hooks";
import { Loader } from "../../../components/ui/Loader";
import { reportsService } from "../../reports/services/reports.service";
import { FilterTabs, type FilterValue } from "../components/FilterTabs";
import { testsService, type StudentAttemptStatus } from "../services/tests.service";

type BackendTest = {
  id: string;
  title: string;
  duration: number;
  totalQuestions: number;
  shortLink?: string;
  isPublished?: boolean;
};

type StudentTestCard = {
  id: string;
  title: string;
  duration: number;
  totalQuestions: number;
  status: StudentTestCardStatus;
  score?: number;
  shortLink?: string;
};

type StudentTestCardStatus = "not_started" | "in_progress" | "completed";

const toDateValue = (value?: string) => {
  if (!value) return 0;
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
};

const resolveCardState = (attempts: StudentAttemptStatus[]) => {
  const normalized = attempts.map((attempt) => String(attempt.status || "").toUpperCase());
  const hasInProgress = normalized.some((status) => status === "IN_PROGRESS");
  if (hasInProgress) {
    return { status: "in_progress" as const, score: undefined };
  }

  const submittedAttempts = attempts
    .filter((attempt) => String(attempt.status || "").toUpperCase() === "SUBMITTED")
    .sort(
      (a, b) =>
        toDateValue(b.submittedAt) - toDateValue(a.submittedAt) ||
        toDateValue(b.createdAt) - toDateValue(a.createdAt) ||
        toDateValue(b.startedAt) - toDateValue(a.startedAt)
    );

  if (submittedAttempts.length > 0) {
    return {
      status: "completed" as const,
      score: Math.max(0, Math.round(Number(submittedAttempts[0].percentage || 0)))
    };
  }

  return { status: "not_started" as const, score: undefined };
};

const getStatusBadgeClass = (status: StudentTestCardStatus) => {
  if (status === "completed") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "in_progress") return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-slate-200 bg-slate-50 text-slate-700";
};

const getStatusLabel = (status: StudentTestCardStatus) => {
  if (status === "completed") return "Completed";
  if (status === "in_progress") return "In Progress";
  return "Pending";
};

const getActionLabel = (status: StudentTestCardStatus) => {
  if (status === "completed") return "View Report";
  if (status === "in_progress") return "Resume Test";
  return "Start Test";
};

export const MyTestsPage = () => {
  const navigate = useNavigate();
  const user = useAuthUser();
  const [selectedFilter, setSelectedFilter] = useState<FilterValue>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [tests, setTests] = useState<StudentTestCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadMyTests = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const [allTests, dashboard] = await Promise.all([
          testsService.listTests(),
          user?.id ? reportsService.getStudentDashboard(user.id) : Promise.resolve(null)
        ]);

        const attemptedById = new Map((dashboard?.tests || []).map((item) => [String(item.testId), item]));

        // Prefer showing catalog tests for students; attempted tests missing from catalog are appended below.
        const visibleTests = allTests as unknown as BackendTest[];

        const cards = await Promise.all(
          visibleTests.map(async (test) => {
            let attempts: StudentAttemptStatus[] = [];
            try {
              attempts = await testsService.getStudentAttempts(test.id);
            } catch {
              // Keep this test visible even if attempt history lookup fails for it.
              attempts = [];
            }

            const resolvedState = resolveCardState(attempts);
            const dashboardSummary = attemptedById.get(String(test.id));

            return {
              id: test.id,
              title: test.title,
              duration: Number(test.duration || 0),
              totalQuestions: Number(test.totalQuestions || 0),
              status: resolvedState.status,
              score:
                resolvedState.status === "completed"
                  ? resolvedState.score ?? Math.max(0, Math.round(Number(dashboardSummary?.percentage || 0)))
                  : undefined,
              shortLink: test.shortLink
            } as StudentTestCard;
          })
        );

        // Attempted tests may be hidden/unpublished or missing from listTests; include them as fallback cards.
        const existingIds = new Set(cards.map((card) => card.id));
        const attemptedOnlyCards: StudentTestCard[] = (dashboard?.tests || [])
          .filter((item) => !existingIds.has(String(item.testId)))
          .map((item) => ({
            id: String(item.testId),
            title: item.testTitle || "Attempted Test",
            duration: 0,
            totalQuestions: 0,
            status: "completed",
            score: Math.max(0, Math.round(Number(item.percentage || 0)))
          }));

        if (isMounted) {
          setTests([...cards, ...attemptedOnlyCards]);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err?.message || "Unable to load your tests.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadMyTests();

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const visibleTests = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    return tests.filter((test) => {
      const matchesFilter = selectedFilter === "all" || test.status === selectedFilter;
      if (!matchesFilter) return false;
      if (!normalizedSearch) return true;
      return test.title.toLowerCase().includes(normalizedSearch);
    });
  }, [searchTerm, selectedFilter, tests]);

  const handleAction = (testId: string, status: StudentTestCardStatus) => {
    const selectedTest = tests.find((test) => test.id === testId);

    if (status === "not_started") {
      console.log(`Start Test: ${testId}`);
      if (selectedTest?.shortLink) {
        navigate(`/test/${selectedTest.shortLink}`);
      } else {
        navigate(`/exam/${testId}`);
      }
      return;
    }

    if (status === "in_progress") {
      console.log(`Resume Test: ${testId}`);
      if (selectedTest?.shortLink) {
        navigate(`/test/${selectedTest.shortLink}`);
      } else {
        navigate(`/exam/${testId}`);
      }
      return;
    }

    console.log(`View Report: ${testId}`);
    navigate(`/student/tests/${testId}/report`);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">My Tests</h1>
        <p className="text-sm text-slate-600">Track your upcoming, active, and completed tests.</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterTabs selectedFilter={selectedFilter} onChange={setSelectedFilter} />
        <input
          type="text"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Search test by title"
          className="w-full max-w-sm rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-slate-500"
        />
      </div>

      {isLoading ? (
        <Loader />
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      ) : visibleTests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600">
          No tests found for this filter.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Questions</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleTests.map((test) => (
                  <tr key={test.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{test.title}</td>
                    <td className="px-4 py-3 text-slate-600">{test.duration > 0 ? `${test.duration} mins` : "-"}</td>
                    <td className="px-4 py-3 text-slate-600">{test.totalQuestions > 0 ? test.totalQuestions : "-"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getStatusBadgeClass(test.status)}`}
                      >
                        {getStatusLabel(test.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {test.status === "completed" && typeof test.score === "number" ? `${test.score}%` : "-"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleAction(test.id, test.status)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                      >
                        {getActionLabel(test.status)}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
