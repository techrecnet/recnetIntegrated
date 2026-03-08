import { forwardRef, type SelectHTMLAttributes, type ReactNode } from "react";

interface SelectOption {
  value: string | number;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options?: SelectOption[];
  placeholder?: string;
  children?: ReactNode;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options = [], placeholder, className = "", children, ...props }, ref) => {
    const hasLabel = label !== undefined;
    const labelClass = hasLabel ? "block space-y-2 text-sm" : "";
    const selectClass = `w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 ${className}`;

    const selectElement = (
      <select ref={ref} {...props} className={selectClass}>
        {placeholder && <option value="">{placeholder}</option>}
        {children || (
          options.map((option) => (
            <option key={`${option.value}`} value={option.value}>
              {option.label}
            </option>
          ))
        )}
      </select>
    );

    if (!hasLabel) {
      return (
        <>
          {selectElement}
          {error ? <span className="text-xs text-rose-600">{error}</span> : null}
        </>
      );
    }

    return (
      <label className={labelClass}>
        <span className="text-xs font-semibold text-slate-600">{label}</span>
        {selectElement}
        {error ? <span className="text-xs text-rose-600">{error}</span> : null}
      </label>
    );
  }
);

Select.displayName = "Select";
