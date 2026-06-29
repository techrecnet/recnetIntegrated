import { useEffect, useRef, useState } from "react";

interface LanguageOption {
  value: string;
  label: string;
}

interface CodingLanguageDropdownProps {
  options: LanguageOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export const CodingLanguageDropdown = ({
  options,
  value,
  onChange,
  className = ""
}: CodingLanguageDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className={`relative ${className}`} ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex h-10 w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm transition hover:border-slate-400"
      >
        <span>{options.find((item) => item.value === value)?.label || "Select"}</span>
        <span className={`text-xs text-slate-500 transition ${isOpen ? "rotate-180" : ""}`}>▼</span>
      </button>

      {isOpen ? (
        <div className="absolute z-20 mt-1 w-full rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
          {options.map((item) => {
            const isSelected = item.value === value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => {
                  onChange(item.value);
                  setIsOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition ${
                  isSelected ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span>{item.label}</span>
                {isSelected ? <span className="text-xs">✓</span> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};