import type { ReactNode } from "react";

interface CardProps {
  title?: string;
  children: ReactNode;
  className?: string;
}

export const Card = ({ title, children, className = "" }: CardProps) => {
  return (
    <div
      className={`rounded-lg border border-border-light bg-white p-6 shadow-md transition hover:-translate-y-0.5 hover:shadow-lg ${className}`}
    >
      {title ? <h3 className="mb-4 text-lg font-bold text-text-primary font-heading">{title}</h3> : null}
      {children}
    </div>
  );
};
