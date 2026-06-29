import { useState, useEffect, useMemo, useRef } from "react";
import { Button } from "../../../components/ui/Button";
import { CodeEditor } from "../../../components/ui/CodeEditor";
import { appConfig } from "../../../config/app.config";
import type { ProgrammingLanguage } from "../../questions/types";
import { CodingLanguageDropdown } from "./CodingLanguageDropdown";

interface CodingRendererProps {
  answer?: {
    language: string;
    code: string;
  };
  onChange: (answer: { language: string; code: string }) => void;
  codeTemplates?: Array<{
    language: string;
    headCode: string;
    bodyCode: string;
    tailCode: string;
  }>;
  questionId: string;
}

interface RunResult {
  stderr?: string;
  executionTime?: number;
  totalTestCases?: number;
  passedTestCases?: number;
  marksObtained?: number;
  totalMarks?: number;
  results?: Array<{
    index: number;
    passed: boolean;
    isHidden: boolean;
    marksAwarded: number;
    maxMarks: number;
    executionTime: number;
    actualOutput?: string;
    expectedOutput?: string;
    error?: string;
  }>;
}

type CodeTemplate = NonNullable<CodingRendererProps["codeTemplates"]>[number];

const EMPTY_CODE_TEMPLATES: CodeTemplate[] = [];

const joinCodeSections = (head: string, body: string, tail: string) => {
  const sections = [head, body, tail].filter((section) => section.length > 0);
  return sections.join("\n");
};

export const CodingRenderer = ({
  answer,
  onChange,
  codeTemplates = EMPTY_CODE_TEMPLATES,
  questionId
}: CodingRendererProps) => {
  const templates = codeTemplates ?? EMPTY_CODE_TEMPLATES;
  const [selectedLanguage, setSelectedLanguage] = useState<ProgrammingLanguage>(
    (answer?.language as ProgrammingLanguage) || "javascript"
  );
  const [code, setCode] = useState(answer?.code || "");
  const [isRunning, setIsRunning] = useState(false);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const previousLanguageRef = useRef<ProgrammingLanguage | null>(null);
  const hasHydratedInitialTemplateRef = useRef(false);

  const languageLabelMap: Record<string, string> = {
    javascript: "JavaScript",
    python: "Python",
    java: "Java",
    cpp: "C++",
    c: "C",
    csharp: "C#",
    sql: "SQL"
  };

  const languageOptions = useMemo(() => {
    if (!templates.length) {
      return [
        {
          value: answer?.language || "javascript",
          label: languageLabelMap[answer?.language || "javascript"] || (answer?.language || "javascript")
        }
      ];
    }

    return templates.map((template) => ({
      value: template.language,
      label: languageLabelMap[template.language] || template.language
    }));
  }, [answer?.language, templates]);

  // Apply a template only when the selected language actually changes.
  useEffect(() => {
    if (answer) {
      previousLanguageRef.current = selectedLanguage;
      hasHydratedInitialTemplateRef.current = true;
      return;
    }

    if (previousLanguageRef.current === selectedLanguage) {
      return;
    }

    previousLanguageRef.current = selectedLanguage;
    const template = templates.find((item) => item.language === selectedLanguage);
    hasHydratedInitialTemplateRef.current = true;
    setCode(template?.bodyCode || "");
  }, [answer, selectedLanguage, templates]);

  // Load existing answer only when the external answer prop changes.
  useEffect(() => {
    if (!answer) {
      return;
    }

    const incomingLanguage = answer.language as ProgrammingLanguage;
    previousLanguageRef.current = incomingLanguage;

    setSelectedLanguage((previousLanguage) =>
      previousLanguage === incomingLanguage ? previousLanguage : incomingLanguage
    );

    setCode((previousCode) => (previousCode === answer.code ? previousCode : answer.code));
  }, [answer]);

  useEffect(() => {
    if (templates.length === 0) {
      hasHydratedInitialTemplateRef.current = true;
    }
  }, [templates]);

  useEffect(() => {
    const selectedExists = languageOptions.some((item) => item.value === selectedLanguage);
    if (!selectedExists && languageOptions.length > 0) {
      setSelectedLanguage(languageOptions[0].value as ProgrammingLanguage);
    }
  }, [languageOptions, selectedLanguage]);

  // Update parent when code or language changes
  useEffect(() => {
    if (!answer && !hasHydratedInitialTemplateRef.current) {
      return;
    }

    if (answer?.language === selectedLanguage && answer?.code === code) {
      return;
    }

    onChange({
      language: selectedLanguage,
      code
    });
  }, [answer?.code, answer?.language, selectedLanguage, code, onChange]);

  const finalCode = useMemo(() => {
    const template = templates.find((t) => t.language === selectedLanguage);
    if (!template) return code;

    return template.headCode + code + template.tailCode;
  }, [code, selectedLanguage, templates]);

  const selectedTemplate = useMemo(
    () => templates.find((item) => item.language === selectedLanguage),
    [templates, selectedLanguage]
  );

  const composedEditorValue = useMemo(() => {
    const headCode = selectedTemplate?.headCode || "";
    const tailCode = selectedTemplate?.tailCode || "";

    return joinCodeSections(headCode, code, tailCode);
  }, [code, selectedTemplate]);

  const handleCombinedEditorChange = (value: string) => {
    if (!selectedTemplate) {
      setCode(value);
      return;
    }

    const headCode = selectedTemplate.headCode || "";
    const tailCode = selectedTemplate.tailCode || "";

    if (headCode.length === 0 && tailCode.length === 0) {
      setCode(value);
      return;
    }

    const startsWithHead = headCode.length === 0 || value.startsWith(headCode);
    const endsWithTail = tailCode.length === 0 || value.endsWith(tailCode);
    if (!startsWithHead || !endsWithTail) {
      return;
    }

    const bodyStartIndex = headCode.length;
    const bodyEndIndex = tailCode.length === 0 ? value.length : value.length - tailCode.length;
    const extractedBody = value.slice(bodyStartIndex, bodyEndIndex).replace(/^\n/, "").replace(/\n$/, "");
    setCode(extractedBody);
  };

  const handleRun = async () => {
    setIsRunning(true);
    setRunError(null);
    setRunResult(null);

    try {
      const response = await fetch(`${appConfig.apiBaseUrl}/code/run`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          code: finalCode,
          language: selectedLanguage,
          questionId
        })
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Code execution failed");
      }

      setRunResult(result);
    } catch (error: any) {
      setRunError(error.message || "Failed to run code");
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-hidden">
      <div className="flex items-start justify-between gap-4">
        <CodingLanguageDropdown
          className="w-52"
          options={languageOptions}
          value={selectedLanguage}
          onChange={(value) => setSelectedLanguage(value as ProgrammingLanguage)}
        />

        <Button
          variant="secondary"
          onClick={handleRun}
          isLoading={isRunning}
          disabled={isRunning || !languageOptions.length}
          className="ml-auto"
        >
          Run Code
        </Button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white p-3">
        
        <div className="min-h-0 flex-1 overflow-hidden">
          <CodeEditor
            value={composedEditorValue}
            onChange={handleCombinedEditorChange}
            language={selectedLanguage}
            height="h-full"
          />
        </div>
      </div>

      {(runResult || runError) && (
        <div className="flex min-h-0 max-h-[45%] flex-col gap-2">
          <label className="text-xs font-semibold text-slate-600">Console Output</label>
          <div className="min-h-0 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-sm">
            {runError ? (
              <div className="text-red-600">{runError}</div>
            ) : (
              <div className="space-y-2">
                {(typeof runResult?.passedTestCases === "number" || typeof runResult?.totalTestCases === "number") && (
                  <div className="rounded-md border border-slate-200 bg-white p-3 text-slate-700">
                    <div className="font-semibold text-slate-900">
                      Passed {runResult?.passedTestCases ?? 0} / {runResult?.totalTestCases ?? 0} testcases
                    </div>
                    {typeof runResult?.marksObtained === "number" && typeof runResult?.totalMarks === "number" ? (
                      <div className="mt-1 text-xs text-slate-500">
                        Score: {runResult.marksObtained} / {runResult.totalMarks}
                      </div>
                    ) : null}
                  </div>
                )}
                {runResult?.stderr && (
                  <div>
                    <div className="text-red-600 font-semibold">Errors:</div>
                    <pre className="whitespace-pre-wrap text-red-600">{runResult.stderr}</pre>
                  </div>
                )}
                {runResult?.results?.length ? (
                  <div className="space-y-3">
                    {runResult.results.map((testCase) => (
                      <div
                        key={testCase.index}
                        className={`rounded-md border p-3 ${testCase.passed ? "border-emerald-200 bg-emerald-50/70" : "border-rose-200 bg-rose-50/70"}`}
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div className="font-semibold text-slate-900">
                            Testcase {testCase.index}{testCase.isHidden ? " (Hidden)" : ""}
                          </div>
                          <div className={testCase.passed ? "text-emerald-700" : "text-rose-700"}>
                            {testCase.passed ? "Passed" : "Failed"}
                          </div>
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          Marks: {testCase.marksAwarded} / {testCase.maxMarks} · Execution time: {testCase.executionTime}ms
                        </div>
                        {testCase.error ? (
                          <pre className="mt-2 whitespace-pre-wrap text-xs text-rose-700">{testCase.error}</pre>
                        ) : null}
                        {!testCase.isHidden && typeof testCase.expectedOutput === "string" ? (
                          <div className="mt-2 grid gap-2 text-xs text-slate-700 md:grid-cols-2">
                            <div>
                              <div className="font-semibold text-slate-500">Expected</div>
                              <pre className="whitespace-pre-wrap">{testCase.expectedOutput || "<empty>"}</pre>
                            </div>
                            <div>
                              <div className="font-semibold text-slate-500">Actual</div>
                              <pre className="whitespace-pre-wrap">{testCase.actualOutput || "<empty>"}</pre>
                            </div>
                          </div>
                        ) : testCase.actualOutput ? (
                          <div className="mt-2 text-xs text-slate-700">
                            <div className="font-semibold text-slate-500">Actual</div>
                            <pre className="whitespace-pre-wrap">{testCase.actualOutput}</pre>
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : null}
                {runResult?.executionTime && (
                  <div className="text-slate-500">
                    Execution time: {runResult.executionTime}ms
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};