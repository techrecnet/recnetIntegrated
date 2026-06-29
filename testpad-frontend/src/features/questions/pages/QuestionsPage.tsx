import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { useAppDispatch, useAppSelector } from "../../../app/hooks";
import {
  setQuestions,
  addQuestion,
  updateQuestion as updateQuestionAction,
  deleteQuestion,
  setLoading,
  setError,
  setFilters,
  setPage,
  setPageSize
} from "../slice";
import { questionsService } from "../services/questions.service";
import { QuestionsTable } from "../components/QuestionsTable";
import { FiltersSidebar } from "../components/FiltersSidebar";
import { BulkUploadModal } from "../components/BulkUploadModal";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Select } from "../../../components/ui/Select";
import { Loader } from "../../../components/ui/Loader";
import { Modal } from "../../../components/ui/Modal";
import type { IQuestion } from "../types";

export const QuestionsPage = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { questions, total, currentPage, pageSize, isLoading, filters } = useAppSelector(
    (state) => state.questions
  );

  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const headerAliases = useMemo(() => {
    return {
      title: "title",
      difficulty: "difficulty",
      dificulty: "difficulty",
      marks: "marks",
      content: "content",
      optiona: "optiona",
      optionb: "optionb",
      optionc: "optionc",
      optiond: "optiond",
      tags: "tags",
      course: "course",
      correctoption: "correctoption",
      correctanswer: "correctoption",
      correct: "correctoption"
    } as Record<string, string>;
  }, []);

  useEffect(() => {
    loadQuestions();
  }, [filters.searchTerm, filters.course, filters.difficulty, filters.type, filters.marks, filters.isPublic, currentPage, pageSize]);

  const loadQuestions = async () => {
    dispatch(setLoading(true));
    try {
      let result: IQuestion[] = [];
      
      // Fetch questions with a high limit to get all results that match API filters
      const limit = 1000; // Fetch up to 1000 to get complete result set for filtering
      
      if (filters.searchTerm) {
        result = await questionsService.searchQuestions(filters.searchTerm);
      } else {
        result = await questionsService.getQuestions({
          page: 1,
          limit,
          difficulty: filters.difficulty || undefined
        });
      }

      // Apply client-side filters
      const filtered = result.filter((q) => {
        const matchesCourse = filters.course ? q.course?.toLowerCase().includes(filters.course.toLowerCase()) : true;
        const matchesType = filters.type ? q.type === filters.type : true;
        const matchesMarks = filters.marks ? q.marks === filters.marks : true;
        const matchesVisibility =
          typeof filters.isPublic === "boolean" ? q.isPublic === filters.isPublic : true;
        return matchesCourse && matchesType && matchesMarks && matchesVisibility;
      });

      // Get the total count before pagination
      const totalCount = filtered.length;
      
      // Apply pagination on the client side
      let paginated = filtered;
      if (pageSize !== -1) {
        const startIndex = (currentPage - 1) * pageSize;
        paginated = filtered.slice(startIndex, startIndex + pageSize);
      }

      dispatch(setQuestions({ questions: paginated, total: totalCount }));
    } catch (error) {
      dispatch(setError("Failed to load questions"));
      console.error(error);
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleClone = async (question: IQuestion) => {
    const cloned = await questionsService.cloneQuestion(question.id);
    dispatch(addQuestion(cloned));
  };

  const handleDelete = async (question: IQuestion) => {
    await questionsService.deleteQuestion(question.id);
    dispatch(deleteQuestion(question.id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(question.id);
      return next;
    });
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    await questionsService.bulkDeleteQuestions(Array.from(selectedIds));
    selectedIds.forEach((id) => dispatch(deleteQuestion(id)));
    setSelectedIds(new Set());
    setConfirmBulkDelete(false);
  };

  const handleBulkUpload = async (file: File) => {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) {
      throw new Error("The selected file has no sheets.");
    }

    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" }) as unknown[][];
    if (rows.length < 2) {
      throw new Error("The sheet is empty or missing data rows.");
    }

    const normalizeHeader = (value: unknown) => {
      return String(value)
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "");
    };

    const headerRow = rows[0].map((cell) => headerAliases[normalizeHeader(cell)] || normalizeHeader(cell));
    const headerIndex = new Map<string, number>();
    headerRow.forEach((key, index) => {
      if (key) headerIndex.set(key, index);
    });

    const requiredHeaders = [
      "title",
      "difficulty",
      "marks",
      "content",
      "optiona",
      "optionb",
      "course",
      "correctoption"
    ];
    const missingHeaders = requiredHeaders.filter((key) => !headerIndex.has(key));
    if (missingHeaders.length > 0) {
      throw new Error(`Missing required columns: ${missingHeaders.join(", ")}`);
    }

    const questions: any[] = [];
    const errors: string[] = [];

    const getCell = (row: unknown[], key: string) => {
      const index = headerIndex.get(key);
      if (index === undefined) return "";
      return String(row[index] ?? "").trim();
    };

    const isRowEmpty = (row: unknown[]) => row.every((cell) => String(cell ?? "").trim() === "");

    for (let i = 1; i < rows.length; i += 1) {
      const row = rows[i];
      if (!row || isRowEmpty(row)) continue;

      const rowNumber = i + 1;
      const title = getCell(row, "title");
      const difficultyRaw = getCell(row, "difficulty");
      const marksRaw = getCell(row, "marks");
      const content = getCell(row, "content");
      const optionA = getCell(row, "optiona");
      const optionB = getCell(row, "optionb");
      const optionC = getCell(row, "optionc");
      const optionD = getCell(row, "optiond");
      const tagsRaw = getCell(row, "tags");
      const course = getCell(row, "course");
      const correctRaw = getCell(row, "correctoption");

      const missingFields: string[] = [];
      if (!title) missingFields.push("title");
      if (!difficultyRaw) missingFields.push("difficulty");
      if (!marksRaw) missingFields.push("marks");
      if (!content) missingFields.push("content");
      if (!optionA) missingFields.push("option A");
      if (!optionB) missingFields.push("option B");
      if (!course) missingFields.push("course");
      if (!correctRaw) missingFields.push("correct option");

      if (missingFields.length > 0) {
        const displayTitle = title || "<missing title>";
        errors.push(`Row ${rowNumber} (Title: ${displayTitle}): missing ${missingFields.join(", ")}.`);
        continue;
      }

      const marksValue = Number(marksRaw);
      if (Number.isNaN(marksValue)) {
        errors.push(`Row ${rowNumber} (Title: ${title}): marks must be a number.`);
        continue;
      }

      const difficulty = difficultyRaw.trim().toLowerCase();
      if (!new Set(["easy", "medium", "hard"]).has(difficulty)) {
        errors.push(`Row ${rowNumber} (Title: ${title}): difficulty must be easy, medium, or hard.`);
        continue;
      }

      const options = [
        { label: "A", value: optionA, isCorrect: false },
        { label: "B", value: optionB, isCorrect: false }
      ];
      if (optionC) {
        options.push({ label: "C", value: optionC, isCorrect: false });
      }
      if (optionD) {
        options.push({ label: "D", value: optionD, isCorrect: false });
      }

      const normalizedCorrect = correctRaw.trim().toLowerCase();
      let correctLabel = "";
      const letterMatch = normalizedCorrect.replace(/[^a-d]/g, "").charAt(0);
      if (letterMatch && ["a", "b", "c", "d"].includes(letterMatch)) {
        correctLabel = letterMatch.toUpperCase();
      } else {
        const matchedOption = options.find(
          (opt) => opt.value.trim().toLowerCase() === normalizedCorrect
        );
        if (matchedOption) correctLabel = matchedOption.label;
      }

      const correctOptionExists = options.some((opt) => opt.label === correctLabel);
      if (!correctOptionExists) {
        errors.push(
          `Row ${rowNumber} (Title: ${title}): correct option must match option A/B/C/D or the option text.`
        );
        continue;
      }

      const finalOptions = options.map((opt) => ({
        ...opt,
        isCorrect: opt.label === correctLabel
      }));

      const tags = tagsRaw
        ? tagsRaw
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean)
        : [];

      questions.push({
        title,
        content,
        difficulty,
        marks: marksValue,
        options: finalOptions,
        tags,
        course,
        isPublic: false
      });
    }

    if (errors.length > 0) {
      throw new Error(errors.join("\n"));
    }

    if (questions.length === 0) {
      throw new Error("No valid questions found in the sheet.");
    }

    await questionsService.bulkImport(questions);
    loadQuestions();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold font-heading text-text-primary">Question Bank</h1>
          <p className="text-sm text-text-secondary">Create, manage and analyze questions</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={() => setIsBulkUploadOpen(true)}
            aria-label="Bulk upload questions"
            title="Bulk upload questions"
            className="px-3"
          >
            📤
          </Button>
          {selectedIds.size > 0 && (
            <Button
              variant="danger"
              onClick={() => setConfirmBulkDelete(true)}
              aria-label={`Delete ${selectedIds.size} selected question(s)`}
              title={`Delete ${selectedIds.size} selected question(s)`}
              className="px-3"
            >
              🗑️ Delete ({selectedIds.size})
            </Button>
          )}
          <Button
            onClick={() => navigate("/admin/questions/new")}
            aria-label="Create question"
            title="Create question"
          >
            + New Question
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 rounded-lg bg-white p-4 shadow-sm border border-border-light">
        <div className="flex-1">
          <Input
            label="Search"
            placeholder="Search questions"
            value={filters.searchTerm || ""}
            onChange={(e) => dispatch(setFilters({ ...filters, searchTerm: e.target.value }))}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <FiltersSidebar filters={filters} onChange={(next) => dispatch(setFilters(next))} />

        {isLoading ? (
          <Loader />
        ) : (
          <div className="space-y-6">
            <QuestionsTable
              questions={questions}
              selectedIds={selectedIds}
              onSelectionChange={setSelectedIds}
              onEdit={(question) => navigate(`/admin/questions/${question.id}`)}
              onClone={handleClone}
              onDelete={handleDelete}
            />

            <div className="flex items-center justify-between rounded-lg bg-white px-6 py-4 shadow-sm border border-border-light">
              <div className="text-sm text-text-secondary">
                Showing {questions.length} of {total} questions
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-text-secondary">Rows:</span>
                  <Select
                    value={String(pageSize)}
                    onChange={(e) => dispatch(setPageSize(Number(e.target.value)))}
                    options={[
                      { value: "10", label: "10" },
                      { value: "20", label: "20" },
                      { value: "50", label: "50" },
                      { value: "-1", label: "All" }
                    ]}
                    className="w-24"
                  />
                </div>
                <Button
                  variant="secondary"
                  onClick={() => dispatch(setPage(currentPage - 1))}
                  disabled={currentPage === 1 || pageSize === -1}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => dispatch(setPage(currentPage + 1))}
                  disabled={pageSize === -1 || questions.length < pageSize}
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <BulkUploadModal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        onUpload={handleBulkUpload}
      />

      <Modal
        isOpen={confirmBulkDelete}
        onClose={() => setConfirmBulkDelete(false)}
        title="Delete questions"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Are you sure you want to delete <span className="font-semibold text-slate-800">{selectedIds.size}</span> selected question(s)?
          </p>
          <p className="text-xs text-slate-500">This action cannot be undone.</p>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setConfirmBulkDelete(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleBulkDelete}
            >
              Delete All
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
