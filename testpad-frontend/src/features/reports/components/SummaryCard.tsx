interface SummaryCardProps {
  label: string;
  value: string | number;
  tone?: "neutral" | "success" | "danger" | "info";
}

const toneStyles: Record<NonNullable<SummaryCardProps["tone"]>, string> = {
  neutral: "text-slate-800 bg-slate-50 border-slate-200",
  success: "text-emerald-800 bg-emerald-50 border-emerald-200",
  danger: "text-rose-800 bg-rose-50 border-rose-200",
  info: "text-sky-800 bg-sky-50 border-sky-200"
};

export const SummaryCard = ({ label, value, tone = "neutral" }: SummaryCardProps) => {
  return (
    <div className={`rounded-2xl border p-4 shadow-sm ${toneStyles[tone]}`}>
      <p className="text-xs font-semibold uppercase tracking-wide opacity-80">{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
};
