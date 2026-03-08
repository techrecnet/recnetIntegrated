import { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import { Modal } from "../../../components/ui/Modal";
import { Button } from "../../../components/ui/Button";

interface BulkUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (file: File) => Promise<void>;
}

export const BulkUploadModal = ({ isOpen, onClose, onUpload }: BulkUploadModalProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string[][]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) {
      setFile(null);
      setPreview([]);
      setError("");
    }
  }, [isOpen]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;
    const fileName = selectedFile.name.toLowerCase();
    const isSpreadsheet =
      fileName.endsWith(".xlsx") ||
      fileName.endsWith(".xls") ||
      fileName.endsWith(".csv");
    if (!isSpreadsheet) {
      alert("Please select a valid Excel or CSV file");
      return;
    }
    setError("");
    setFile(selectedFile);
    parseSheetPreview(selectedFile);
  };

  const parseSheetPreview = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const buffer = e.target?.result;
      if (!buffer) return;
      const workbook = XLSX.read(buffer, { type: "array" });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      if (!sheet) return;
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" }) as unknown[][];
      const previewRows = rows.slice(0, 6).map((row) => row.map((cell) => String(cell ?? "")));
      setPreview(previewRows as string[][]);
    };
    reader.readAsArrayBuffer(file);
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      await onUpload(file);
      setFile(null);
      setPreview([]);
      setError("");
      onClose();
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : "Upload failed.";
      setError(message);
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadTemplate = () => {
    const headers = [
      "title",
      "difficulty",
      "marks",
      "content",
      "option A",
      "option B",
      "option C",
      "option D",
      "tags",
      "course",
      "correct option"
    ];
    const sampleRows = [
      [
        "Two Sum",
        "easy",
        "2",
        "<p>Find two numbers</p>",
        "1",
        "2",
        "3",
        "4",
        "arrays,hashmap",
        "DSA",
        "B"
      ]
    ];
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Questions");
    const output = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([output], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "questions_template.xlsx";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Bulk Upload Questions">
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="mb-2 block text-xs font-semibold text-text-secondary">Select CSV File</span>
            <Button variant="secondary" onClick={handleDownloadTemplate} type="button">
              Download Template
            </Button>
          </div>
          <label className="block text-sm">
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="w-full rounded-md border border-border-light bg-white px-3 py-2 text-sm text-text-primary shadow-sm file:mr-4 file:rounded-lg file:border-0 file:bg-primary-50 file:px-4 file:py-1 file:text-xs file:font-semibold file:text-primary hover:file:bg-primary-100"
            />
          </label>
          <p className="mt-2 text-xs text-text-secondary">
            Excel columns: title, difficulty, marks, content, option A, option B, option C, option D, tags,
            course, correct option. Questions default to private.
          </p>
        </div>

        {preview.length > 0 && (
          <div className="rounded-lg border border-border-light bg-background-light p-4">
            <h4 className="mb-2 text-xs font-semibold text-text-primary">Preview (first 5 rows)</h4>
            <div className="max-h-64 overflow-y-auto overflow-x-auto">
              <table className="w-full text-xs" style={{ tableLayout: 'fixed' }}>
                <tbody>
                  {preview.map((row, idx) => (
                    <tr key={idx} className={idx === 0 ? "font-semibold" : ""}>
                      {row.map((cell, cellIdx) => (
                        <td key={cellIdx} className="border-b border-border-light px-2 py-1">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {error ? (
          <div className="whitespace-pre-wrap rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="flex justify-end gap-3 pt-4">
          <Button variant="secondary" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button onClick={handleUpload} disabled={!file} isLoading={uploading}>
            Upload
          </Button>
        </div>
      </div>
    </Modal>
  );
};
