import { useEffect, useState } from "react";
import { Modal } from "../../../components/ui/Modal";
import { Button } from "../../../components/ui/Button";
import { appConfig } from "../../../config/app.config";

interface TestCaseResult {
  index: number;
  passed: boolean;
  isHidden: boolean;
  marksAwarded: number;
  maxMarks: number;
  executionTime: number;
  actualOutput?: string;
  expectedOutput?: string;
  error?: string;
}

export interface CodingRunResult {
  stderr?: string;
  executionTime?: number;
  totalTestCases?: number;
  passedTestCases?: number;
  marksObtained?: number;
  totalMarks?: number;
  results?: TestCaseResult[];
}

interface CodingSubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (result: CodingRunResult | null) => void;
  finalCode: string;
  language: string;
  questionId: string;
}

export const CodingSubmitModal = ({
  isOpen,
  onClose,
  onConfirm,
  finalCode,
  language,
  questionId,
}: CodingSubmitModalProps) => {
  const [isRunning, setIsRunning] = useState(false);
  const [runResult, setRunResult] = useState<CodingRunResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setRunResult(null);
      setRunError(null);
      return;
    }

    let cancelled = false;

    const execute = async () => {
      setIsRunning(true);
      setRunResult(null);
      setRunError(null);
      try {
        const response = await fetch(`${appConfig.apiBaseUrl}/code/run`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: finalCode, language, questionId }),
        });
        if (cancelled) return;
        const result = await response.json();
        if (cancelled) return;
        if (!response.ok) throw new Error(result.message || "Code execution failed");
        setRunResult(result);
      } catch (err: any) {
        if (!cancelled) setRunError(err.message || "Failed to run code");
      } finally {
        if (!cancelled) setIsRunning(false);
      }
    };

    execute();
    return () => {
      cancelled = true;
    };
  }, [isOpen, finalCode, language, questionId]);

  const passed = runResult?.passedTestCases ?? 0;
  const total = runResult?.totalTestCases ?? 0;
  const allPassed = total > 0 && passed === total;

  return (
    <Modal isOpen={isOpen} onClose={isRunning ? () => {} : onClose} title="Submit Question">
      <div className="space-y-4">
        {/* Running state */}
        {isRunning && (
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
            <svg
              className="h-4 w-4 shrink-0 animate-spin text-slate-500"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            Evaluating your code against all test cases…
          </div>
        )}

        {/* Error state */}
        {runError && !isRunning && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <div className="font-semibold">Execution error</div>
            <div className="mt-1">{runError}</div>
          </div>
        )}

        {/* Results */}
        {runResult && !isRunning && (
          <div className="space-y-3">
            {/* Summary card */}
            <div
              className={`rounded-lg border p-4 ${
                allPassed
                  ? "border-emerald-200 bg-emerald-50"
                  : "border-amber-200 bg-amber-50"
              }`}
            >
              <div
                className={`text-sm font-semibold ${
                  allPassed ? "text-emerald-900" : "text-amber-900"
                }`}
              >
                {passed} / {total} test cases passed
              </div>
            </div>

            {/* Per-test-case rows */}
            {runResult.results?.length ? (
              <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {runResult.results.map((tc) => (
                  <div
                    key={tc.index}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                      tc.passed
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-rose-200 bg-rose-50 text-rose-800"
                    }`}
                  >
                    <span>
                      Test case {tc.index}
                      {tc.isHidden ? " (Hidden)" : ""}
                      {tc.error ? (
                        <span className="ml-2 font-normal opacity-70">{tc.error}</span>
                      ) : null}
                    </span>
                    <span className="ml-4 shrink-0 font-semibold">{tc.passed ? "Passed" : "Failed"}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        )}

        {/* Contextual help text */}
        {!isRunning && (
          <p className="text-xs text-slate-500">
            {runResult
              ? "Once submitted you cannot change your answer."
              : runError
              ? "You can still submit — your written code will be saved."
              : ""}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button
            variant="secondary"
            onClick={onClose}
            type="button"
            disabled={isRunning}
          >
            Cancel
          </Button>
          <Button
            onClick={() => onConfirm(runResult)}
            type="button"
            disabled={isRunning}
          >
            Confirm Submit
          </Button>
        </div>
      </div>
    </Modal>
  );
};
