import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { Loader } from "../../../components/ui/Loader";
import { useToast } from "../../../components/ui/Toast";
import { reportsService } from "../../reports/services/reports.service";
import type { ILiveTestMonitor, ILiveStudentStatus } from "../../reports/types";
import { socketService } from "../../../services/socket.service";
import { testsService } from "../services/tests.service";

const formatDuration = (seconds: number) => {
  if (!seconds) return "0m";
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  if (!remainder) return `${minutes}m`;
  return `${minutes}m ${remainder}s`;
};

const formatDateTime = (value?: string) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
};

const getRowClass = (status: string, isSuspicious: boolean) => {
  if (isSuspicious) return "bg-rose-50";
  switch (status) {
    case "IN_PROGRESS":
      return "bg-blue-50/60";
    case "SUBMITTED":
      return "bg-emerald-50/60";
    case "ABANDONED":
      return "bg-amber-50/60";
    default:
      return "bg-white";
  }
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

export const LiveMonitoringPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [monitor, setMonitor] = useState<ILiveTestMonitor | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMonitor = useCallback(async () => {
    if (!id) return;
    try {
      setIsLoading(true);
      setError(null);
      const data = await reportsService.getLiveTestMonitor(id);
      setMonitor(data);
    } catch (err: any) {
      setError(err?.message || "Unable to load live monitoring data.");
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadMonitor();
  }, [loadMonitor]);

  useEffect(() => {
    if (!id) return;
    socketService.connect();
    socketService.joinTest(id);
    const unsubscribe = socketService.onLiveMonitor(() => {
      loadMonitor();
    });

    return () => {
      socketService.leaveTest(id);
      unsubscribe();
    };
  }, [id, loadMonitor]);

  const statsCards = useMemo(() => {
    if (!monitor) return [];
    return [
      { label: "Total Assigned", value: monitor.stats.totalAssigned, icon: "TA" },
      { label: "Active Now", value: monitor.stats.activeNow, icon: "AN" },
      { label: "Completed", value: monitor.stats.completed, icon: "CP" },
      { label: "Suspicious", value: monitor.stats.suspicious, icon: "SP" },
      { label: "Avg Time", value: formatDuration(monitor.stats.avgTimeSeconds), icon: "AT" }
    ];
  }, [monitor]);

  const handleForceSubmit = async (student: ILiveStudentStatus) => {
    if (student.status !== "IN_PROGRESS") return;
    if (!window.confirm("Force submit this attempt?")) return;
    try {
      await testsService.submitAttempt(student.attemptId);
      addToast("Attempt submitted.", "success");
    } catch (err: any) {
      addToast(err?.message || "Unable to force submit.", "error");
    }
  };

  if (isLoading) {
    return <Loader />;
  }

  if (error || !monitor) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        {error || "Unable to load live monitoring data."}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="sticky top-0 z-10 bg-slate-100 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Live Monitoring</h1>
            <p className="text-sm text-slate-500">Realtime student activity and compliance signals.</p>
          </div>
          <Button variant="secondary" onClick={loadMonitor}>
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-5">
        {statsCards.map((item) => (
          <StatCard key={item.label} label={item.label} value={item.value} icon={item.icon} />
        ))}
      </div>

      <Card title="Student live table">
        <div className="max-h-[480px] overflow-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-sm" style={{ tableLayout: 'fixed' }}>
            <thead className="sticky top-0 z-10 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Roll</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Current Section</th>
                <th className="px-4 py-3">Current Question</th>
                <th className="px-4 py-3">Time Spent</th>
                <th className="px-4 py-3">Attempted</th>
                <th className="px-4 py-3">Fullscreen</th>
                <th className="px-4 py-3">Tab Switch</th>
                <th className="px-4 py-3">Last Activity</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {monitor.students.map((student) => (
                <tr
                  key={student.attemptId}
                  className={`transition ${getRowClass(student.status, student.isSuspicious)}`}
                >
                  <td className="px-4 py-3 font-semibold text-slate-900">{student.name}</td>
                  <td className="px-4 py-3 text-slate-600">{student.rollNumber || "-"}</td>
                  <td className="px-4 py-3 text-slate-600">{student.status}</td>
                  <td className="px-4 py-3 text-slate-600">{student.currentSection || "-"}</td>
                  <td className="px-4 py-3 text-slate-600">{student.currentQuestion || "-"}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDuration(student.timeSpentSeconds)}</td>
                  <td className="px-4 py-3 text-slate-600">{student.attempted}</td>
                  <td className="px-4 py-3 text-slate-600">{student.fullscreenStatus}</td>
                  <td className="px-4 py-3 text-slate-600">{student.tabSwitchCount}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDateTime(student.lastActivity)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        variant="secondary"
                        onClick={() =>
                          navigate(`/admin/tests/${id}/reports/student/${student.studentId}`)
                        }
                      >
                        View
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => handleForceSubmit(student)}
                        disabled={student.status !== "IN_PROGRESS"}
                      >
                        Force Submit
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Suspicious panel">
        {monitor.suspiciousStudents.length === 0 ? (
          <div className="text-sm text-slate-500">No suspicious activity detected.</div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {monitor.suspiciousStudents.map((entry) => (
              <div key={`${entry.studentId}-${entry.reason}`} className="rounded-xl border border-rose-200 bg-rose-50 p-4">
                <div className="text-sm font-semibold text-rose-700">{entry.name}</div>
                <div className="text-xs text-rose-600">Reason: {entry.reason}</div>
                <div className="text-xs text-rose-500">
                  Last activity: {formatDateTime(entry.lastActivity)}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
