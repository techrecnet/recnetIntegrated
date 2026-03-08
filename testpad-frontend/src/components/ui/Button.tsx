import type { ButtonHTMLAttributes, ReactNode } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger";
  isLoading?: boolean;
  children: ReactNode;
}

const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-primary-600 text-white shadow-sm hover:bg-primary-800 hover:shadow-md focus:ring-primary-100",
  secondary:
    "bg-background-light text-primary border border-border-light shadow-sm hover:bg-primary-50 hover:shadow-md focus:ring-primary-100",
  danger:
    "bg-rose-600 text-white shadow-sm hover:bg-rose-700 hover:shadow-md focus:ring-rose-200"
};

export const Button = ({
  variant = "primary",
  isLoading = false,
  className = "",
  children,
  ...props
}: ButtonProps) => {
  return (
    <button
      {...props}
      disabled={isLoading || props.disabled}
      className={`inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
    >
      {isLoading ? "Loading..." : children}
    </button>
  );
};
