import { forwardRef, type InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = "", ...props }, ref) => {
    return (
      <label className="block  text-sm">
        {label??<span className="text-xs font-semibold text-text-secondary">{label}</span>}
        <input
          ref={ref}
          {...props}
          className={`w-full rounded-md border border-border-light bg-white px-3 py-2 text-sm text-text-primary shadow-sm outline-none transition placeholder:text-text-secondary hover:border-border-light focus:border-primary focus:ring-4 focus:ring-primary-100 ${className}`}
        />
        {error ? <span className="text-xs text-rose-600">{error}</span> : null}
      </label>
    );
  }
);

Input.displayName = "Input";
