type FilterValue = "all" | "not_started" | "in_progress" | "completed";

type FilterOption = {
  label: string;
  value: FilterValue;
};

interface FilterTabsProps {
  selectedFilter: FilterValue;
  onChange: (next: FilterValue) => void;
}

const filterOptions: FilterOption[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "not_started" },
  { label: "In Progress", value: "in_progress" },
  { label: "Completed", value: "completed" }
];

export const FilterTabs = ({ selectedFilter, onChange }: FilterTabsProps) => {
  return (
    <div className="flex flex-wrap gap-2">
      {filterOptions.map((option) => {
        const isActive = selectedFilter === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
              isActive
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:border-slate-500 hover:text-slate-900"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};

export type { FilterValue };
