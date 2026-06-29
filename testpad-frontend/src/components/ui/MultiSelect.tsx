import { useState, useRef, useEffect } from "react";
import { ChevronDownIcon, CheckIcon } from "@heroicons/react/20/solid";

interface MultiSelectProps {
  label?: string;
  value: string[];
  onChange: (value: string[]) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  error?: string;
}

export const MultiSelect = ({
  label,
  value,
  onChange,
  options,
  placeholder = "Select options...",
  error
}: MultiSelectProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggle = (optionValue: string) => {
    const newValue = value.includes(optionValue)
      ? value.filter(v => v !== optionValue)
      : [...value, optionValue];
    onChange(newValue);
  };

  const selectedLabels = options
    .filter(option => value.includes(option.value))
    .map(option => option.label);

  return (
    <div className="space-y-1" ref={ref}>
      {label && <label className="text-xs font-medium text-slate-600">{label}</label>}
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full rounded-lg border ${
            error ? "border-rose-500" : "border-slate-300"
          } bg-white px-3 py-2 text-left text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200`}
        >
          <div className="flex items-center justify-between">
            <span className={selectedLabels.length === 0 ? "text-slate-400" : "text-slate-900"}>
              {selectedLabels.length === 0
                ? placeholder
                : selectedLabels.join(", ")
              }
            </span>
            <ChevronDownIcon className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
          </div>
        </button>

        {isOpen && (
          <div className="absolute z-10 mt-1 w-full rounded-lg border border-slate-300 bg-white shadow-lg">
            <div className="max-h-48 overflow-y-auto py-1">
              {options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleToggle(option.value)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50"
                >
                  <div className={`h-4 w-4 rounded border ${
                    value.includes(option.value)
                      ? "border-blue-600 bg-blue-600"
                      : "border-slate-300"
                  } flex items-center justify-center`}>
                    {value.includes(option.value) && (
                      <CheckIcon className="h-3 w-3 text-white" />
                    )}
                  </div>
                  <span className="text-slate-700">{option.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
};