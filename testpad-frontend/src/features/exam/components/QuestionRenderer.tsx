import { SingleWordRenderer } from "./SingleWordRenderer";
import { FileUploadRenderer } from "./FileUploadRenderer";
import { CodingRenderer } from "./CodingRenderer";
import { WebRenderer } from "./WebRenderer";
import type { ExamQuestion } from "../types";

interface QuestionRendererProps {
  question: ExamQuestion;
  selectedAnswer?: string;
  onAnswerChange: (answer: any) => void;
  singleWordAnswer?: string;
  onSingleWordChange?: (value: string) => void;
  uploadedFileUrl?: string | null;
  onFileUpload?: (file: File) => Promise<void>;
  uploadError?: string | null;
  isUploading?: boolean;
  codingAnswer?: {
    language: string;
    code: string;
  };
  onCodingChange?: (answer: { language: string; code: string }) => void;
  webAnswer?: {
    html: string;
    css: string;
    javascript: string;
  };
  onWebChange?: (answer: { html: string; css: string; javascript: string }) => void;
  webCodeTemplate?: {
    html: string;
    css: string;
    javascript: string;
  };
  evaluators?: Array<{
    description: string;
    evaluatorCode: string;
    marks: number;
  }>;
  codeTemplates?: Array<{
    language: string;
    headCode: string;
    bodyCode: string;
    tailCode: string;
  }>;
}

export const QuestionRenderer = ({
  question,
  selectedAnswer,
  onAnswerChange,
  singleWordAnswer,
  onSingleWordChange,
  uploadedFileUrl,
  onFileUpload,
  uploadError,
  isUploading,
  codingAnswer,
  onCodingChange,
  webAnswer,
  onWebChange,
  codeTemplates,
  webCodeTemplate,
  evaluators
}: QuestionRendererProps) => {
  switch (question.type) {
    case "single_word":
      return (
        <SingleWordRenderer
          answer={singleWordAnswer || ""}
          onChange={onSingleWordChange || (() => {})}
        />
      );

    case "file_upload":
      return (
        <FileUploadRenderer
          uploadedFileUrl={uploadedFileUrl}
          onFileUpload={onFileUpload || (() => Promise.resolve())}
          uploadError={uploadError}
          isUploading={isUploading}
        />
      );

    case "coding":
      return (
        <CodingRenderer
          answer={codingAnswer}
          onChange={onCodingChange || (() => {})}
          codeTemplates={codeTemplates}
          questionId={question.id}
        />
      );

    case "web":
      return (
        <WebRenderer
          answer={webAnswer}
          onChange={onWebChange || (() => {})}
          template={webCodeTemplate}
          evaluators={evaluators}
        />
      );

    default:
      // MCQ renderer (existing logic)
      return (
        <div className="space-y-3">
          {(question.options || []).map((option) => (
            <label
              key={option.id}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                selectedAnswer === option.id
                  ? "border-slate-900 bg-slate-50"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <input
                type="radio"
                checked={selectedAnswer === option.id}
                onChange={() => onAnswerChange(option.id)}
                className="mt-1 h-4 w-4 border-slate-300 text-slate-900"
              />
              <div
                className="prose prose-sm max-w-none text-slate-700 question-content"
                dangerouslySetInnerHTML={{ __html: option.text || "" }}
              />
            </label>
          ))}
        </div>
      );
  }
};