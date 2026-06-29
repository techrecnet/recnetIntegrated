import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { Card } from "../../components/ui/Card";
import { Loader } from "../../components/ui/Loader";
import { useAuthUser } from "../../app/hooks";
import { reportsService } from "../../features/reports/services/reports.service";
import type { IStudentDashboard, IStudentTestReport } from "../../features/reports/types";

const formatDate = (value?: string) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString();
};

const formatDuration = (seconds: number) => {
  if (!seconds) return "0m";
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  if (!remainder) return `${minutes}m`;
  return `${minutes}m ${remainder}s`;
};

export const StudentDashboard = () => {
  const user = useAuthUser();
  const [dashboard, setDashboard] = useState<IStudentDashboard | null>(null);
  const [latestReport, setLatestReport] = useState<IStudentTestReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!user?.id) {
        setError("Missing student profile.");
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);
        const dashboardData = await reportsService.getStudentDashboard(user.id);
        setDashboard(dashboardData);

        const latestTest = [...dashboardData.tests]
          .filter((test) => test.submittedAt)
          .sort((a, b) => (b.submittedAt || "").localeCompare(a.submittedAt || ""))[0];

        if (latestTest?.testId) {
          const report = await reportsService.getStudentTestReport(latestTest.testId, user.id);
          setLatestReport(report);
        } else {
          setLatestReport(null);
        }
      } catch (err: any) {
        setError(err?.message || "Unable to load dashboard.");
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [user?.id]);

  const trendData = useMemo(() => {
    if (!dashboard?.tests?.length) return [];
    // Deduplicate by testId, keeping the latest attempt per test
    const seen = new Map<string, typeof dashboard.tests[number]>();
    for (const test of dashboard.tests) {
      if (!test.submittedAt) continue;
      const existing = seen.get(test.testId);
      if (!existing || test.submittedAt > (existing.submittedAt || "")) {
        seen.set(test.testId, test);
      }
    }
    return [...seen.values()]
      .sort((a, b) => (a.submittedAt || "").localeCompare(b.submittedAt || ""))
      .slice(-10)
      .map((test) => ({
        name: test.testTitle.length > 12 ? `${test.testTitle.slice(0, 12)}…` : test.testTitle,
        score: Number(test.percentage.toFixed(2))
      }));
  }, [dashboard]);

  const sectionData = useMemo(() => {
    return latestReport?.sectionPerformance.map((section) => ({
      name: section.sectionTitle,
      percentage: Number(section.percentage.toFixed(2))
    })) ?? [];
  }, [latestReport]);

  const pieData = useMemo(() => {
    if (!latestReport) return [];
    return [
      { name: "Correct", value: latestReport.correct },
      { name: "Wrong", value: latestReport.wrong },
      { name: "Unattempted", value: latestReport.unattempted }
    ];
  }, [latestReport]);

  const recentTests = useMemo(() => {
    if (!dashboard?.tests?.length) return [];
    // Deduplicate by testId, keeping the latest attempt per test
    const seen = new Map<string, typeof dashboard.tests[number]>();
    for (const test of dashboard.tests) {
      const existing = seen.get(test.testId);
      if (!existing || (test.submittedAt || "") > (existing.submittedAt || "")) {
        seen.set(test.testId, test);
      }
    }
    return [...seen.values()]
      .sort((a, b) => (b.submittedAt || "").localeCompare(a.submittedAt || ""))
      .slice(0, 5);
  }, [dashboard]);

  if (isLoading) return <Loader />;

  if (error || !dashboard) {
    return (
      <div className="rounded-lg border border-border-light bg-rose-50 p-6 text-sm text-rose-700">
        {error || "Unable to load dashboard."}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-text-primary font-heading">Student Dashboard</h1>
        <p className="text-sm text-text-secondary">Track your tests and progress</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card title="Total tests attempted">
          <div className="text-2xl font-bold text-text-primary">
            {new Set(dashboard.tests.map((t) => t.testId)).size}
          </div>
          <div className="mt-1 text-xs text-text-secondary">Unique tests</div>
        </Card>
        <Card title="Average score">
          <div className="text-2xl font-bold text-text-primary">{dashboard.averageScore}</div>
          <div className="mt-1 text-xs text-text-secondary">Across submitted tests</div>
        </Card>
        <Card title="Latest score">
          <div className="text-2xl font-bold text-text-primary">
            {latestReport ? `${latestReport.scoreObtained}/${latestReport.totalMarks}` : "-"}
          </div>
          <div className="mt-1 text-xs text-text-secondary">
            {latestReport ? `${latestReport.percentage.toFixed(2)}%` : "No attempts yet"}
          </div>
        </Card>
        <Card title="Time spent">
          <div className="text-2xl font-bold text-text-primary">
            {latestReport ? formatDuration(latestReport.timeTakenSeconds) : "-"}
          </div>
          <div className="mt-1 text-xs text-text-secondary">Latest attempt</div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card title="Score trend" className="xl:col-span-2">
          <div className="h-72">
            {trendData.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-border-light text-sm text-text-secondary">
                No trend data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-12} height={60} />
                  <YAxis tick={{ fontSize: 12 }} domain={[0, 100]} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="score" name="Score %" stroke="#2563eb" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card title="Answer split">
          <div className="h-72">
            {pieData.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-border-light text-sm text-text-secondary">
                Complete a test to see breakdown.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80}>
                    {pieData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={["#22c55e", "#f97316", "#94a3b8"][index % 3]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      <Card title="Section-wise performance">
        <div className="h-72">
          {sectionData.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-border-light text-sm text-text-secondary">
              No section data yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sectionData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-12} height={60} />
                <YAxis tick={{ fontSize: 12 }} domain={[0, 100]} />
                <Tooltip />
                <Legend />
                <Bar dataKey="percentage" name="Score %" fill="#38bdf8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card title="Recent tests">
        <div className="space-y-3">
          {recentTests.length === 0 ? (
            <div className="text-sm text-text-secondary">No recent tests yet.</div>
          ) : (
            recentTests.map((test) => (
              <div key={test.testId} className="flex items-center justify-between rounded-lg border border-border-light px-4 py-3">
                <div>
                  <div className="text-sm font-semibold text-text-primary">{test.testTitle}</div>
                  <div className="text-xs text-text-secondary">{formatDate(test.submittedAt)}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-text-primary">
                    {test.scoreObtained}/{test.totalMarks}
                  </div>
                  <div className="text-xs text-text-secondary">{test.percentage.toFixed(2)}%</div>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
};
