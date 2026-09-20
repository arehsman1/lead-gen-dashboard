import { LucideIcon } from "lucide-react";

export default function MetricCard({
  label,
  value,
  icon: Icon,
  hint,
}: {
  label: string;
  value: number | string;
  icon: LucideIcon;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-white p-5">
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">{label}</p>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-action/10 text-action">
          <Icon size={16} strokeWidth={2.25} />
        </div>
      </div>
      <p className="mt-3 font-mono text-3xl font-semibold tracking-tight text-navy">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}
