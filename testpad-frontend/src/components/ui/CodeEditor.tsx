import { useCallback } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { java } from "@codemirror/lang-java";
import { cpp } from "@codemirror/lang-cpp";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { EditorView } from "@codemirror/view";

interface CodeEditorProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  language?: "javascript" | "python" | "java" | "cpp" | "c" | "csharp" | "html" | "css" | "sql";
  height?: string;
  readOnly?: boolean;
  error?: string;
}

const getLanguageExtension = (language: string) => {
  switch (language) {
    case "javascript":
      return javascript();
    case "python":
      return python();
    case "java":
      return java();
    case "cpp":
      return cpp();
    case "c":
      return cpp(); // C uses same parser as C++
    case "csharp":
      return javascript(); // C# approximation
    case "html":
      return html();
    case "css":
      return css();
    case "sql":
      return javascript(); // SQL approximation with JavaScript
    default:
      return javascript();
  }
};

const getEditorHeight = (height?: string): string => {
  if (height === "h-full") {
    return "100%";
  }

  const heightMap: Record<string, number> = {
    "h-32": 128,
    "h-40": 160,
    "h-48": 192,
    "h-56": 224,
    "h-64": 256,
    "h-72": 288,
    "h-80": 320,
    "h-96": 384,
  };
  return `${heightMap[height || "h-48"] || 192}px`;
};

export const CodeEditor = ({
  label,
  value,
  onChange,
  language = "javascript",
  height = "h-48",
  readOnly = false,
  error,
}: CodeEditorProps) => {
  const handleChange = useCallback(
    (val: string) => {
      onChange(val);
    },
    [onChange]
  );

  const editorHeight = getEditorHeight(height);
  const isFullHeight = height === "h-full";
  const fullHeightExtension = EditorView.theme({
    "&": { height: "100%" },
    ".cm-scroller": { height: "100%" },
    ".cm-gutters": { height: "100%" }
  });
  const extensions = [
    getLanguageExtension(language),
    ...(isFullHeight ? [fullHeightExtension] : [])
  ];

  return (
    <div className={`${isFullHeight ? "h-full min-h-0" : "space-y-2"}`}>
      {label && <label className="text-xs font-medium text-slate-600">{label}</label>}
      <div
        className={`rounded-lg border ${
          error ? "border-rose-500" : "border-slate-300"
        } overflow-hidden`}
        style={{ height: editorHeight }}
      >
        <CodeMirror
          value={value}
          onChange={handleChange}
          extensions={extensions}
          readOnly={readOnly}
          height={editorHeight}
          basicSetup={{
            lineNumbers: true,
            highlightActiveLineGutter: true,
            foldGutter: true,
            dropCursor: true,
            allowMultipleSelections: true,
            indentOnInput: true,
            bracketMatching: true,
            closeBrackets: true,
            autocompletion: true,
            rectangularSelection: true,
            crosshairCursor: true,
            highlightSelectionMatches: true,
            searchKeymap: true,
          }}
        />
      </div>
      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
};
