import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Loader } from "../../components/ui/Loader";
import { Table } from "../../components/ui/Table";
import { reportsService } from "../../features/reports/services/reports.service";
import type { IAdminDashboard } from "../../features/reports/types";

const formatMonthLabel = (value: string) => {
  const [year, month] = value.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, { month: "short", year: "2-digit" });
};

const formatRelativeTime = (target?: string | Date) => {
  if (!target) return "-";
  const targetDate = target instanceof Date ? target : new Date(target);
  if (Number.isNaN(targetDate.getTime())) return "-";
  const diffMs = targetDate.getTime() - Date.now();
  const diffSeconds = Math.floor(Math.abs(diffMs) / 1000);
  const minutes = Math.floor(diffSeconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m`;
  return `${diffSeconds}s`;
};

const StatCard = ({ label, value, icon }: { label: string; value: string | number; icon: string }) => (
  <Card className="flex items-center justify-between">
    <div>
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-2 text-2xl font-semibold text-slate-900">{value}</div>
    </div>
    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-xl">
      {icon}
    </div>
  </Card>
);

const TestsPerMonthChart = ({ data }: { data: Array<{ month: string; count: number }> }) => (
  <div className="h-64">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" tickFormatter={formatMonthLabel} tick={{ fontSize: 12 }} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
        <Tooltip labelFormatter={formatMonthLabel} />
        <Legend />
        <Bar dataKey="count" name="Tests" fill="#2563eb" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

const AttemptsTrendChart = ({ data }: { data: Array<{ month: string; count: number }> }) => (
  <div className="h-64">
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" tickFormatter={formatMonthLabel} tick={{ fontSize: 12 }} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
        <Tooltip labelFormatter={formatMonthLabel} />
        <Legend />
        <Line type="monotone" dataKey="count" name="Attempts" stroke="#0ea5e9" strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  </div>
);

const AverageScoreTrendChart = ({ data }: { data: Array<{ month: string; value: number }> }) => (
  <div className="h-64">
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" tickFormatter={formatMonthLabel} tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip labelFormatter={formatMonthLabel} />
        <Legend />
        <Line type="monotone" dataKey="value" name="Avg score" stroke="#22c55e" strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  </div>
);

const ActivityList = ({ items }: { items: Array<{ type: string; description: string; timestamp: string }> }) => {
  const iconMap: Record<string, string> = {
    ATTEMPT_SUBMITTED: "✅",
    TEST_CREATED: "📝"
  };

  return (
    <div className="space-y-4">
      {items.length === 0 ? (
        <div className="text-sm text-slate-500">No recent activity.</div>
      ) : (
        items.map((item, index) => (
          <div key={`${item.timestamp}-${index}`} className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-sm">
              {iconMap[item.type] ?? "🔔"}
            </div>
            <div className="flex-1">
              <div className="text-sm font-semibold text-slate-900">{item.description}</div>
              <div className="text-xs text-slate-500">
                {new Date(item.timestamp).toLocaleString()}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export const AdminDashboard = () => {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState<IAdminDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const data = await reportsService.getAdminDashboard();
        setDashboard(data);
      } catch (err: any) {
        setError(err?.message || "Unable to load admin dashboard.");
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, []);

  const summaryCards = useMemo(() => {
    const summary = dashboard?.summary;
    if (!summary) return [];
    return [
      { label: "Total Questions", value: summary.totalQuestions || 0, icon: "❓" },
      { label: "Total Tests", value: summary.totalTests, icon: "📝" },
      { label: "Active Tests", value: summary.activeTests, icon: "✅" },
      { label: "Upcoming Tests", value: summary.upcomingTests, icon: "⏳" }
    ];
  }, [dashboard]);

  const activeTestRows = useMemo(() => {
    return (dashboard?.activeTests || []).map((test) => [
      <span key={`${test.id}-title`} className="font-semibold text-slate-900">
        {test.title}
      </span>,
      formatRelativeTime(test.endTime),
      test.totalAttempts,
      <Button
        key={`${test.id}-action`}
        variant="secondary"
        onClick={() => navigate(`/admin/tests/${test.id}/reports`)}
      >
        View report
      </Button>
    ]);
  }, [dashboard, navigate]);

  const upcomingTestRows = useMemo(() => {
    return (dashboard?.upcomingTests || []).map((test) => [
      <span key={`${test.id}-title`} className="font-semibold text-slate-900">
        {test.title}
      </span>,
      formatRelativeTime(test.startTime),
      test.assignedStudentsCount
    ]);
  }, [dashboard]);

  if (isLoading) {
    return <Loader />;
  }

  if (error || !dashboard) {
    return (
      <div className="rounded-lg border border-border-light bg-rose-50 p-6 text-sm text-rose-700">
        {error || "Unable to load admin dashboard."}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-text-primary font-heading">Admin Dashboard</h1>
        <p className="text-sm text-text-secondary">Monitor platform performance at a glance.</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((item) => (
          <StatCard key={item.label} label={item.label} value={item.value} icon={item.icon} />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Active tests">
          {activeTestRows.length === 0 ? (
            <div className="text-sm text-slate-500">No active tests.</div>
          ) : (
            <Table headers={["Title", "Ends In", "Attempts", "View Report"]} rows={activeTestRows} />
          )}
        </Card>
        <Card title="Upcoming tests">
          {upcomingTestRows.length === 0 ? (
            <div className="text-sm text-text-secondary">No upcoming tests.</div>
          ) : (
            <Table headers={["Title", "Starts In", "Assigned Students"]} rows={upcomingTestRows} />
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Tests per month">
          <TestsPerMonthChart data={dashboard.monthlyStats.testsPerMonth} />
        </Card>
        <Card title="Attempts trend">
          <AttemptsTrendChart data={dashboard.monthlyStats.attemptsTrend} />
        </Card>
        <Card title="Average score trend">
          <AverageScoreTrendChart data={dashboard.monthlyStats.averageScoreTrend} />
        </Card>
      </div>
    </div>
  );
};
