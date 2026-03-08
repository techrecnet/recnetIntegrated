import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { Loader } from "../../../components/ui/Loader";
import { Table } from "../../../components/ui/Table";
import { testsService } from "../../tests/services/tests.service";
import type { ITest } from "../../tests/types";

const formatDateTime = (value?: string) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
};

const getStatus = (test: { startDateTime: string; endDateTime: string; isPublished?: boolean }) => {
  if (!test.isPublished) return "Draft";
  const now = Date.now();
  const start = new Date(test.startDateTime).getTime();
  const end = new Date(test.endDateTime).getTime();
  if (now < start) return "Scheduled";
  if (now >= start && now <= end) return "Live";
  return "Completed";
};

export const AdminReportsPage = () => {
  const navigate = useNavigate();
  const [tests, setTests] = useState<ITest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const data = await testsService.listTests();
        setTests(data);
      } catch (err: any) {
        setError(err?.message || "Unable to load tests.");
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, []);

  const rows = useMemo(
    () =>
      tests.map((test) => [
        <div key={`${test.id}-title`}>
          <div className="font-semibold text-text-primary">{test.title}</div>
          <div className="text-xs text-text-secondary">{test.shortLink}</div>
        </div>,
        formatDateTime(test.startDateTime),
        <span
          key={`${test.id}-status`}
          className="rounded-full border border-border-light bg-background-light px-3 py-1 text-xs font-semibold text-text-primary"
        >
          {getStatus(test)}
        </span>,
        <div key={`${test.id}-attempts`}>
          <div className="font-semibold text-text-primary">{test.totalAttempts ?? 0}</div>
          <div className="text-xs text-text-secondary">Submitted: {test.totalSubmitted ?? 0}</div>
        </div>,
        <Button
          key={`${test.id}-action`}
          variant="secondary"
          onClick={() => navigate(`/admin/tests/${test.id}/reports`)}
        >
          View report
        </Button>
      ]),
    [navigate, tests]
  );

  if (isLoading) {
    return <Loader />;
  }

  if (error) {
    return (
      <div className="rounded-lg border border-rose-300 bg-rose-50 p-6 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold font-heading text-text-primary">Reports</h1>
        <p className="text-sm text-text-secondary">Select a test to view its report.</p>
      </div>

      <Card title="Available tests">
        {tests.length === 0 ? (
          <div className="text-sm text-text-secondary">No tests found.</div>
        ) : (
          <Table
            headers={["Test", "Start date", "Status", "Attempts", "Action"]}
            rows={rows}
          />
        )}
      </Card>
    </div>
  );
};
