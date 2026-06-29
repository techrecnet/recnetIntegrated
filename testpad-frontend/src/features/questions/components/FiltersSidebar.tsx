import type { IQuestionFilters, QuestionDifficulty, QuestionType } from "../types";
import { Input } from "../../../components/ui/Input";
import { Select } from "../../../components/ui/Select";

interface FiltersSidebarProps {
  filters: IQuestionFilters;
  onChange: (filters: IQuestionFilters) => void;
}

export const FiltersSidebar = ({ filters, onChange }: FiltersSidebarProps) => {
  return (
    <aside className="self-start space-y-4 rounded-lg bg-white p-5 shadow-sm border border-border-light">
      <div>
        <h3 className="text-sm font-bold text-text-primary">Filters</h3>
        <p className="text-xs text-text-secondary">Refine questions list</p>
      </div>
      <Input
        label="Course"
        placeholder="e.g. DSA"
        value={filters.course || ""}
        onChange={(e) => onChange({ ...filters, course: e.target.value })}
      />
      <Select
        label="Type"
        value={(filters.type as QuestionType) || ""}
        onChange={(e) => onChange({ ...filters, type: e.target.value as QuestionType })}
        options={[
          { value: "", label: "All" },
          { value: "mcq", label: "Multiple Choice" },
          { value: "single_word", label: "Single Word" },
          { value: "file_upload", label: "File Upload" },
          { value: "coding", label: "Coding" }
        ]}
      />
      <Select
        label="Difficulty"
        value={(filters.difficulty as QuestionDifficulty) || ""}
        onChange={(e) => onChange({ ...filters, difficulty: e.target.value as QuestionDifficulty })}
        options={[
          { value: "", label: "All" },
          { value: "EASY", label: "Easy" },
          { value: "MEDIUM", label: "Medium" },
          { value: "HARD", label: "Hard" }
        ]}
      />
      <Input
        label="Marks"
        type="number"
        value={filters.marks === "" || filters.marks === undefined ? "" : String(filters.marks)}
        onChange={(e) => onChange({ ...filters, marks: e.target.value === "" ? "" : Number(e.target.value) })}
      />
      <Select
        label="Visibility"
        value={filters.isPublic === "" || filters.isPublic === undefined ? "" : String(filters.isPublic)}
        onChange={(e) =>
          onChange({
            ...filters,
            isPublic: e.target.value === "" ? "" : e.target.value === "true"
          })
        }
        options={[
          { value: "", label: "All" },
          { value: "true", label: "Public" },
          { value: "false", label: "Private" }
        ]}
      />
      <label className="flex items-center gap-2 text-sm text-text-secondary">
        <input
          type="checkbox"
          checked={Boolean(filters.createdByMe)}
          onChange={(e) => onChange({ ...filters, createdByMe: e.target.checked })}
          className="h-4 w-4 rounded border-border-light text-primary focus:ring-primary-100"
        />
        Created by me
      </label>
    </aside>
  );
};
