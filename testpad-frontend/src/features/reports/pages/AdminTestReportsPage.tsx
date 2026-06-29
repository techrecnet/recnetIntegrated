import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { Loader } from "../../../components/ui/Loader";
import { Select } from "../../../components/ui/Select";
import { Table } from "../../../components/ui/Table";
import { useToast } from "../../../components/ui/Toast";
import { testsService } from "../../tests/services/tests.service";
import { reportsService } from "../services/reports.service";
import type { ITestAttemptSummary, ITestReportSummary } from "../types";

const formatDateTime = (value?: string | null) => {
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

const normalizeStatus = (status: string) => status.toLowerCase().replace(/_/g, "-");

const getStatusBadge = (status: string) => {
  switch (normalizeStatus(status)) {
    case "submitted":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "abandoned":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "in-progress":
      return "bg-blue-50 text-blue-700 border-blue-200";
    default:
      return "bg-background-light text-text-secondary border-border-light";
  }
};

const scoreBins = [0, 20, 40, 60, 80, 100];

const downloadCsv = (filename: string, rows: Array<Array<string | number>>) => {
  const escapeCell = (value: string | number) => {
    const normalized = String(value ?? "");
    return `"${normalized.replace(/"/g, "\"\"")}"`;
  };
  const content = rows.map((row) => row.map(escapeCell).join(",")).join("\n");
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

const StatCard = ({ title, value, subtitle }: { title: string; value: string; subtitle?: string }) => (
  <Card>
    <div className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{title}</div>
    <div className="mt-2 text-2xl font-bold text-text-primary">{value}</div>
    {subtitle ? <div className="mt-2 text-xs text-text-secondary">{subtitle}</div> : null}
  </Card>
);

const ScoreDistributionChart = ({ data }: { data: Array<{ label: string; count: number }> }) => (
  <div className="h-72">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
        <Tooltip />
        <Legend />
        <Bar dataKey="count" name="Attempts" fill="#2563eb" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

const AttemptStatusChart = ({ data }: { data: Array<{ name: string; value: number }> }) => (
  <div className="h-72">
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90}>
          {data.map((entry, index) => (
            <Cell
              key={`status-${entry.name}`}
              fill={["#38bdf8", "#22c55e", "#f59e0b", "#94a3b8"][index % 4]}
            />
          ))}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  </div>
);

const SectionPerformanceChart = ({ data }: { data: Array<{ name: string; percentage: number }> }) => (
  <div className="h-80">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-12} height={60} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip />
        <Legend />
        <Bar dataKey="percentage" name="Avg score %" fill="#10b981" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

export const AdminTestReportsPage = () => {
  const { testId } = useParams<{ testId: string }>();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [report, setReport] = useState<ITestReportSummary | null>(null);
  const [attempts, setAttempts] = useState<ITestAttemptSummary[]>([]);
  const [testTitle, setTestTitle] = useState("Test Reports");
  const [testStartDate, setTestStartDate] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Context menu state
  const [openMenuStudentId, setOpenMenuStudentId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Re-Attempt confirmation modal
  const [reattemptTarget, setReattemptTarget] = useState<ITestAttemptSummary | null>(null);
  const [isGrantingReattempt, setIsGrantingReattempt] = useState(false);

  // Extra Time modal
  const [extraTimeTarget, setExtraTimeTarget] = useState<ITestAttemptSummary | null>(null);
  const [extraTimeMinutes, setExtraTimeMinutes] = useState("");
  const [isGrantingExtraTime, setIsGrantingExtraTime] = useState(false);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [scoreMin, setScoreMin] = useState("");
  const [scoreMax, setScoreMax] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuStudentId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const load = async () => {
      if (!testId) {
        setError("Missing test id.");
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);
        const [reportData, attemptsData, testData] = await Promise.all([
          reportsService.getTestReport(testId),
          reportsService.getTestAttempts(testId),
          testsService.getTestById(testId)
        ]);
        setReport(reportData);
        setAttempts(attemptsData);
        setTestTitle(testData?.title || "Test Reports");
        setTestStartDate(testData?.startDateTime || null);
      } catch (err: any) {
        setError(err?.message || "Unable to load report.");
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [testId]);

  const filteredAttempts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const minScore = scoreMin ? Number(scoreMin) : null;
    const maxScore = scoreMax ? Number(scoreMax) : null;
    const fromDate = dateFrom ? new Date(dateFrom) : null;
    const toDate = dateTo ? new Date(dateTo) : null;
    if (toDate) {
      toDate.setHours(23, 59, 59, 999);
    }

    const attemptsByStudent = new Map<string, ITestAttemptSummary[]>();
    attempts.forEach((attempt) => {
      const key = attempt.studentId || "unknown";
      const existing = attemptsByStudent.get(key) || [];
      existing.push(attempt);
      attemptsByStudent.set(key, existing);
    });

    const bestPerStudent = Array.from(attemptsByStudent.values())
      .map((studentAttempts) => {
        const submittedAttempts = studentAttempts.filter((attempt) => normalizeStatus(attempt.status) === "submitted");
        const pool = submittedAttempts.length ? submittedAttempts : studentAttempts;

        return [...pool].sort((a, b) => {
          if (b.scoreObtained !== a.scoreObtained) return b.scoreObtained - a.scoreObtained;
          if (b.percentage !== a.percentage) return b.percentage - a.percentage;
          const dateA = new Date(a.submittedAt || a.startedAt || 0).getTime();
          const dateB = new Date(b.submittedAt || b.startedAt || 0).getTime();
          return dateB - dateA;
        })[0];
      })
      .filter(Boolean) as ITestAttemptSummary[];

    return bestPerStudent
      .filter((attempt) => {
        if (normalizedSearch) {
          const haystack = `${attempt.studentName} ${attempt.studentEmail} ${attempt.studentId}`.toLowerCase();
          if (!haystack.includes(normalizedSearch)) return false;
        }
        if (status !== "all" && normalizeStatus(attempt.status) !== status) return false;
        if (minScore !== null && attempt.percentage < minScore) return false;
        if (maxScore !== null && attempt.percentage > maxScore) return false;

        if (fromDate || toDate) {
          const dateValue = attempt.submittedAt || attempt.startedAt;
          if (!dateValue) return false;
          const attemptDate = new Date(dateValue);
          if (fromDate && attemptDate < fromDate) return false;
          if (toDate && attemptDate > toDate) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const dateA = new Date(a.submittedAt || a.startedAt || 0).getTime();
        const dateB = new Date(b.submittedAt || b.startedAt || 0).getTime();
        return dateB - dateA;
      });
  }, [attempts, search, status, scoreMin, scoreMax, dateFrom, dateTo]);

  useEffect(() => {
    setPage(1);
  }, [search, status, scoreMin, scoreMax, dateFrom, dateTo]);

  const paginatedAttempts = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredAttempts.slice(start, start + pageSize);
  }, [filteredAttempts, page, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredAttempts.length / pageSize));
  const displayStart = filteredAttempts.length === 0 ? 0 : (page - 1) * pageSize + 1;
  const displayEnd = Math.min(page * pageSize, filteredAttempts.length);

  const statusCounts = useMemo(() => {
    return attempts.reduce(
      (acc, attempt) => {
        const key = normalizeStatus(attempt.status);
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );
  }, [attempts]);

  const statusChartData = useMemo(
    () => [
      { name: "In progress", value: statusCounts["in-progress"] || 0 },
      { name: "Submitted", value: statusCounts.submitted || 0 },
      { name: "Abandoned", value: statusCounts.abandoned || 0 }
    ],
    [statusCounts]
  );

  const scoreDistribution = useMemo(() => {
    const buckets = scoreBins.map((start, index) => {
      const end = scoreBins[index + 1] ?? 100;
      const label = index === scoreBins.length - 1 ? `${start}+` : `${start}-${end}`;
      return { label, count: 0 };
    });

    attempts
      .filter((attempt) => normalizeStatus(attempt.status) === "submitted")
      .forEach((attempt) => {
        const percentage = Math.max(0, Math.min(100, attempt.percentage));
        const index = Math.min(Math.floor(percentage / 20), buckets.length - 1);
        buckets[index].count += 1;
      });

    return buckets;
  }, [attempts]);

  const sectionChartData = useMemo(() => {
    return report?.sectionPerformance.map((section) => ({
      name: section.sectionTitle,
      percentage: Number(section.percentage.toFixed(2))
    })) ?? [];
  }, [report]);

  const questionRows = useMemo(() => {
    return (report?.questionStats || [])
      .slice()
      .sort((a, b) => b.attempts - a.attempts)
      .map((stat) => {
        const correctPercent = stat.attempts ? Math.round((stat.correct / stat.attempts) * 100) : 0;
        const cleanedTitle = stat.title.replace(/\s+v\d+$/i, "").trim();
        return [
          cleanedTitle,
          `${correctPercent}%`,
          "-",
          stat.attempts
        ];
      });
  }, [report]);

  const studentRows = paginatedAttempts.map((attempt) => [
    <div key={attempt.attemptId}>
      <div className="font-semibold text-text-primary">{attempt.studentName || "Unknown"}</div>
      <div className="text-xs text-text-secondary">{attempt.studentEmail || "-"}</div>
    </div>,
    attempt.studentId || "-",
    "-",
    `${attempt.scoreObtained}/${attempt.totalMarks}`,
    `${attempt.percentage.toFixed(2)}%`,
    formatDuration(attempt.timeTakenSeconds),
    <span
      key={`${attempt.attemptId}-status`}
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${getStatusBadge(
        attempt.status
      )}`}
    >
      {normalizeStatus(attempt.status)}
    </span>,
    <div key={`${attempt.attemptId}-action`}>
      <button
        type="button"
        aria-label="Actions"
        title="Actions"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-light bg-background-light text-text-secondary transition-colors hover:bg-background hover:text-text-primary"
        onClick={(e) => {
          if (openMenuStudentId === attempt.studentId) {
            setOpenMenuStudentId(null);
            setMenuPosition(null);
          } else {
            const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
            setMenuPosition({ top: rect.bottom + window.scrollY + 4, left: rect.right + window.scrollX - 176 });
            setOpenMenuStudentId(attempt.studentId);
          }
        }}
      >
        ⋯
      </button>
    </div>
  ]);

  if (isLoading) {
    return <Loader />;
  }

  if (error || !report) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        {error || "Unable to load report."}
      </div>
    );
  }

  return (
    <>
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold font-heading text-text-primary">{testTitle}</h1>
          <div className="mt-1 text-sm text-text-secondary">
            Start date: {formatDateTime(testStartDate)} | Total attempts: {report.totalAttempts}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            isLoading={isExportingExcel}
            onClick={async () => {
              if (!testId) return;
              try {
                setIsExportingExcel(true);
                await reportsService.exportTestReport(testId);
              } catch (err: any) {
                addToast(err?.message || "Unable to export report.", "error");
              } finally {
                setIsExportingExcel(false);
              }
            }}
          >
            Export Excel
          </Button>
          <Button
            variant="secondary"
            isLoading={isExportingCsv}
            onClick={() => {
              if (!testId) return;
              try {
                setIsExportingCsv(true);
                const rows = [
                  [
                    "Student Name",
                    "Email",
                    "Roll",
                    "Status",
                    "Score",
                    "Percentage",
                    "Time Taken",
                    "Started At",
                    "Submitted At"
                  ],
                  ...filteredAttempts.map((attempt) => [
                    attempt.studentName || "",
                    attempt.studentEmail || "",
                    attempt.studentId || "",
                    attempt.status,
                    `${attempt.scoreObtained}/${attempt.totalMarks}`,
                    attempt.percentage.toFixed(2),
                    formatDuration(attempt.timeTakenSeconds),
                    formatDateTime(attempt.startedAt),
                    formatDateTime(attempt.submittedAt)
                  ])
                ];
                downloadCsv(`test-report-${testId}.csv`, rows);
              } finally {
                setIsExportingCsv(false);
              }
            }}
          >
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-6">
        <StatCard title="Total Assigned" value={`${report.totalAttempts}`} />
        <StatCard title="Total Attempted" value={`${report.submittedAttempts}`} />
        <StatCard title="Average Score" value={`${report.averageScore}`} />
        <StatCard title="Highest Score" value={`${report.highestScore}`} />
        <StatCard title="Lowest Score" value={`${report.lowestScore}`} />
        <StatCard title="Average Time" value={formatDuration(report.averageTimeSeconds)} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Score distribution">
          <ScoreDistributionChart data={scoreDistribution} />
        </Card>
        <Card title="Attempt status">
          <AttemptStatusChart data={statusChartData} />
        </Card>
      </div>

      <Card title="Section-wise performance">
        <SectionPerformanceChart data={sectionChartData} />
      </Card>

      <Card title="Question analytics">
        {questionRows.length === 0 ? (
          <div className="text-sm text-text-secondary">No question analytics available.</div>
        ) : (
          <Table
            headers={["Question Title", "Correct %", "Avg Time Spent", "Total Attempts"]}
            rows={questionRows.map((row, index) => [
              <span key={`question-${index}`} className="font-semibold text-text-primary">
                {row[0] as string}
              </span>,
              row[1] as string,
              row[2] as string,
              row[3] as number
            ])}
          />
        )}
      </Card>

      <Card title="Student performance">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
          <div className="xl:col-span-2">
            <label className="text-xs font-semibold text-text-secondary">Search</label>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name, email, or roll"
              className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <Select
              label="Status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              options={[
                { value: "all", label: "All" },
                { value: "submitted", label: "Submitted" },
                { value: "in-progress", label: "In progress" },
                { value: "abandoned", label: "Abandoned" }
              ]}
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-text-secondary">Score range</label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input
                type="number"
                min="0"
                max="100"
                placeholder="Min"
                value={scoreMin}
                onChange={(event) => setScoreMin(event.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                min="0"
                max="100"
                placeholder="Max"
                value={scoreMax}
                onChange={(event) => setScoreMax(event.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-text-secondary">Date range</label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(event) => setDateFrom(event.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(event) => setDateTo(event.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex items-end">
            <Button
              variant="secondary"
              onClick={() => {
                setSearch("");
                setStatus("all");
                setScoreMin("");
                setScoreMax("");
                setDateFrom("");
                setDateTo("");
              }}
            >
              Clear filters
            </Button>
          </div>
        </div>

        <div className="mt-6">
          {filteredAttempts.length === 0 ? (
            <div className="rounded-lg border border-border-light bg-background-light p-6 text-sm text-text-secondary">
              No attempts found for the selected filters.
            </div>
          ) : (
            <Table
              headers={[
                "Student Name",
                "Roll",
                "Batch",
                "Score",
                "Percentage",
                "Time Taken",
                "Status",
                "Action"
              ]}
              rows={studentRows}
            />
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-text-secondary">
          <div>
            Showing {displayStart}-{displayEnd} of {filteredAttempts.length}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span>Rows per page</span>
            <Select
              value={pageSize}
              onChange={(event) => setPageSize(Number(event.target.value))}
              options={[
                { value: 10, label: "10" },
                { value: 20, label: "20" },
                { value: 50, label: "50" }
              ]}
            />
            <Button
              variant="secondary"
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              Prev
            </Button>
            <span>
              Page {page} of {totalPages}
            </span>
            <Button
              variant="secondary"
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>

    {/* Floating context menu */}
    {openMenuStudentId && menuPosition && (() => {
      const attempt = paginatedAttempts.find((a) => a.studentId === openMenuStudentId);
      if (!attempt) return null;
      return (
        <div
          ref={menuRef}
          className="fixed z-50 w-44 rounded-xl border border-border-light bg-white shadow-lg"
          style={{ top: menuPosition.top, left: menuPosition.left }}
        >
          <button
            type="button"
            className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-text-primary hover:bg-background-light rounded-t-xl"
            onClick={() => {
              setOpenMenuStudentId(null);
              navigate(`/admin/tests/${testId}/reports/student/${attempt.studentId}`);
            }}
          >
            👁️ View Details
          </button>
          <button
            type="button"
            className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-text-primary hover:bg-background-light"
            onClick={() => {
              setOpenMenuStudentId(null);
              setReattemptTarget(attempt);
            }}
          >
            🔄 Re-Attempt
          </button>
          <button
            type="button"
            className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-text-primary hover:bg-background-light rounded-b-xl"
            onClick={() => {
              setOpenMenuStudentId(null);
              setExtraTimeTarget(attempt);
              setExtraTimeMinutes("");
            }}
          >
            ⏱️ Extra Time
          </button>
        </div>
      );
    })()}

    {/* Re-Attempt Confirmation Modal */}

    {reattemptTarget && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
        <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="text-base font-bold text-text-primary">Allow Re-Attempt?</h2>
          <p className="mt-2 text-sm text-text-secondary">
            Grant <span className="font-semibold">{reattemptTarget.studentName || reattemptTarget.studentId}</span> permission to re-attempt this test. They will be able to start a new attempt the next time they open the test.
          </p>
          <div className="mt-5 flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setReattemptTarget(null)}>
              Cancel
            </Button>
            <Button
              isLoading={isGrantingReattempt}
              onClick={async () => {
                if (!testId || !reattemptTarget.studentId) return;
                try {
                  setIsGrantingReattempt(true);
                  await reportsService.grantStudentReattempt(testId, reattemptTarget.studentId);
                  addToast("Re-attempt granted successfully.", "success");
                  setReattemptTarget(null);
                } catch (err: any) {
                  addToast(err?.message || "Failed to grant re-attempt.", "error");
                } finally {
                  setIsGrantingReattempt(false);
                }
              }}
            >
              Grant Re-Attempt
            </Button>
          </div>
        </div>
      </div>
    )}

    {/* Extra Time Modal */}
    {extraTimeTarget && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
        <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="text-base font-bold text-text-primary">Grant Extra Time</h2>
          <p className="mt-2 text-sm text-text-secondary">
            Enter additional minutes for <span className="font-semibold">{extraTimeTarget.studentName || extraTimeTarget.studentId}</span>. If they are currently in progress, time is added immediately. Otherwise it applies on their next attempt.
          </p>
          <div className="mt-4">
            <label className="text-xs font-semibold text-text-secondary">Extra Minutes</label>
            <input
              type="number"
              min="1"
              max="300"
              placeholder="e.g. 15"
              value={extraTimeMinutes}
              onChange={(e) => setExtraTimeMinutes(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="mt-5 flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setExtraTimeTarget(null)}>
              Cancel
            </Button>
            <Button
              isLoading={isGrantingExtraTime}
              onClick={async () => {
                const minutes = Number(extraTimeMinutes);
                if (!testId || !extraTimeTarget.studentId || !minutes || minutes <= 0) {
                  addToast("Please enter a valid number of minutes.", "error");
                  return;
                }
                try {
                  setIsGrantingExtraTime(true);
                  await reportsService.grantStudentExtraTime(testId, extraTimeTarget.studentId, minutes);
                  addToast(`${minutes} minute(s) of extra time granted.`, "success");
                  setExtraTimeTarget(null);
                } catch (err: any) {
                  addToast(err?.message || "Failed to grant extra time.", "error");
                } finally {
                  setIsGrantingExtraTime(false);
                }
              }}
            >
              Grant Time
            </Button>
          </div>
        </div>
      </div>
    )}
    </>
  );
};
