import { useState, useMemo, useEffect } from "react";
import { CodeEditor } from "../../../components/ui/CodeEditor";

interface WebRendererProps {
  answer?: {
    html: string;
    css: string;
    javascript: string;
  };
  template?: {
    html: string;
    css: string;
    javascript: string;
  };
  evaluators?: Array<{
    description: string;
    evaluatorCode: string;
    marks: number;
  }>;
  onChange: (answer: { html: string; css: string; javascript: string }) => void;
}

type WebTab = "html" | "css" | "javascript" | "preview";

export const WebRenderer = ({ answer, template, evaluators = [], onChange }: WebRendererProps) => {
  const [activeTab, setActiveTab] = useState<WebTab>("html");
  const [html, setHtml] = useState("");
  const [css, setCss] = useState("");
  const [javascript, setJavascript] = useState("");
  const [runResults, setRunResults] = useState<Array<{ description: string; passed: boolean; marks: number; message?: string }>>([]);
  const [isRunning, setIsRunning] = useState(false);

  // Load existing answer
  useEffect(() => {
    if (answer) {
      setHtml(answer.html);
      setCss(answer.css);
      setJavascript(answer.javascript);
      return;
    }
    if (template) {
      setHtml(template.html || "");
      setCss(template.css || "");
      setJavascript(template.javascript || "");
    }
  }, [answer, template]);

  // Update parent when any code changes
  useEffect(() => {
    onChange({
      html,
      css,
      javascript
    });
  }, [html, css, javascript, onChange]);

  const previewDocument = useMemo(() => {
    return `
<html>
<head>
<style>
${css}
</style>
</head>
<body>
${html}
<script>
${javascript}
</script>
</body>
</html>
`;
  }, [html, css, javascript]);

  const tabs = [
    { id: "html" as WebTab, label: "HTML" },
    { id: "css" as WebTab, label: "CSS" },
    { id: "javascript" as WebTab, label: "JavaScript" },
    { id: "preview" as WebTab, label: "Preview" }
  ];

  const runEvaluators = async () => {
    if (!evaluators.length) {
      setRunResults([]);
      return;
    }

    setIsRunning(true);
    let iframe: HTMLIFrameElement | null = null;
    try {
      iframe = document.createElement("iframe");
      iframe.style.display = "none";
      // allow-same-origin is required so evaluator code can inspect iframe DOM.
      iframe.setAttribute("sandbox", "allow-scripts allow-same-origin");
      iframe.srcdoc = previewDocument;
      document.body.appendChild(iframe);

      const loadedIframe = iframe;
      await new Promise<void>((resolve) => {
        loadedIframe.onload = () => resolve();
        setTimeout(() => resolve(), 400);
      });

      const frameWindow = iframe.contentWindow;
      const frameDocument = iframe.contentDocument ?? frameWindow?.document ?? null;

      const results = await Promise.all(
        evaluators.map(async (evaluator) => {
          try {
            if (!frameDocument) {
              return {
                description: evaluator.description,
                passed: false,
                marks: 0,
                message: "Preview document is not available"
              };
            }

            const code = evaluator.evaluatorCode.trim().replace(/;+$/, "");
            const wrappedCode = code.startsWith("return ") ? code : `return (${code})`;
            const execute = new Function(
              "previewFrameDocument",
              "window",
              "html",
              "css",
              "javascript",
              wrappedCode
            );
            const rawResult = await Promise.resolve(
              execute(frameDocument, frameWindow, html, css, javascript)
            );

            if (typeof rawResult === "boolean") {
              return {
                description: evaluator.description,
                passed: rawResult,
                marks: rawResult ? Number(evaluator.marks || 0) : 0,
                message: rawResult ? "Passed" : "Failed"
              };
            }

            if (rawResult && typeof rawResult === "object") {
              const passed = Boolean((rawResult as any).passed);
              return {
                description: evaluator.description,
                passed,
                marks: passed ? Number(evaluator.marks || 0) : 0,
                message: String((rawResult as any).message || (passed ? "Passed" : "Failed"))
              };
            }

            return {
              description: evaluator.description,
              passed: false,
              marks: 0,
              message: "Evaluator must return boolean, Promise<boolean>, or { passed, message }"
            };
          } catch (error: any) {
            return {
              description: evaluator.description,
              passed: false,
              marks: 0,
              message: error?.message || "Evaluator failed"
            };
          }
        })
      );

      setRunResults(results);
    } finally {
      iframe?.remove();
      setIsRunning(false);
    }
  };

  const totalAwarded = runResults.reduce((sum, result) => sum + result.marks, 0);
  const totalPossible = evaluators.reduce((sum, evaluator) => sum + Number(evaluator.marks || 0), 0);

  return (
    <div>
      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-xs text-slate-500">
              Evaluators: {evaluators.length}
            </div>
            <button
              type="button"
              onClick={runEvaluators}
              disabled={isRunning || evaluators.length === 0}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isRunning ? "Running..." : "Run"}
            </button>
          </div>

          {activeTab === "html" && (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">HTML Code</label>
              <CodeEditor
                value={html}
                onChange={setHtml}
                language="html"
                height="h-64"
              />
            </div>
          )}

          {activeTab === "css" && (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">CSS Code</label>
              <CodeEditor
                value={css}
                onChange={setCss}
                language="css"
                height="h-64"
              />
            </div>
          )}

          {activeTab === "javascript" && (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">JavaScript Code</label>
              <CodeEditor
                value={javascript}
                onChange={setJavascript}
                language="javascript"
                height="h-64"
              />
            </div>
          )}

          {activeTab === "preview" && (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">Live Preview</label>
              <iframe
                srcDoc={previewDocument}
                sandbox="allow-scripts"
                className="w-full h-64 border border-slate-300 rounded-lg"
              />
            </div>
          )}

          {runResults.length > 0 ? (
            <div className="mt-4 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Evaluator Results</span>
                <span>
                  Score: {totalAwarded} / {totalPossible}
                </span>
              </div>
              {runResults.map((result, index) => (
                <div
                  key={`${result.description}-${index}`}
                  className={`rounded-md border px-3 py-2 text-xs ${
                    result.passed ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"
                  }`}
                >
                  <div className="font-semibold">{result.description}</div>
                  <div>{result.message || (result.passed ? "Passed" : "Failed")}</div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};