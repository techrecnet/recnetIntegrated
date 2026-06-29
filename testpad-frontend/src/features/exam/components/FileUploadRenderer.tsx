import { useState } from "react";
import { Button } from "../../../components/ui/Button";

interface FileUploadRendererProps {
  uploadedFileUrl?: string | null;
  onFileUpload: (file: File) => Promise<void>;
  uploadError?: string | null;
  isUploading?: boolean;
}

export const FileUploadRenderer = ({
  uploadedFileUrl,
  onFileUpload,
  uploadError,
  isUploading = false
}: FileUploadRendererProps) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    await onFileUpload(selectedFile);
  };

  return (
    <div className="space-y-3 rounded-xl border border-dashed border-slate-200 p-6">
      <div className="text-sm font-semibold text-slate-700">Upload your answer</div>
      <input
        type="file"
        accept=".pdf,.doc,.docx,.zip,.png,.jpg,.jpeg"
        onChange={handleFileSelect}
        className="text-sm"
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          isLoading={isUploading}
          onClick={handleUpload}
          disabled={!selectedFile || isUploading}
        >
          Upload file
        </Button>
        {uploadedFileUrl ? (
          <span className="text-xs text-emerald-600">Uploaded: {uploadedFileUrl}</span>
        ) : null}
        {uploadError ? (
          <span className="text-xs text-rose-600">{uploadError}</span>
        ) : null}
      </div>
    </div>
  );
};