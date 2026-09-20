import { ScoreValue } from "@/lib/types";

function bandFor(score: ScoreValue) {
  if (score === null) {
    return { text: "text-na", bg: "bg-na-bg", label: "N/A" };
  }
  if (score >= 75) return { text: "text-strong", bg: "bg-strong-bg", label: "Strong" };
  if (score >= 50) return { text: "text-watch", bg: "bg-watch-bg", label: "Watch" };
  return { text: "text-critical", bg: "bg-critical-bg", label: "Critical" };
}

export default function ScoreBadge({
  label,
  score,
  size = "md",
}: {
  label: string;
  score: ScoreValue;
  size?: "sm" | "md" | "lg";
}) {
  const band = bandFor(score);
  const sizes = {
    sm: "text-sm px-2 py-1",
    md: "text-base px-2.5 py-1.5",
    lg: "text-2xl px-3.5 py-2",
  } as const;

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium uppercase tracking-wide text-ink-soft">{label}</span>
      <span
        className={`signal-bracket inline-flex w-fit items-baseline rounded-md font-semibold ${band.bg} ${band.text} ${sizes[size]}`}
      >
        {score === null ? "N/A" : score}
        {score !== null && <span className="ml-0.5 text-[0.6em] font-normal opacity-60">/100</span>}
      </span>
    </div>
  );
}
