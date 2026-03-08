import { useRef, useEffect, useState } from "react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import { uploadService } from "../services/upload.service";

interface QuestionRichEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  height?: string;
}

/**
 * ReactQuill Rich Text Editor Component
 * 
 * Note: ReactQuill v2.0.0 internally uses the deprecated findDOMNode API.
 * This causes StrictMode warnings in development but doesn't affect functionality.
 * The ReactQuill team is aware and working on updates for React 18+ compatibility.
 * This warning only appears in development and won't affect production builds.
 */
export const QuestionRichEditor = ({ value, onChange, placeholder, height = "h-80" }: QuestionRichEditorProps) => {
  const quillRef = useRef<ReactQuill>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleImageUpload = async () => {
    const input = document.createElement("input");
    input.setAttribute("type", "file");
    input.setAttribute("accept", "image/*");
    input.click();

    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file || !quillRef.current) return;

      try {
        setIsLoading(true);
        const url = await uploadService.uploadImage(file);
        const editor = quillRef.current.getEditor();
        const range = editor.getSelection();
        if (range) {
          editor.insertEmbed(range.index, "image", url);
          editor.setSelection({ index: range.index + 1, length: 0 });
        }
      } catch (error) {
        console.error("Image upload failed", error);
        alert("Image upload failed. Please try again.");
      } finally {
        setIsLoading(false);
      }
    };
  };

  useEffect(() => {
    if (quillRef.current) {
      const editor = quillRef.current.getEditor();
      const toolbar = editor.getModule("toolbar");
      if (toolbar) {
        toolbar.addHandler("image", handleImageUpload);
      }

      // Handle focus/blur events
      editor.on("editor-change", (eventType: string) => {
        if (eventType === "selection-change") {
          setIsFocused(editor.getSelection() !== null);
        }
      });
    }
  }, []);

  const modules = {
    toolbar: [
      [{ header: [2, 3, false] }],
      ["bold", "italic", "underline", "strike"],
      ["blockquote", "code-block"],
      [{ list: "ordered" }, { list: "bullet" }],
      ["link"],
      ["image"],
      ["clean"]
    ]
  };

  const formats = [
    "header",
    "bold",
    "italic",
    "underline",
    "strike",
    "blockquote",
    "code-block",
    "list",
    "bullet",
    "link",
    "image"
  ];

  return (
    <div className="space-y-2">
      <div className={`
        question-editor-wrapper
        relative
        rounded-xl
        border-2
        transition-all
        duration-200
        flex flex-col overflow-hidden
        ${height}
        ${isFocused 
          ? "border-primary shadow-lg" 
          : "border-border-light shadow-sm hover:border-primary hover:shadow-md"
        }
        ${isLoading ? "opacity-70 pointer-events-none" : "opacity-100"}
      `}>
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-50 z-10 rounded-lg">
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              <span className="text-xs font-medium text-text-secondary">Uploading image...</span>
            </div>
          </div>
        )}
        
        <ReactQuill
          ref={quillRef}
          value={value}
          onChange={onChange}
          modules={modules}
          formats={formats}
          placeholder={placeholder || "Write the question here..."}
          theme="snow"
          className="flex-1 overflow-hidden"
        />
      </div>

      <style>{`
        /* Professional Quill Editor Styling */
        .question-editor-wrapper {
          background: linear-gradient(to bottom, #fafbfc, #ffffff);
        }

        .question-editor-wrapper .ql-container {
          height: 85%;
          overflow-y: auto;
          overflow-x: hidden;
          border: none;
          background: #ffffff;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          font-size: 15px;
          line-height: 1.6;
          color: #1b1a17;
        }

        .question-editor-wrapper .ql-editor {
          min-height: auto;
          flex: 1;
          padding: 16px;
        }

        .question-editor-wrapper .ql-editor.ql-blank::before {
          color: #9ca3af;
          font-style: italic;
        }

        .question-editor-wrapper .ql-toolbar {
          display: flex;
          flex-wrap: nowrap;
          flex-shrink: 0;
          border: none;
          border-bottom: 1px solid #e5e7eb;
          background: linear-gradient(to right, #f9fafb, #f3f4f6);
          padding: 8px 12px;
          gap: 2px;
          overflow-x: auto;
          overflow-y: hidden;
          min-height: 44px;
          align-items: center;
        }

        .question-editor-wrapper .ql-toolbar::-webkit-scrollbar {
          height: 4px;
        }

        .question-editor-wrapper .ql-toolbar::-webkit-scrollbar-track {
          background: transparent;
        }

        .question-editor-wrapper .ql-toolbar::-webkit-scrollbar-thumb {
          background: #d1d5db;
          border-radius: 2px;
        }

        .question-editor-wrapper .ql-formats {
          display: flex;
          gap: 2px;
          align-items: center;
          flex-shrink: 0;
        }

        .question-editor-wrapper .ql-toolbar button,
        .question-editor-wrapper .ql-toolbar button:hover,
        .question-editor-wrapper .ql-toolbar select,
        .question-editor-wrapper .ql-toolbar select:hover {
          background: transparent;
        }

        .question-editor-wrapper .ql-toolbar button {
          width: 28px;
          height: 28px;
          padding: 2px;
          border-radius: 4px;
          border: 1px solid transparent;
          transition: all 0.2s ease;
          color: #5b564f;
          flex-shrink: 0;
        }

        .question-editor-wrapper .ql-toolbar button:hover {
          background-color: #e5e7eb;
          border-color: #d1d5db;
          color: #0f3d30;
        }

        .question-editor-wrapper .ql-toolbar button.ql-active,
        .question-editor-wrapper .ql-toolbar button.ql-active:hover {
          background-color: #0f3d30;
          border-color: #0f3d30;
          color: #ffffff;
        }

        .question-editor-wrapper .ql-toolbar select {
          width: auto;
          min-width: 55px;
          padding: 4px 6px;
          border-radius: 4px;
          border: 1px solid #d1d5db;
          background: #ffffff;
          color: #1b1a17;
          cursor: pointer;
          font-size: 12px;
          transition: all 0.2s ease;
          flex-shrink: 0;
          height: 28px;
        }

        .question-editor-wrapper .ql-toolbar select:hover {
          border-color: #0f3d30;
          background: #f9fafb;
        }

        /* Toolbar separator */
        .question-editor-wrapper .ql-toolbar.ql-snow .ql-stroke {
          stroke: #5b564f;
        }

        .question-editor-wrapper .ql-toolbar.ql-snow .ql-fill {
          fill: #5b564f;
        }

        .question-editor-wrapper .ql-toolbar.ql-snow button:hover .ql-stroke,
        .question-editor-wrapper .ql-toolbar.ql-snow button.ql-active .ql-stroke {
          stroke: #0f3d30;
        }

        .question-editor-wrapper .ql-toolbar.ql-snow button:hover .ql-fill,
        .question-editor-wrapper .ql-toolbar.ql-snow button.ql-active .ql-fill {
          fill: #0f3d30;
        }

        /* Editor content styling */
        .question-editor-wrapper .ql-editor h2 {
          font-size: 24px;
          font-weight: 600;
          margin: 16px 0 12px 0;
          color: #0f3d30;
        }

        .question-editor-wrapper .ql-editor h3 {
          font-size: 20px;
          font-weight: 600;
          margin: 12px 0 8px 0;
          color: #1b1a17;
        }

        .question-editor-wrapper .ql-editor blockquote {
          border-left: 4px solid #d5794b;
          margin: 12px 0;
          padding: 12px 16px;
          background: #fbf8f3;
          color: #5b564f;
          font-style: italic;
        }

        .question-editor-wrapper .ql-editor code-block {
          background: #f3f4f6;
          border-radius: 6px;
          padding: 12px;
          font-family: "Monaco", "Courier New", monospace;
          font-size: 13px;
          color: #1b1a17;
        }

        .question-editor-wrapper .ql-editor pre {
          background: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          padding: 12px;
          margin: 8px 0;
        }

        .question-editor-wrapper .ql-editor ul,
        .question-editor-wrapper .ql-editor ol {
          margin: 12px 0;
          padding-left: 24px;
        }

        .question-editor-wrapper .ql-editor li {
          margin: 6px 0;
        }

        .question-editor-wrapper .ql-editor a {
          color: #0f3d30;
          text-decoration: underline;
          cursor: pointer;
        }

        .question-editor-wrapper .ql-editor a:hover {
          color: #d5794b;
        }

        .question-editor-wrapper .ql-editor img {
          max-width: 100%;
          height: auto;
          border-radius: 8px;
          margin: 8px 0;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        /* Scrollbar styling */
        .question-editor-wrapper .ql-container::-webkit-scrollbar {
          width: 8px;
        }

        .question-editor-wrapper .ql-container::-webkit-scrollbar-track {
          background: #f3f4f6;
          border-radius: 4px;
        }

        .question-editor-wrapper .ql-container::-webkit-scrollbar-thumb {
          background: #d1d5db;
          border-radius: 4px;
        }

        .question-editor-wrapper .ql-container::-webkit-scrollbar-thumb:hover {
          background: #0f3d30;
        }
      `}</style>
    </div>
  );
};
