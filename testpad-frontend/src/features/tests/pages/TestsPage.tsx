import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../../components/ui/Button";
import { Loader } from "../../../components/ui/Loader";
import { useToast } from "../../../components/ui/Toast";
import { useAppDispatch, useAppSelector } from "../../../app/hooks";
import { setLoading, setTests } from "../slice";
import { testsService } from "../services/tests.service";
import { appConfig } from "../../../config/app.config";

const formatDate = (value: string) => {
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

export const TestsPage = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { tests, isLoading } = useAppSelector((state) => state.tests);
  const baseUrl = typeof window !== "undefined" ? window.location.origin : appConfig.apiUrl;
  const { addToast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");

  const filteredTests = useMemo(() => {
    const normalized = searchTerm.trim().toLowerCase();
    if (!normalized) return tests;
    return tests.filter((test) => (test.title || "").toLowerCase().includes(normalized));
  }, [searchTerm, tests]);

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      addToast("Test link copied.", "success");
    } catch {
      addToast("Unable to copy test link.", "error");
    }
  };

  useEffect(() => {
    const load = async () => {
      dispatch(setLoading(true));
      const data = await testsService.listTests();
      dispatch(setTests({ tests: data, total: data.length }));
      dispatch(setLoading(false));
    };

    load();
  }, [dispatch]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold font-heading text-text-primary">Tests</h1>
          <p className="text-sm text-text-secondary">Manage upcoming and published tests.</p>
        </div>
        <Button
          onClick={() => navigate("/admin/tests/new")}
          aria-label="Create test"
          title="Create test"
        >
          + New Test
        </Button>
      </div>

      {isLoading ? (
        <Loader />
      ) : (
        <div className="rounded-lg bg-white p-6 shadow-sm border border-border-light">
          <div className="mb-4 flex flex-wrap items-center justify-end gap-3">
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by title"
              className="w-full max-w-sm rounded-lg border border-border-light bg-white px-3 py-2 text-sm text-text-primary outline-none transition focus:border-primary"
            />
          </div>

          {tests.length === 0 ? (
            <div className="text-sm text-text-secondary">No tests created yet.</div>
          ) : filteredTests.length === 0 ? (
            <div className="text-sm text-text-secondary">No tests found for this title.</div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border-light">
              <table className="w-full text-sm" style={{ tableLayout: 'fixed' }}>
                <thead className="bg-background-light text-xs uppercase text-text-secondary">
                  <tr>
                    <th className="px-4 py-3 text-left">Title</th>
                    <th className="px-4 py-3 text-left">Start Date</th>
                    <th className="px-4 py-3 text-left">End Date</th>
                    <th className="px-4 py-3 text-left">Duration</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTests.map((test) => (
                    <tr key={test.id} className="border-t border-border-light">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/tests/${test.id}/edit`)}
                          className="text-sm font-semibold text-primary hover:text-primary-700"
                        >
                          {test.title}
                        </button>
                        <div className="text-xs text-text-secondary">{test.shortLink}</div>
                      </td>
                      <td className="px-4 py-3 text-text-secondary">{formatDate(test.startDateTime)}</td>
                      <td className="px-4 py-3 text-text-secondary">{formatDate(test.endDateTime)}</td>
                      <td className="px-4 py-3 text-text-secondary">{test.duration} mins</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full border border-border-light bg-background-light px-3 py-1 text-xs font-semibold text-text-primary">
                          {getStatus(test)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex flex-wrap justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopy(`${baseUrl}/test/${test.shortLink}`)}
                            aria-label="Copy test link"
                            title="Copy test link"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-primary bg-primary text-base text-white transition-colors hover:bg-white hover:text-primary"
                          >
                            🔗
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const cloned = await testsService.cloneTest(test.id);
                                addToast("Test cloned successfully.", "success");
                                navigate(`/admin/tests/${cloned.id}/edit`);
                              } catch (err: any) {
                                addToast(err?.message || "Unable to clone test.", "error");
                              }
                            }}
                            aria-label="Clone test"
                            title="Clone test"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-primary bg-primary text-base text-white transition-colors hover:bg-white hover:text-primary"
                          >
                            📄
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/tests/${test.id}/sections`)}
                            aria-label="Add questions"
                            title="Add questions"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-primary bg-primary text-base text-white transition-colors hover:bg-white hover:text-primary"
                          >
                            🧩
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/tests/${test.id}/edit`)}
                            aria-label="Edit test"
                            title="Edit test"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-primary bg-primary text-base text-white transition-colors hover:bg-white hover:text-primary"
                          >
                            ✏️
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm("Delete this test?")) return;
                              try {
                                await testsService.deleteTest(test.id);
                                addToast("Test deleted successfully.", "success");
                                const data = await testsService.listTests();
                                dispatch(setTests({ tests: data, total: data.length }));
                              } catch (err: any) {
                                addToast(err?.message || "Unable to delete test.", "error");
                              }
                            }}
                            aria-label="Delete test"
                            title="Delete test"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-primary bg-primary text-base text-white transition-colors hover:bg-white hover:text-primary"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
